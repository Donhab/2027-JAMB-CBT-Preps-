import { getSubjectConfig } from "../data/syllabus";
import type {
  ActiveExamSession,
  ExamAttemptRecord,
  OptionKey,
  Question,
  SubjectName,
  SubjectScoreBreakdown,
} from "../types/exam";

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const SEEN_IDS_STORAGE_KEY = "premier_utme_seen_ids_v1";
const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

function loadSeenIdSet(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_IDS_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((v): v is string => typeof v === "string")) : new Set();
  } catch {
    return new Set();
  }
}

function saveSeenIdSet(ids: Set<string>): void {
  try {
    // Keep storage compact even across 10,000+ questions
    const list = Array.from(ids);
    const trimmed = list.length > 15000 ? list.slice(list.length - 15000) : list;
    localStorage.setItem(SEEN_IDS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota edge cases
  }
}

function prioritizeUnseen(pool: Question[], seen: Set<string>): Question[] {
  const unseen = shuffleArray(pool.filter((q) => !seen.has(q.id)));
  if (unseen.length >= pool.length) return unseen;
  const alreadySeen = shuffleArray(pool.filter((q) => seen.has(q.id)));
  return [...unseen, ...alreadySeen];
}

const META_OPTION_PATTERN = /\b(all of the above|none of the above|both [a-d]|above statements|options? [a-d] and [a-d]|only [a-d] and [a-d]|neither [a-d])\b/i;

/**
 * Randomly shuffles A/B/C/D option order while keeping the exact answer letter
 * synchronized. Skips questions containing meta-references like "both A and B".
 */
export function shuffleQuestionOptions(q: Question): Question {
  const vals = OPTION_KEYS.map((k) => q.options[k]);
  if (vals.some((text) => META_OPTION_PATTERN.test(text))) {
    return q;
  }

  const pairs = OPTION_KEYS.map((k) => ({ key: k, text: q.options[k] }));
  const shuffled = shuffleArray(pairs);
  const nextOptions = {} as Record<OptionKey, string>;
  let nextAnswer: OptionKey = q.answer;

  shuffled.forEach((entry, idx) => {
    const newKey = OPTION_KEYS[idx];
    nextOptions[newKey] = entry.text;
    if (entry.key === q.answer) {
      nextAnswer = newKey;
    }
  });

  return {
    ...q,
    options: nextOptions,
    answer: nextAnswer,
  };
}

/**
 * Samples up to `targetCount` questions for a subject, prioritizing UNSEEN questions,
 * balanced proportionally across topics, and shuffled on every practice session.
 */
export function sampleSubjectQuestions(
  allSubjectQuestions: Question[],
  subject: SubjectName,
  targetCount: number,
  seenIds?: Set<string>
): Question[] {
  const seen = seenIds ?? loadSeenIdSet();

  if (allSubjectQuestions.length <= targetCount) {
    return prioritizeUnseen(allSubjectQuestions, seen).map(shuffleQuestionOptions);
  }

  // Reset seen cycle for this subject only if fewer than targetCount unseen remain
  const unseenInSubject = allSubjectQuestions.filter((q) => !seen.has(q.id));
  const activeSeen =
    unseenInSubject.length < targetCount
      ? new Set(Array.from(seen).filter((id) => !allSubjectQuestions.some((q) => q.id === id)))
      : seen;

  const config = getSubjectConfig(subject);
  const byTopic = new Map<string, Question[]>();
  for (const q of allSubjectQuestions) {
    const list = byTopic.get(q.topic) ?? [];
    list.push(q);
    byTopic.set(q.topic, list);
  }

  const selected: Question[] = [];
  const usedIds = new Set<string>();

  // For Use of English Full UTME Mock, guarantee prescribed reading text questions (10–12 Qs)
  if (subject === "Use of English" && targetCount >= 60) {
    const readingPool = prioritizeUnseen(byTopic.get("UTME Reading Text") ?? [], activeSeen);
    const readingTarget = Math.min(readingPool.length, 12);
    for (const q of readingPool.slice(0, readingTarget)) {
      if (selected.length < targetCount && !usedIds.has(q.id)) {
        selected.push(q);
        usedIds.add(q.id);
      }
    }
  }

  // Proportional pick per topic based on IBASS syllabus quota (unseen first)
  for (const topicCfg of config.topics) {
    if (subject === "Use of English" && topicCfg.name === "UTME Reading Text") continue;
    const pool = prioritizeUnseen(byTopic.get(topicCfg.name) ?? [], activeSeen);
    const quotaShare = Math.max(1, Math.round((topicCfg.quota / config.totalQuota) * targetCount));
    for (const q of pool.slice(0, quotaShare)) {
      if (selected.length < targetCount && !usedIds.has(q.id)) {
        selected.push(q);
        usedIds.add(q.id);
      }
    }
  }

  // Top up remaining slots if any topic had fewer items than its share (unseen first)
  if (selected.length < targetCount) {
    const remainder = prioritizeUnseen(
      allSubjectQuestions.filter((q) => !usedIds.has(q.id)),
      activeSeen
    );
    for (const q of remainder) {
      if (selected.length >= targetCount) break;
      selected.push(q);
      usedIds.add(q.id);
    }
  }

  // Update seen IDs (resetting this subject's previous IDs if we cycled around)
  const nextSeen = new Set(activeSeen);
  for (const q of selected) {
    nextSeen.add(q.id);
  }
  if (!seenIds) {
    saveSeenIdSet(nextSeen);
  }

  return shuffleArray(selected).map(shuffleQuestionOptions);
}

export function buildFullUtmeMockSession(
  questionsBySubject: Map<SubjectName, Question[]>,
  electives: SubjectName[],
  durationMinutes: number
): ActiveExamSession {
  const subjects: SubjectName[] = ["Use of English", ...electives];
  const combined: Question[] = [];
  const seen = loadSeenIdSet();

  for (const subj of subjects) {
    const pool = questionsBySubject.get(subj) ?? [];
    const target = subj === "Use of English" ? 60 : 40;
    const sampled = sampleSubjectQuestions(pool, subj, target, seen);
    for (const q of sampled) seen.add(q.id);
    combined.push(...sampled);
  }

  saveSeenIdSet(seen);

  const durationSeconds = Math.max(60, durationMinutes * 60);

  return {
    id: `mock-${Date.now()}`,
    mode: "mock",
    title: "Full UTME Mock Examination",
    subjects,
    questions: combined,
    answers: {},
    flagged: {},
    currentIndex: 0,
    activeSubject: "Use of English",
    durationSeconds,
    remainingSeconds: durationSeconds,
    instantExplanation: false,
    startedAt: Date.now(),
  };
}

export function buildTopicDrillSession(
  subject: SubjectName,
  topic: string,
  pool: Question[],
  count: number,
  instantExplanation: boolean
): ActiveExamSession {
  const filtered = topic === "All Topics" ? pool : pool.filter((q) => q.topic === topic);
  const seen = loadSeenIdSet();
  const picked = prioritizeUnseen(filtered, seen).slice(0, count).map(shuffleQuestionOptions);
  for (const q of picked) seen.add(q.id);
  saveSeenIdSet(seen);
  const durationSeconds = Math.max(5 * 60, picked.length * 60);

  return {
    id: `drill-${Date.now()}`,
    mode: "drill",
    title: `${subject} · ${topic}`,
    subjects: [subject],
    questions: picked,
    answers: {},
    flagged: {},
    currentIndex: 0,
    activeSubject: subject,
    durationSeconds,
    remainingSeconds: durationSeconds,
    instantExplanation,
    startedAt: Date.now(),
  };
}

export function buildWeakSpotSession(
  weakQuestions: Question[],
  subjectFilter: SubjectName | "All Subjects"
): ActiveExamSession {
  const filtered =
    subjectFilter === "All Subjects"
      ? weakQuestions
      : weakQuestions.filter((q) => q.subject === subjectFilter);
  const picked = shuffleArray(filtered).slice(0, 50).map(shuffleQuestionOptions);
  const subjects = Array.from(new Set(picked.map((q) => q.subject)));
  const durationSeconds = Math.max(5 * 60, picked.length * 60);

  return {
    id: `weak-${Date.now()}`,
    mode: "weak-spot",
    title: `Weak-Spot Retry · ${subjectFilter}`,
    subjects,
    questions: picked,
    answers: {},
    flagged: {},
    currentIndex: 0,
    activeSubject: subjects[0] ?? "Use of English",
    durationSeconds,
    remainingSeconds: durationSeconds,
    instantExplanation: true,
    startedAt: Date.now(),
  };
}

export function buildDemoSession(pool: Question[], subject: SubjectName): ActiveExamSession {
  const picked = shuffleArray(pool).slice(0, 10);
  const durationSeconds = 10 * 60;

  return {
    id: `demo-${Date.now()}`,
    mode: "demo",
    title: `Free 10-Question Demo · ${subject}`,
    subjects: [subject],
    questions: picked,
    answers: {},
    flagged: {},
    currentIndex: 0,
    activeSubject: subject,
    durationSeconds,
    remainingSeconds: durationSeconds,
    instantExplanation: false,
    startedAt: Date.now(),
  };
}

export function scoreExamSession(session: ActiveExamSession): ExamAttemptRecord {
  const breakdownsMap = new Map<SubjectName, { total: number; attempted: number; correct: number }>();

  for (const subj of session.subjects) {
    breakdownsMap.set(subj, { total: 0, attempted: 0, correct: 0 });
  }

  const missedQuestionIds: string[] = [];
  let totalCorrect = 0;

  for (const q of session.questions) {
    const entry = breakdownsMap.get(q.subject) ?? { total: 0, attempted: 0, correct: 0 };
    entry.total += 1;

    const chosen: OptionKey | undefined = session.answers[q.id];
    if (chosen) {
      entry.attempted += 1;
    }
    if (chosen === q.answer) {
      entry.correct += 1;
      totalCorrect += 1;
    } else {
      missedQuestionIds.push(q.id);
    }
    breakdownsMap.set(q.subject, entry);
  }

  const subjectBreakdowns: SubjectScoreBreakdown[] = session.subjects.map((subj) => {
    const entry = breakdownsMap.get(subj) ?? { total: 0, attempted: 0, correct: 0 };
    const scaled100 = entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0;
    return {
      subject: subj,
      total: entry.total,
      attempted: entry.attempted,
      correct: entry.correct,
      scaled100,
    };
  });

  const utmeScore400 =
    session.mode === "mock" && subjectBreakdowns.length === 4
      ? subjectBreakdowns.reduce((sum, s) => sum + s.scaled100, 0)
      : null;

  const totalQuestions = session.questions.length;
  const percentage = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const durationUsedSeconds = Math.max(1, session.durationSeconds - session.remainingSeconds);

  return {
    id: session.id,
    mode: session.mode,
    title: session.title,
    completedAt: Date.now(),
    durationUsedSeconds,
    subjects: session.subjects,
    totalQuestions,
    totalCorrect,
    utmeScore400,
    percentage,
    subjectBreakdowns,
    missedQuestionIds,
    answers: session.answers,
    questionIds: session.questions.map((q) => q.id),
  };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatTrialCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
