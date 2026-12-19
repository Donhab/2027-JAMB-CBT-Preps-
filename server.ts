import "dotenv/config";
import crypto from "crypto";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import selarWebhookHandler, { getWebhookStatus } from "./api/selar-webhook.js";
import paystackWebhookHandler from "./api/paystack-webhook.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the server environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

// Server-side Admin Lock state (optional commercial build protection)
interface AdminLockState {
  runtimePasscodeHash: string | null;
  runtimeSalt: string | null;
  activeTokens: Set<string>;
}

const adminLock: AdminLockState = {
  runtimePasscodeHash: null,
  runtimeSalt: null,
  activeTokens: new Set<string>(),
};

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || "").trim();
}

function isLockActive(): boolean {
  return Boolean(getEnvPasscode()) || Boolean(adminLock.runtimePasscodeHash);
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString("hex");
}

function verifyPasscode(candidate: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass) {
    const a = Buffer.from(candidate, "utf8");
    const b = Buffer.from(envPass, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  if (adminLock.runtimePasscodeHash && adminLock.runtimeSalt) {
    const derived = hashPasscode(candidate, adminLock.runtimeSalt);
    const a = Buffer.from(derived, "hex");
    const b = Buffer.from(adminLock.runtimePasscodeHash, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  return false;
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return header.slice(7).trim() || null;
}

function isAuthorizedAdmin(req: express.Request): boolean {
  if (!isLockActive()) return true;
  const token = extractBearerToken(req);
  return Boolean(token && adminLock.activeTokens.has(token));
}

const QUESTION_BATCH_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          subtopic: { type: "string" },
          difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
          passage: { type: ["string", "null"] },
          prompt: { type: "string" },
          options: {
            type: "object",
            properties: {
              A: { type: "string" },
              B: { type: "string" },
              C: { type: "string" },
              D: { type: "string" },
            },
            required: ["A", "B", "C", "D"],
          },
          answer: { type: "string", enum: ["A", "B", "C", "D"] },
          explanation: { type: "string" },
        },
        required: ["subtopic", "difficulty", "passage", "prompt", "options", "answer", "explanation"],
      },
    },
  },
  required: ["questions"],
};

interface GenerateRequestBody {
  subject?: string;
  topic?: string;
  subtopics?: string[];
  requiresPassage?: boolean;
  count?: number;
  difficultyMix?: "balanced" | "hard" | "foundational";
  readingTextTitle?: string;
  readingTextAuthor?: string;
  readingTextSynopsis?: string;
  avoidPrompts?: string[];
}

async function createApp() {
  const app = express();
  app.use(
    express.json({
      limit: "2mb",
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
      },
    })
  );

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Buyer access-code verification (mirrors /api/verify-code.js for local & AI Studio preview)
  app.post("/api/verify-code", (req, res) => {
    const submitted = typeof req.body?.code === "string" ? req.body.code.trim().toLowerCase() : "";
    if (!submitted) {
      res.status(400).json({ ok: false, error: "Please enter your access code." });
      return;
    }

    const rawCodes = process.env.ACCESS_CODES || "";
    const validCodes = rawCodes
      .split(",")
      .map((c) => c.trim().toLowerCase())
      .filter((c) => c.length > 0);

    if (validCodes.length === 0) {
      res.status(503).json({
        ok: false,
        notConfigured: true,
        error: "ACCESS_CODES is not configured in server environment variables.",
      });
      return;
    }

    const isValid = validCodes.some((valid) => {
      const a = Buffer.from(submitted, "utf8");
      const b = Buffer.from(valid, "utf8");
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    });

    if (!isValid) {
      res.status(401).json({
        ok: false,
        error: "Invalid access code. Please check your purchase email or contact support.",
      });
      return;
    }

    res.json({ ok: true, mode: "full" });
  });

  // Automated Selar sale webhook (mints single-device Firestore code & emails buyer)
  app.post("/api/selar-webhook", (req, res) => {
    void selarWebhookHandler(req, res);
  });

  // Automated Paystack charge.success webhook (HMAC-SHA512 verified, mints Firestore code & emails buyer)
  app.post("/api/paystack-webhook", (req, res) => {
    void paystackWebhookHandler(req, res);
  });

  // Admin-only webhook readiness check (returns booleans only, never secrets)
  app.get("/api/selar-webhook/status", (req, res) => {
    if (!isAuthorizedAdmin(req)) {
      res.status(401).json({ error: "Admin access is locked." });
      return;
    }
    res.json(getWebhookStatus());
  });

  // Admin lock status & controls
  app.get("/api/admin/status", (req, res) => {
    const locked = isLockActive();
    const envConfigured = Boolean(getEnvPasscode());
    const authorized = isAuthorizedAdmin(req);
    res.json({
      lockEnabled: locked,
      envConfigured,
      authorized,
    });
  });

  app.post("/api/admin/enable-lock", (req, res) => {
    if (getEnvPasscode()) {
      res.status(400).json({ error: "Admin passcode is enforced by server environment configuration." });
      return;
    }
    if (isLockActive() && !isAuthorizedAdmin(req)) {
      res.status(401).json({ error: "Unlock with your current passcode before changing it." });
      return;
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: "Passcode must be between 4 and 64 characters." });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    adminLock.runtimeSalt = salt;
    adminLock.runtimePasscodeHash = hashPasscode(passcode, salt);
    const token = crypto.randomBytes(32).toString("hex");
    adminLock.activeTokens.add(token);
    res.json({ lockEnabled: true, token });
  });

  app.post("/api/admin/disable-lock", (req, res) => {
    if (getEnvPasscode()) {
      res.status(400).json({ error: "Environment-configured passcode cannot be disabled from the UI." });
      return;
    }
    if (!isAuthorizedAdmin(req)) {
      res.status(401).json({ error: "Unauthorized. Unlock the admin drawer first." });
      return;
    }
    adminLock.runtimePasscodeHash = null;
    adminLock.runtimeSalt = null;
    adminLock.activeTokens.clear();
    res.json({ lockEnabled: false });
  });

  app.post("/api/admin/unlock", (req, res) => {
    if (!isLockActive()) {
      res.json({ unlocked: true, token: null });
      return;
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!passcode || !verifyPasscode(passcode)) {
      res.status(401).json({ error: "Invalid admin passcode." });
      return;
    }
    const token = crypto.randomBytes(32).toString("hex");
    adminLock.activeTokens.add(token);
    res.json({ unlocked: true, token });
  });

  // Batch Question Generator via Gemini Interactions API
  app.post("/api/generate-questions", async (req, res) => {
    if (!isAuthorizedAdmin(req)) {
      res.status(401).json({ error: "Admin drawer is locked. Please unlock with your passcode first." });
      return;
    }

    const body = (req.body || {}) as GenerateRequestBody;
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const subtopics = Array.isArray(body.subtopics)
      ? body.subtopics.filter((s): s is string => typeof s === "string").slice(0, 10)
      : [];
    const requiresPassage = Boolean(body.requiresPassage);
    const requestedCount = Number(body.count || 25);
    const count = Math.min(50, Math.max(10, Number.isFinite(requestedCount) ? Math.round(requestedCount) : 25));
    const difficultyMix = body.difficultyMix || "balanced";

    if (!subject || !topic) {
      res.status(400).json({ error: "Both subject and topic are required." });
      return;
    }

    const avoidList = Array.isArray(body.avoidPrompts)
      ? body.avoidPrompts.filter((p): p is string => typeof p === "string").slice(0, 40)
      : [];

    const difficultyGuidance =
      difficultyMix === "hard"
        ? "Distribute difficulty as ~20% medium, ~80% hard (multi-step analytical UTME items)."
        : difficultyMix === "foundational"
          ? "Distribute difficulty as ~60% easy, ~40% medium."
          : "Distribute difficulty as ~25% easy, ~50% medium, ~25% hard (authentic UTME exam mix).";

    const readingContext =
      subject === "Use of English" && topic === "UTME Reading Text"
        ? `\nPRESCRIBED UTME READING TEXT CONTEXT:\nTitle: ${body.readingTextTitle || "Wounds to Wings: A Journey of Reclamation and Rise"}\nAuthor: ${body.readingTextAuthor || "Samuel Adekoya"}\nSynopsis/Scope: ${body.readingTextSynopsis || "11-chapter narrative about Ade, his late father, Uncle Deji, Jerry, Mrs. Bunmi, and Mr. Fredrick."}\nWrite original comprehension/character/theme/literary-device questions aligned with this text.`
        : "";

    const passageInstruction = requiresPassage
      ? `Every question MUST include a concise, original 70-130 word reading/cloze/unseen passage in "passage" (you may group 3-5 consecutive questions around the same original passage or provide distinct passages).`
      : `Set "passage" to null unless a specific question genuinely requires a short excerpt.`;

    const avoidInstruction =
      avoidList.length > 0
        ? `\nDO NOT repeat or paraphrase any of these existing prompts in the bank:\n${avoidList.map((p, i) => `${i + 1}. ${p}`).join("\n")}`
        : "";

    const systemInstruction = `You are a senior Nigerian JAMB UTME IBASS syllabus item writer.
Generate STRICTLY ORIGINAL multiple-choice questions that test authentic UTME concepts without copying verbatim copyrighted textbooks or past-paper booklets.
Rules:
1. Return valid JSON matching the schema with an array of exactly ${count} distinct questions.
2. Every question must have 4 plausible options (A, B, C, D) with exactly ONE unambiguously correct answer.
3. Distribute the correct answer letter fairly across A, B, C, and D (avoid clustering on B or C).
4. Write a concise, step-by-step "explanation" explaining BOTH why the right option is correct AND why the distractors fail.
5. Keep math/chemical formulas clean and readable in plain UTF-8 / ASCII notation (e.g. x^2, H_2O, CO_2, 10^-3, ->).
6. Ensure every prompt is distinct in wording, scenario, and numbers so zero duplicates occur.`;

    const userPrompt = `Generate ${count} original JAMB UTME multiple-choice questions.
Subject: ${subject}
Syllabus Topic: ${topic}
Target Subtopics to cover evenly: ${subtopics.length > 0 ? subtopics.join(", ") : topic}
${difficultyGuidance}
${passageInstruction}${readingContext}${avoidInstruction}`;

    try {
      const ai = getGeminiClient();

      let rawText = "";
      let lastErr: unknown = null;

      // Retry once on transient network/parse hiccups
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const interaction = await ai.interactions.create({
            model: "gemini-4-hydrogen",
            system_instruction: systemInstruction,
            input: userPrompt,
            store: false,
            generation_config: {
              thinking_level: "low",
            },
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: QUESTION_BATCH_SCHEMA,
            },
          });

          rawText = interaction.output_text?.trim() || "";
          if (rawText) break;
        } catch (err) {
          lastErr = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 900));
          }
        }
      }

      if (!rawText) {
        const msg = lastErr instanceof Error ? lastErr.message : "Empty response from Gemini API.";
        res.status(502).json({ error: msg });
        return;
      }

      const parsed = JSON.parse(rawText) as { questions?: Array<Record<string, unknown>> };
      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];

      const normalized = rawQuestions.map((item) => ({
        subject,
        topic,
        subtopic: typeof item.subtopic === "string" ? item.subtopic : subtopics[0] || topic,
        difficulty: item.difficulty === "easy" || item.difficulty === "hard" ? item.difficulty : "medium",
        passage: typeof item.passage === "string" && item.passage.trim().length > 0 ? item.passage.trim() : null,
        prompt: typeof item.prompt === "string" ? item.prompt.trim() : "",
        options: item.options,
        answer: item.answer,
        explanation: typeof item.explanation === "string" ? item.explanation.trim() : "",
      }));

      res.json({
        requested: count,
        received: normalized.length,
        questions: normalized,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to generate questions.";
      const lower = message.toLowerCase();
      if (lower.includes("api_key") || lower.includes("permission_denied") || lower.includes("403")) {
        res.status(403).json({
          error: "Gemini API key error. Please check your GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }
      if (lower.includes("resource_exhausted") || lower.includes("429")) {
        res.status(429).json({
          error: "Gemini API rate limit reached. Wait a moment before running the next batch.",
        });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PremierUTME server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
