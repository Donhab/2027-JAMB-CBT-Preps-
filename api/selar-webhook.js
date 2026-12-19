import crypto from "crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes ambiguous 0/O/1/I
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let cachedAccessToken = null;
let cachedAccessTokenExpiry = 0;
let cachedProjectId = null;

function timingSafeSecretMatch(provided, expected) {
  if (!provided || !expected) return false;
  const hashA = crypto.createHash("sha256").update(String(provided), "utf8").digest();
  const hashB = crypto.createHash("sha256").update(String(expected), "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getHeader(req, name) {
  const lower = name.toLowerCase();
  const val = req.headers?.[lower];
  if (Array.isArray(val)) return val[0] || "";
  return typeof val === "string" ? val : "";
}

function getProvidedSecret(req) {
  const headerSecret = getHeader(req, "x-webhook-secret").trim();
  if (headerSecret) return headerSecret;

  const authHeader = getHeader(req, "authorization").trim();
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  if (req.query && typeof req.query.secret === "string" && req.query.secret.trim()) {
    return req.query.secret.trim();
  }

  if (typeof req.url === "string" && req.url.includes("?")) {
    try {
      const parsed = new URL(req.url, "http://localhost");
      const q = parsed.searchParams.get("secret");
      if (q && q.trim()) return q.trim();
    } catch {
      // ignore malformed URL
    }
  }

  return "";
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

function sanitizeOrderDocId(rawOrderId, fallbackSeed) {
  const cleaned = String(rawOrderId || "")
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, "_");
  if (cleaned.length >= 3 && cleaned.length <= 120) {
    return cleaned;
  }
  const digest = crypto
    .createHash("sha256")
    .update(String(rawOrderId || fallbackSeed || Date.now()), "utf8")
    .digest("hex")
    .slice(0, 32);
  return `ord_${digest}`;
}

function toStringField(value, maxLen = 200) {
  if (value === null || value === undefined) return "";
  return String(value).trim().slice(0, maxLen);
}

function parseSelarPayload(body) {
  const root = body && typeof body === "object" ? body : {};
  const data = root.data && typeof root.data === "object" ? root.data : root;
  const customer = data.customer && typeof data.customer === "object" ? data.customer : root.customer || {};

  const event = toStringField(root.event || data.event || root.type || "", 80).toLowerCase();

  const orderId = toStringField(
    data.order_id ||
      data.reference ||
      data.transaction_ref ||
      data.order_code ||
      data.id ||
      root.order_id ||
      root.reference ||
      "",
    160
  );

  const productId = toStringField(
    data.product_id || data.product_code || data.product?.id || data.product?.code || root.product_id || "",
    120
  );

  const productName = toStringField(
    data.product_name || data.product?.name || data.item_name || root.product_name || "",
    200
  );

  const buyerEmail = toStringField(
    customer.email ||
      data.customer_email ||
      data.buyer_email ||
      data.email ||
      root.customer_email ||
      root.email ||
      "",
    254
  ).toLowerCase();

  const buyerName = toStringField(
    customer.name ||
      customer.full_name ||
      data.customer_name ||
      data.buyer_name ||
      data.name ||
      root.customer_name ||
      "Candidate",
    120
  );

  const amountRaw = data.amount ?? data.price ?? root.amount ?? null;
  const amount = amountRaw !== null && Number.isFinite(Number(amountRaw)) ? Number(amountRaw) : null;
  const currency = toStringField(data.currency || root.currency || "NGN", 16).toUpperCase();

  return { event, orderId, productId, productName, buyerEmail, buyerName, amount, currency };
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
  )}/databases/(default)/documents/selar_orders/${encodeURIComponent(orderDocId)}`;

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
      orderId: { stringValue: orderInfo.orderId },
      productName: { stringValue: orderInfo.productName },
      currency: { stringValue: orderInfo.currency },
      source: { stringValue: "selar_webhook" },
      createdAt: { timestampValue: nowIso },
    },
  };
  if (orderInfo.amount !== null) {
    accessCodeDoc.fields.amount = { doubleValue: orderInfo.amount };
  }

  const orderDoc = {
    name: `${baseName}/selar_orders/${orderDocId}`,
    fields: {
      code: { stringValue: code },
      buyerEmail: { stringValue: orderInfo.buyerEmail },
      buyerName: { stringValue: orderInfo.buyerName },
      orderId: { stringValue: orderInfo.orderId },
      productId: { stringValue: orderInfo.productId },
      productName: { stringValue: orderInfo.productName },
      currency: { stringValue: orderInfo.currency },
      emailSent: { booleanValue: false },
      createdAt: { timestampValue: nowIso },
    },
  };
  if (orderInfo.amount !== null) {
    orderDoc.fields.amount = { doubleValue: orderInfo.amount };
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
  )}/databases/(default)/documents/selar_orders/${encodeURIComponent(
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

async function sendAccessCodeEmail({ buyerEmail, buyerName, code, orderId }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (process.env.EMAIL_FROM || "PremierUTME <onboarding@resend.dev>").trim();
  const appUrl = sanitizeHttpUrl(process.env.APP_URL || process.env.PUBLIC_APP_URL || "");

  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const safeName = escapeHtml(buyerName || "Candidate");
  const safeCode = escapeHtml(code);
  const safeOrder = escapeHtml(orderId || "N/A");
  const safeAppUrl = appUrl ? escapeHtml(appUrl) : "";

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0B1210;color:#E2E8F0;border-radius:16px;border:1px solid #064E3B;">
      <h1 style="font-size:20px;margin:0 0 12px;color:#FFFFFF;">Your PremierUTME JAMB CBT Access Code</h1>
      <p style="font-size:14px;line-height:1.6;margin:0 0 16px;color:#CBD5E1;">
        Hi ${safeName}, thank you for your purchase! Use the single-device access code below to unlock all 10 JAMB subjects, 120-minute 400-scale mock exams, and topic drills.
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
        Important: This code locks to the first phone or computer you activate it on. Order reference: ${safeOrder}.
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
    `Order reference: ${orderId || "N/A"}`,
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

export function getWebhookStatus() {
  return {
    secretConfigured: Boolean((process.env.SELAR_WEBHOOK_SECRET || "").trim()),
    firebaseAdminConfigured: Boolean(parseServiceAccount()),
    emailConfigured: Boolean((process.env.RESEND_API_KEY || "").trim()),
    productFilterConfigured: Boolean(
      (process.env.SELAR_PRODUCT_ID || "").trim() || (process.env.SELAR_PRODUCT_NAME || "").trim()
    ),
    appUrlConfigured: Boolean(sanitizeHttpUrl(process.env.APP_URL || process.env.PUBLIC_APP_URL || "")),
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  const expectedSecret = (process.env.SELAR_WEBHOOK_SECRET || "").trim();
  if (!expectedSecret) {
    return res.status(503).json({
      ok: false,
      error: "SELAR_WEBHOOK_SECRET is not configured on the server yet.",
    });
  }

  const providedSecret = getProvidedSecret(req);
  if (!timingSafeSecretMatch(providedSecret, expectedSecret)) {
    return res.status(401).json({ ok: false, error: "Unauthorized webhook request." });
  }

  const serviceAccount = parseServiceAccount();
  if (!serviceAccount) {
    return res.status(503).json({
      ok: false,
      error: "FIREBASE_SERVICE_ACCOUNT_JSON is not configured or invalid.",
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
    }
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: "Webhook payload must be a JSON object." });
  }

  const order = parseSelarPayload(body);

  if (
    order.event &&
    ["abandoned", "refund", "cancel", "failed", "expired"].some((word) => order.event.includes(word))
  ) {
    return res.status(200).json({ ok: true, ignored: true, reason: `Ignored event: ${order.event}` });
  }

  const requiredProductId = (process.env.SELAR_PRODUCT_ID || "").trim();
  if (requiredProductId && order.productId !== requiredProductId) {
    return res.status(200).json({ ok: true, ignored: true, reason: "Product ID does not match filter." });
  }

  const requiredProductName = (process.env.SELAR_PRODUCT_NAME || "").trim().toLowerCase();
  if (
    requiredProductName &&
    !requiredProductId &&
    !order.productName.toLowerCase().includes(requiredProductName)
  ) {
    return res.status(200).json({ ok: true, ignored: true, reason: "Product name does not match filter." });
  }

  if (!order.buyerEmail || !EMAIL_RE.test(order.buyerEmail)) {
    return res.status(400).json({
      ok: false,
      error: "Webhook payload is missing a valid buyer email address.",
    });
  }

  const effectiveOrderId =
    order.orderId || `${order.buyerEmail}:${order.productId || order.productName || "jamb-cbt"}`;
  const orderDocId = sanitizeOrderDocId(effectiveOrderId, order.buyerEmail);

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
          buyerEmail: order.buyerEmail,
          buyerName: order.buyerName,
          orderId: effectiveOrderId,
          productId: order.productId,
          productName: order.productName || "2026 JAMB CBT Preps",
          amount: order.amount,
          currency: order.currency,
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
      buyerEmail: order.buyerEmail,
      buyerName: order.buyerName,
      code: createdCode,
      orderId: effectiveOrderId,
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
    console.error("Selar webhook processing failed:", err instanceof Error ? err.message : "unknown error");
    return res.status(500).json({
      ok: false,
      error: "Failed to process webhook order.",
    });
  }
}
