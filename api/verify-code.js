import crypto from "crypto";

function safeCompare(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON request body." });
    }
  }

  const submitted = typeof body?.code === "string" ? body.code.trim().toLowerCase() : "";
  if (!submitted) {
    return res.status(400).json({
      ok: false,
      error: "Please enter your access code.",
    });
  }

  const rawCodes = process.env.ACCESS_CODES || "";
  const validCodes = rawCodes
    .split(",")
    .map((c) => c.trim().toLowerCase())
    .filter((c) => c.length > 0);

  if (validCodes.length === 0) {
    return res.status(503).json({
      ok: false,
      error: "Access verification is not configured on the server yet.",
    });
  }

  const isValid = validCodes.some((valid) => safeCompare(submitted, valid));
  if (!isValid) {
    return res.status(401).json({
      ok: false,
      error: "Invalid access code. Please check your purchase email or contact support.",
    });
  }

  return res.status(200).json({ ok: true, mode: "full" });
}
