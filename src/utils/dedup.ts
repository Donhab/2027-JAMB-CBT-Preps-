import { getSubjectConfig } from "../data/syllabus";
import type { Difficulty, OptionKey, Question, SubjectName } from "../types/exam";

const ARTICLES = new Set(["a", "an", "the"]);

/**
 * Normalizes a question prompt for deterministic fingerprinting:
 * - Lowercase
 * - Strip punctuation (preserving alphanumeric and math operators lightly or stripping symbols)
 * - Remove English articles (a, an, the)
 * - Collapse whitespace
 */
export function normalizePrompt(prompt: string): string {
  const cleaned = prompt
    .toLowerCase()
    .replace(/['"`.,!?;:()[\]{}—–\-_/\\@#$%^&*~+=<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  return cleaned
    .split(" ")
    .filter((token) => token.length > 0 && !ARTICLES.has(token))
    .join(" ");
}

/**
 * Deterministic 64-bit dual FNV-1a hex fingerprint for fast synchronous deduplication
 * across 10,000+ questions in browser memory / IndexedDB.
 */
export function computeFingerprint(prompt: string): string {
  const norm = normalizePrompt(prompt);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;

  for (let i = 0; i < norm.length; i++) {
    const c = norm.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `${hex1}${hex2}`;
}

export function tokenizeNormalized(normPrompt: string): Set<string> {
  if (!normPrompt) return new Set();
  return new Set(normPrompt.split(" ").filter((t) => t.length > 0));
}

export function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 && setB.size === 0) return 1;
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  const smaller = setA.size <= setB.size ? setA : setB;
  const larger = setA.size <= setB.size ? setB : setA;

  for (const token of smaller) {
    if (larger.has(token)) {
      intersection++;
    }
  }

  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateCheckIndex {
  fingerprints: Set<string>;
  tokenSets: Array<{ id: string; tokens: Set<string> }>;
}

export function buildDuplicateIndex(existingQuestions: Question[]): DuplicateCheckIndex {
  const fingerprints = new Set<string>();
  const tokenSets: Array<{ id: string; tokens: Set<string> }> = [];

  for (const q of existingQuestions) {
    const fp = q.fingerprint || computeFingerprint(q.prompt);
    fingerprints.add(fp);
    tokenSets.push({
      id: q.id,
      tokens: tokenizeNormalized(normalizePrompt(q.prompt)),
    });
  }

  return { fingerprints, tokenSets };
}

export interface DuplicateEvaluation {
  isDuplicate: boolean;
  reason?: "exact_fingerprint" | "jaccard_similarity";
  similarity?: number;
  matchedId?: string;
  fingerprint: string;
}

export const JACCARD_THRESHOLD = 0.80;

/**
 * Evaluates a candidate prompt against all existing questions in the same subject.
 * Rejects exact fingerprint matches OR Jaccard similarity >= 0.80.
 */
export function evaluateCandidateDuplicate(
  prompt: string,
  index: DuplicateCheckIndex
): DuplicateEvaluation {
  const norm = normalizePrompt(prompt);
  const fingerprint = computeFingerprint(prompt);

  if (index.fingerprints.has(fingerprint)) {
    return {
      isDuplicate: true,
      reason: "exact_fingerprint",
      similarity: 1,
      fingerprint,
    };
  }

  const candidateTokens = tokenizeNormalized(norm);
  for (const item of index.tokenSets) {
    // Quick length-bound pruning: Jaccard(A,B) <= min(|A|,|B|) / max(|A|,|B|)
    const minSize = Math.min(candidateTokens.size, item.tokens.size);
    const maxSize = Math.max(candidateTokens.size, item.tokens.size);
    if (maxSize > 0 && minSize / maxSize < JACCARD_THRESHOLD) {
      continue;
    }

    const sim = jaccardSimilarity(candidateTokens, item.tokens);
    if (sim >= JACCARD_THRESHOLD) {
      return {
        isDuplicate: true,
        reason: "jaccard_similarity",
        similarity: sim,
        matchedId: item.id,
        fingerprint,
      };
    }
  }

  return {
    isDuplicate: false,
    fingerprint,
  };
}

export function registerAcceptedInIndex(
  id: string,
  prompt: string,
  fingerprint: string,
  index: DuplicateCheckIndex
): void {
  index.fingerprints.add(fingerprint);
  index.tokenSets.push({
    id,
    tokens: tokenizeNormalized(normalizePrompt(prompt)),
  });
}

export function generateQuestionId(
  subject: SubjectName,
  topicName: string,
  sequenceNumber: number
): string {
  const config = getSubjectConfig(subject);
  const topicObj = config.topics.find((t) => t.name === topicName);
  const topicCode = topicObj ? topicObj.code : "GEN";
  const seq = String(sequenceNumber).padStart(4, "0");
  return `${config.code}-${topicCode}-${seq}`;
}

const VALID_DIFFICULTIES = new Set<Difficulty>(["easy", "medium", "hard"]);
const VALID_OPTIONS = new Set<OptionKey>(["A", "B", "C", "D"]);

export function validateQuestionShape(raw: unknown): raw is Omit<Question, "id" | "fingerprint"> & {
  id?: string;
  fingerprint?: string;
} {
  if (!raw || typeof raw !== "object") return false;
  const q = raw as Record<string, unknown>;

  if (typeof q.subject !== "string" || typeof q.topic !== "string" || typeof q.subtopic !== "string") {
    return false;
  }
  if (typeof q.difficulty !== "string" || !VALID_DIFFICULTIES.has(q.difficulty as Difficulty)) {
    return false;
  }
  if (q.passage !== null && q.passage !== undefined && typeof q.passage !== "string") {
    return false;
  }
  if (typeof q.prompt !== "string" || q.prompt.trim().length < 8) {
    return false;
  }
  if (!q.options || typeof q.options !== "object") return false;
  const opts = q.options as Record<string, unknown>;
  for (const key of ["A", "B", "C", "D"]) {
    if (typeof opts[key] !== "string" || (opts[key] as string).trim().length === 0) {
      return false;
    }
  }
  if (typeof q.answer !== "string" || !VALID_OPTIONS.has(q.answer as OptionKey)) {
    return false;
  }
  if (typeof q.explanation !== "string" || q.explanation.trim().length < 8) {
    return false;
  }

  return true;
}
