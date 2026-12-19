import crypto from "crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes ambiguous 0/O/1/I
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB safety cap

let cachedAccessToken = null;
let cachedAccessTokenExpiry = 0;
let cachedProjectId = null;

// Disable Vercel's automatic JSON body parser so we can verify Paystack's exact raw HMAC-SHA512 signature
export const config = {
  api: {
    bodyParser: false,
  },
};

function readRawBody(req) {
  if (Buffer.isBuffer(req.rawBody)) {
    return Promise.resolve(req.rawBody);
  }
  if (Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function getHeader(req, name) {
  const val = req.headers?.[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || "";
  return typeof val === "string" ? val : "";
}

function verifyPaystackSignature(rawBody, signatureHeader, secretKey) {
  if (!signatureHeader || !secretKey || !rawBody || rawBody.length === 0) {
    return false;
  }
  const computedHex = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");

  const provided = signatureHeader.trim().toLowerCase();
  const a = Buffer.from(computedHex, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function parseServiceAccount() {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!raw) return null;

  let jsonStr = raw;
  if (!raw.startsWith("{")) {
    try {
      jsonStr = Buffer.from(raw, "base64").toString("utf8");
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
      return null;
    }
    return {
      projectId: String(parsed.project_id),
      clientEmail: String(parsed.client_email),
      privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
    };
  } catch {
    return null;
  }
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function getFirestoreAccessToken(serviceAccount) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    cachedAccessToken &&
    cachedProjectId === serviceAccount.projectId &&
    cachedAccessTokenExpiry - 60 > nowSec
  ) {
    return cachedAccessToken;
  }

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.clientEmail,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const unsignedJwt = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  signer.end();
  const signature = base64UrlEncode(signer.sign(serviceAccount.privateKey));
  const assertion = `${unsignedJwt}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status}).`);
  }

  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    throw new Error("Google OAuth response did not include an access_token.");
  }

  cachedAccessToken = tokenData.access_token;
  cachedProjectId = serviceAccount.projectId;
  cachedAccessTokenExpiry = nowSec + Number(tokenData.expires_in || 3600);
  return cachedAccessToken;
}

function generateAccessCode() {
  const bytes = crypto.randomBytes(8);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    part2 += CODE_ALPHABET[bytes[i + 4] % CODE_ALPHABET.length];
  }
  return `UTME-${part1}-${part2}`;
}

function sanitizeOrderDocId(rawRef, fallbackSeed) {
  const cleaned = String(rawRef || "")
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, "_");
  if (cleaned.length >= 3 && cleaned.length <= 120) {
    return cleaned;
  }
  const digest = crypto
    .createHash("sha256")
    .update(String(rawRef || fallbackSeed || Date.now()), "utf8")
    .digest("hex")
    .slice(0, 32);
  return `ps_${digest}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHttpUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

async function getExistingOrder(projectId, accessToken, orderDocId) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/paystack_orders/${encodeURIComponent(orderDocId)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Firestore order lookup failed (${res.status}).`);
  }

  const doc = await res.json();
  return {
    code: doc.fields?.code?.stringValue || "",
    emailSent: Boolean(doc.fields?.emailSent?.booleanValue),
  };
}

async function commitCodeAndOrder(projectId, accessToken, orderDocId, code, orderInfo) {
  const baseName = `projects/${projectId}/databases/(default)/documents`;
  const nowIso = new Date().toISOString();

  const accessCodeDoc = {
    name: `${baseName}/access_codes/${code}`,
    fields: {
      active: { booleanValue: true },
      boundDeviceId: { nullValue: null },
      activatedAt: { nullValue: null },
      buyerEmail: { stringValue: orderInfo.buyerEmail },
      buyerName: { stringValue: orderInfo.buyerName },
      orderId: { stringValue: orderInfo.reference },
      currency: { stringValue: orderInfo.currency },
      source: { stringValue: "paystack_webhook" },
      createdAt: { timestampValue: nowIso },
    },
  };
  if (orderInfo.amountMajor !== null) {
    accessCodeDoc.fields.amount = { doubleValue: orderInfo.amountMajor };
  }

  const orderDoc = {
    name: `${baseName}/paystack_orders/${orderDocId}`,
    fields: {
      code: { stringValue: code },
      buyerEmail: { stringValue: orderInfo.buyerEmail },
      buyerName: { stringValue: orderInfo.buyerName },
      reference: { stringValue: orderInfo.reference },
      currency: { stringValue: orderInfo.currency },
      emailSent: { booleanValue: false },
      createdAt: { timestampValue: nowIso },
    },
  };
  if (orderInfo.amountMajor !== null) {
    orderDoc.fields.amount = { doubleValue: orderInfo.amountMajor };
  }

  const commitUrl = `https://firestore.googleapis.com/v1/${baseName}:commit`;
  const commitRes = await fetch(commitUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      writes: [
        { update: accessCodeDoc, currentDocument: { exists: false } },
        { update: orderDoc, currentDocument: { exists: false } },
      ],
    }),
  });

  if (commitRes.ok) {
    return { status: "created" };
  }

  const errText = await commitRes.text().catch(() => "");
  if (commitRes.status === 409 || commitRes.status === 400 || errText.includes("ALREADY_EXISTS")) {
    const existing = await getExistingOrder(projectId, accessToken, orderDocId);
    if (existing && existing.code) {
      return { status: "duplicate", existing };
    }
    return { status: "collision" };
  }

  throw new Error(`Firestore commit failed (${commitRes.status}).`);
}

async function markOrderEmailSent(projectId, accessToken, orderDocId) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/paystack_orders/${encodeURIComponent(
    orderDocId
  )}?updateMask.fieldPaths=emailSent`;

  await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: { emailSent: { booleanValue: true } },
    }),
  });
}

async function sendAccessCodeEmail({ buyerEmail, buyerName, code, reference }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (process.env.EMAIL_FROM || "PremierUTME <onboarding@resend.dev>").trim();
  const appUrl = sanitizeHttpUrl(process.env.APP_URL || process.env.PUBLIC_APP_URL || "");

  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const safeName = escapeHtml(buyerName || "Candidate");
  const safeCode = escapeHtml(code);
  const safeRef = escapeHtml(reference || "N/A");
  const safeAppUrl = appUrl ? escapeHtml(appUrl) : "";

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0B1210;color:#E2E8F0;border-radius:16px;border:1px solid #064E3B;">
      <h1 style="font-size:20px;margin:0 0 12px;color:#FFFFFF;">Your PremierUTME JAMB CBT Access Code</h1>
      <p style="font-size:14px;line-height:1.6;margin:0 0 16px;color:#CBD5E1;">
        Hi ${safeName}, thank you for your payment! Enter the single-device access code below to unlock all 10 JAMB subjects, 120-minute 400-scale mock exams, and topic drills.
      </p>
      <div style="background:#111C18;border:1px solid #10B981;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#6EE7B7;margin-bottom:6px;">Your Access Code</div>
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:24px;font-weight:700;letter-spacing:0.08em;color:#FFFFFF;">${safeCode}</div>
      </div>
      ${
        safeAppUrl
          ? `<div style="text-align:center;margin:20px 0;">
               <a href="${safeAppUrl}" style="display:inline-block;background:#059669;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:10px;">Open CBT Simulator</a>
             </div>`
          : ""
      }
      <p style="font-size:12px;line-height:1.6;color:#94A3B8;margin:16px 0 0;">
        Important: This code locks to the first phone or computer you activate it on. Payment reference: ${safeRef}.
      </p>
    </div>
  `.trim();

  const text = [
    `Hi ${buyerName || "Candidate"},`,
    "",
    "Thank you for purchasing PremierUTME JAMB CBT Full Access!",
    `Your single-device Access Code: ${code}`,
    appUrl ? `Open the simulator: ${appUrl}` : "",
    "",
    "Note: This code locks to the first device you activate it on.",
    `Payment reference: ${reference || "N/A"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const emailRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [buyerEmail],
      subject: `Your JAMB UTME CBT Access Code: ${code}`,
      html,
      text,
    }),
  });

  if (!emailRes.ok) {
    return { sent: false, reason: `Email provider returned status ${emailRes.status}` };
  }

  return { sent: true };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  const secretKey = (process.env.PAYSTACK_SECRET_KEY || "").trim();
  if (!secretKey) {
    return res.status(503).json({
      ok: false,
      error: "PAYSTACK_SECRET_KEY is not configured on the server yet.",
    });
  }

  const serviceAccount = parseServiceAccount();
  if (!serviceAccount) {
    return res.status(503).json({
      ok: false,
      error: "FIREBASE_SERVICE_ACCOUNT_JSON is not configured or invalid.",
    });
  }

  let rawBody;
  try {
    rawBody = await readRawBody(req);
  } catch {
    return res.status(413).json({ ok: false, error: "Webhook payload too large." });
  }

  const signature = getHeader(req, "x-paystack-signature");
  if (!verifyPaystackSignature(rawBody, signature, secretKey)) {
    return res.status(401).json({ ok: false, error: "Invalid Paystack webhook signature." });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return res.status(400).json({ ok: false, error: "Invalid webhook payload shape." });
  }

  // Only process confirmed successful charges
  if (payload.event !== "charge.success") {
    return res.status(200).json({ ok: true, ignored: true });
  }

  const data = payload.data && typeof payload.data === "object" ? payload.data : null;
  if (!data || data.status !== "success") {
    return res.status(200).json({ ok: true, ignored: true });
  }

  const customer = data.customer && typeof data.customer === "object" ? data.customer : {};
  const buyerEmail = String(customer.email || "").trim().toLowerCase().slice(0, 254);
  if (!buyerEmail || !EMAIL_RE.test(buyerEmail)) {
    return res.status(400).json({ ok: false, error: "Missing valid customer email." });
  }

  const fullName = [customer.first_name, customer.last_name]
    .filter((v) => typeof v === "string" && v.trim().length > 0)
    .join(" ")
    .trim();
  const buyerName = (fullName || "Candidate").slice(0, 120);

  const reference = String(data.reference || data.id || "").trim().slice(0, 160);
  if (!reference) {
    return res.status(400).json({ ok: false, error: "Missing transaction reference." });
  }

  const amountKobo = Number(data.amount);
  const amountMajor = Number.isFinite(amountKobo) ? amountKobo / 100 : null;
  const currency = String(data.currency || "NGN").trim().toUpperCase().slice(0, 16);

  // Optional minimum amount filter (in major currency units, e.g. 2500 for NGN 2,500)
  const minAmountRaw = (process.env.PAYSTACK_MIN_AMOUNT_NGN || "").trim();
  if (minAmountRaw) {
    const minAmount = Number(minAmountRaw);
    if (Number.isFinite(minAmount) && minAmount > 0 && (amountMajor === null || amountMajor < minAmount)) {
      return res.status(200).json({ ok: true, ignored: true, reason: "Amount below configured minimum." });
    }
  }

  const orderDocId = sanitizeOrderDocId(reference, buyerEmail);

  try {
    const accessToken = await getFirestoreAccessToken(serviceAccount);

    const existing = await getExistingOrder(serviceAccount.projectId, accessToken, orderDocId);
    if (existing && existing.code) {
      return res.status(200).json({
        ok: true,
        duplicate: true,
        code: existing.code,
        emailSent: existing.emailSent,
      });
    }

    let createdCode = "";
    for (let attempt = 0; attempt < 3; attempt++) {
      const candidate = generateAccessCode();
      const result = await commitCodeAndOrder(
        serviceAccount.projectId,
        accessToken,
        orderDocId,
        candidate,
        {
          buyerEmail,
          buyerName,
          reference,
          amountMajor,
          currency,
        }
      );

      if (result.status === "created") {
        createdCode = candidate;
        break;
      }

      if (result.status === "duplicate" && result.existing) {
        return res.status(200).json({
          ok: true,
          duplicate: true,
          code: result.existing.code,
          emailSent: result.existing.emailSent,
        });
      }
    }

    if (!createdCode) {
      return res.status(500).json({ ok: false, error: "Could not allocate a unique access code." });
    }

    const emailResult = await sendAccessCodeEmail({
      buyerEmail,
      buyerName,
      code: createdCode,
      reference,
    });

    if (emailResult.sent) {
      await markOrderEmailSent(serviceAccount.projectId, accessToken, orderDocId);
    }

    return res.status(200).json({
      ok: true,
      code: createdCode,
      emailSent: emailResult.sent,
      ...(emailResult.sent ? {} : { note: emailResult.reason }),
    });
  } catch (err) {
    console.error("Paystack webhook processing failed:", err instanceof Error ? err.message : "unknown error");
    return res.status(500).json({
      ok: false,
      error: "Failed to process Paystack webhook.",
    });
  }
}
