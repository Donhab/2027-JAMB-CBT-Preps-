import { DEFAULT_READING_TEXT, SUBJECT_LIST } from "../data/syllabus";
import { SEED_QUESTIONS } from "../data/seedQuestions";
import type {
  ExamAttemptRecord,
  Question,
  ReadingTextConfig,
  SubjectName,
  SubjectStats,
} from "../types/exam";
import {
  buildDuplicateIndex,
  computeFingerprint,
  evaluateCandidateDuplicate,
  generateQuestionId,
  registerAcceptedInIndex,
  validateQuestionShape,
} from "../utils/dedup";

const DB_NAME = "PremierUTME_Bank_v1";
const DB_VERSION = 1;

const STORES = {
  QUESTIONS: "questions",
  META: "meta",
  ATTEMPTS: "attempts",
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      if (!db.objectStoreNames.contains(STORES.QUESTIONS)) {
        const qStore = db.createObjectStore(STORES.QUESTIONS, { keyPath: "id" });
        qStore.createIndex("subject", "subject", { unique: false });
        qStore.createIndex("subject_topic", ["subject", "topic"], { unique: false });
        qStore.createIndex("fingerprint", "fingerprint", { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.META)) {
        db.createObjectStore(STORES.META, { keyPath: "key" });
      }

      if (!db.objectStoreNames.contains(STORES.ATTEMPTS)) {
        const aStore = db.createObjectStore(STORES.ATTEMPTS, { keyPath: "id" });
        aStore.createIndex("completedAt", "completedAt", { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  return dbPromise;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

const SEED_VERSION = 3;

export async function initializeBankIfEmpty(): Promise<{ seeded: boolean; total: number }> {
  const db = await openDb();
  const countTx = db.transaction([STORES.QUESTIONS, STORES.META], "readonly");
  const qReadStore = countTx.objectStore(STORES.QUESTIONS);
  const mReadStore = countTx.objectStore(STORES.META);
  const [count, latestEngCheck, latestCrsCheck, seedVersionRec] = await Promise.all([
    requestToPromise(qReadStore.count()),
    requestToPromise(qReadStore.get("ENG-TXT-0012")),
    requestToPromise(qReadStore.get("CRS-SOV-0007")),
    requestToPromise(mReadStore.get("seedVersion")),
  ]);

  const currentVersion = Number(seedVersionRec?.value ?? 0);
  if (count >= SEED_QUESTIONS.length && currentVersion >= SEED_VERSION && latestEngCheck && latestCrsCheck) {
    return { seeded: false, total: count };
  }

  const writeTx = db.transaction([STORES.QUESTIONS, STORES.META], "readwrite");
  const qStore = writeTx.objectStore(STORES.QUESTIONS);
  const mStore = writeTx.objectStore(STORES.META);

  for (const q of SEED_QUESTIONS) {
    qStore.put(q);
  }

  mStore.put({ key: "seedVersion", value: SEED_VERSION });

  if (count === 0) {
    mStore.put({ key: "readingText", value: DEFAULT_READING_TEXT });
    mStore.put({ key: "duplicatesRejected", value: {} });
  }

  await txDone(writeTx);
  return { seeded: count === 0, total: Math.max(count, SEED_QUESTIONS.length) };
}

export async function getAllQuestions(): Promise<Question[]> {
  const db = await openDb();
  const tx = db.transaction(STORES.QUESTIONS, "readonly");
  const items = await requestToPromise(tx.objectStore(STORES.QUESTIONS).getAll());
  return items as Question[];
}

export async function getQuestionsBySubject(subject: SubjectName): Promise<Question[]> {
  const db = await openDb();
  const tx = db.transaction(STORES.QUESTIONS, "readonly");
  const index = tx.objectStore(STORES.QUESTIONS).index("subject");
  const items = await requestToPromise(index.getAll(IDBKeyRange.only(subject)));
  return items as Question[];
}

export async function getDuplicatesRejectedMap(): Promise<Record<string, number>> {
  const db = await openDb();
  const tx = db.transaction(STORES.META, "readonly");
  const record = await requestToPromise(tx.objectStore(STORES.META).get("duplicatesRejected"));
  return (record?.value as Record<string, number>) ?? {};
}

async function incrementDuplicatesRejected(subject: SubjectName, delta: number): Promise<void> {
  if (delta <= 0) return;
  const db = await openDb();
  const tx = db.transaction(STORES.META, "readwrite");
  const store = tx.objectStore(STORES.META);
  const existing = await requestToPromise(store.get("duplicatesRejected"));
  const map: Record<string, number> = (existing?.value as Record<string, number>) ?? {};
  map[subject] = (map[subject] ?? 0) + delta;
  store.put({ key: "duplicatesRejected", value: map });
  await txDone(tx);
}

export async function getSubjectStatsMatrix(): Promise<SubjectStats[]> {
  const [allQuestions, rejectedMap] = await Promise.all([
    getAllQuestions(),
    getDuplicatesRejectedMap(),
  ]);

  const bySubject = new Map<SubjectName, Question[]>();
  for (const q of allQuestions) {
    const arr = bySubject.get(q.subject) ?? [];
    arr.push(q);
    bySubject.set(q.subject, arr);
  }

  return SUBJECT_LIST.map((cfg) => {
    const list = bySubject.get(cfg.name) ?? [];
    const topicCounts: Record<string, number> = {};
    for (const t of cfg.topics) {
      topicCounts[t.name] = 0;
    }
    for (const q of list) {
      topicCounts[q.topic] = (topicCounts[q.topic] ?? 0) + 1;
    }
    const topicsCovered = cfg.topics.filter((t) => (topicCounts[t.name] ?? 0) > 0).length;

    return {
      subject: cfg.name,
      count: list.length,
      topicsCovered,
      totalTopics: cfg.topics.length,
      duplicatesRejected: rejectedMap[cfg.name] ?? 0,
      topicCounts,
    };
  });
}

export interface IngestResult {
  added: number;
  rejectedDuplicates: number;
  rejectedInvalid: number;
  rejectedQuota: number;
  addedQuestions: Question[];
  rejectionSamples: string[];
}

/**
 * Validates, deduplicates (fingerprint + Jaccard >= 0.80 against ALL existing
 * questions in that subject), enforces the 1,000-question per-subject cap,
 * assigns deterministic IDs, and persists into IndexedDB.
 */
export async function ingestQuestionsForSubject(
  subject: SubjectName,
  candidates: unknown[],
  options?: { enforceTopicQuota?: boolean }
): Promise<IngestResult> {
  const existing = await getQuestionsBySubject(subject);
  const index = buildDuplicateIndex(existing);
  const existingIds = new Set(existing.map((q) => q.id));

  // Track sequence numbers per topic code
  const topicCounters = new Map<string, number>();
  for (const q of existing) {
    topicCounters.set(q.topic, (topicCounters.get(q.topic) ?? 0) + 1);
  }

  let currentSubjectCount = existing.length;
  let added = 0;
  let rejectedDuplicates = 0;
  let rejectedInvalid = 0;
  let rejectedQuota = 0;
  const addedQuestions: Question[] = [];
  const rejectionSamples: string[] = [];

  for (const raw of candidates) {
    if (!validateQuestionShape(raw)) {
      rejectedInvalid++;
      continue;
    }

    if (raw.subject !== subject) {
      rejectedInvalid++;
      continue;
    }

    if (currentSubjectCount >= 1000) {
      rejectedQuota++;
      continue;
    }

    if (options?.enforceTopicQuota) {
      const cfg = SUBJECT_LIST.find((s) => s.name === subject);
      const tCfg = cfg?.topics.find((t) => t.name === raw.topic);
      if (tCfg && (topicCounters.get(raw.topic) ?? 0) >= tCfg.quota) {
        rejectedQuota++;
        continue;
      }
    }

    const dupCheck = evaluateCandidateDuplicate(raw.prompt, index);
    if (dupCheck.isDuplicate) {
      rejectedDuplicates++;
      if (rejectionSamples.length < 3) {
        rejectionSamples.push(
          `${dupCheck.reason === "exact_fingerprint" ? "Exact hash match" : `Jaccard ${((dupCheck.similarity ?? 0) * 100).toFixed(0)}%`}: "${raw.prompt.slice(0, 72)}..."`
        );
      }
      continue;
    }

    // Assign clean unique ID
    let seq = (topicCounters.get(raw.topic) ?? 0) + 1;
    let id = raw.id && !existingIds.has(raw.id) ? raw.id : generateQuestionId(subject, raw.topic, seq);
    while (existingIds.has(id)) {
      seq++;
      id = generateQuestionId(subject, raw.topic, seq);
    }

    topicCounters.set(raw.topic, seq);
    existingIds.add(id);
    currentSubjectCount++;

    const cleanQuestion: Question = {
      id,
      subject,
      topic: raw.topic,
      subtopic: raw.subtopic.trim(),
      difficulty: raw.difficulty,
      passage: raw.passage ? raw.passage.trim() : null,
      prompt: raw.prompt.trim(),
      options: {
        A: raw.options.A.trim(),
        B: raw.options.B.trim(),
        C: raw.options.C.trim(),
        D: raw.options.D.trim(),
      },
      answer: raw.answer,
      explanation: raw.explanation.trim(),
      fingerprint: dupCheck.fingerprint || computeFingerprint(raw.prompt),
    };

    registerAcceptedInIndex(cleanQuestion.id, cleanQuestion.prompt, cleanQuestion.fingerprint, index);
    addedQuestions.push(cleanQuestion);
    added++;
  }

  if (addedQuestions.length > 0) {
    const db = await openDb();
    const tx = db.transaction(STORES.QUESTIONS, "readwrite");
    const store = tx.objectStore(STORES.QUESTIONS);
    for (const q of addedQuestions) {
      store.put(q);
    }
    await txDone(tx);
  }

  if (rejectedDuplicates > 0) {
    await incrementDuplicatesRejected(subject, rejectedDuplicates);
  }

  return {
    added,
    rejectedDuplicates,
    rejectedInvalid,
    rejectedQuota,
    addedQuestions,
    rejectionSamples,
  };
}

/**
 * Imports a JSON array containing questions across one or multiple subjects,
 * grouping by subject and deduplicating against IndexedDB.
 */
export async function importMixedJsonBank(items: unknown[]): Promise<{
  totalAdded: number;
  totalRejectedDuplicates: number;
  totalRejectedInvalid: number;
  totalRejectedQuota: number;
  perSubject: Record<string, number>;
}> {
  const grouped = new Map<SubjectName, unknown[]>();
  let invalidTopLevel = 0;

  for (const item of items) {
    if (!item || typeof item !== "object" || typeof (item as Record<string, unknown>).subject !== "string") {
      invalidTopLevel++;
      continue;
    }
    const subj = (item as Record<string, unknown>).subject as SubjectName;
    if (!SUBJECT_LIST.some((s) => s.name === subj)) {
      invalidTopLevel++;
      continue;
    }
    const arr = grouped.get(subj) ?? [];
    arr.push(item);
    grouped.set(subj, arr);
  }

  let totalAdded = 0;
  let totalRejectedDuplicates = 0;
  let totalRejectedInvalid = invalidTopLevel;
  let totalRejectedQuota = 0;
  const perSubject: Record<string, number> = {};

  for (const [subj, list] of grouped.entries()) {
    const res = await ingestQuestionsForSubject(subj, list);
    totalAdded += res.added;
    totalRejectedDuplicates += res.rejectedDuplicates;
    totalRejectedInvalid += res.rejectedInvalid;
    totalRejectedQuota += res.rejectedQuota;
    perSubject[subj] = res.added;
  }

  return {
    totalAdded,
    totalRejectedDuplicates,
    totalRejectedInvalid,
    totalRejectedQuota,
    perSubject,
  };
}

export async function getReadingTextConfig(): Promise<ReadingTextConfig> {
  const db = await openDb();
  const tx = db.transaction(STORES.META, "readonly");
  const record = await requestToPromise(tx.objectStore(STORES.META).get("readingText"));
  return (record?.value as ReadingTextConfig) ?? DEFAULT_READING_TEXT;
}

export async function saveReadingTextConfig(config: ReadingTextConfig): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORES.META, "readwrite");
  tx.objectStore(STORES.META).put({ key: "readingText", value: { ...config, updatedAt: Date.now() } });
  await txDone(tx);
}

export async function saveExamAttempt(attempt: ExamAttemptRecord): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORES.ATTEMPTS, "readwrite");
  tx.objectStore(STORES.ATTEMPTS).put(attempt);
  await txDone(tx);
}

export async function getExamAttempts(): Promise<ExamAttemptRecord[]> {
  const db = await openDb();
  const tx = db.transaction(STORES.ATTEMPTS, "readonly");
  const all = (await requestToPromise(tx.objectStore(STORES.ATTEMPTS).getAll())) as ExamAttemptRecord[];
  return all.sort((a, b) => b.completedAt - a.completedAt);
}

export async function getWeakSpotQuestions(): Promise<{
  questions: Question[];
  missedIds: Set<string>;
}> {
  const [attempts, allQuestions] = await Promise.all([getExamAttempts(), getAllQuestions()]);

  // Build latest status of each question from chronological attempts:
  // If missed in an attempt, add to weak spots; if subsequently answered correctly in a later attempt, clear it.
  const chronological = [...attempts].sort((a, b) => a.completedAt - b.completedAt);
  const weakSet = new Set<string>();

  for (const att of chronological) {
    const missedInAtt = new Set(att.missedQuestionIds);
    for (const qId of att.questionIds) {
      if (missedInAtt.has(qId)) {
        weakSet.add(qId);
      } else if (att.answers[qId]) {
        // Answered correctly in this later attempt -> resolved!
        weakSet.delete(qId);
      }
    }
  }

  const questions = allQuestions.filter((q) => weakSet.has(q.id));
  return { questions, missedIds: weakSet };
}

export async function clearSubjectBank(subject: SubjectName): Promise<number> {
  const db = await openDb();
  const items = await getQuestionsBySubject(subject);
  const tx = db.transaction(STORES.QUESTIONS, "readwrite");
  const store = tx.objectStore(STORES.QUESTIONS);
  for (const item of items) {
    store.delete(item.id);
  }
  await txDone(tx);
  return items.length;
}
