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

/**
 * Samples up to `targetCount` questions for a subject, balanced proportionally across topics
 * while keeping passage-linked questions grouped together cleanly.
 */
export function sampleSubjectQuestions(
  allSubjectQuestions: Question[],
  subject: SubjectName,
  targetCount: number
): Question[] {
  if (allSubjectQuestions.length <= targetCount) {
    return shuffleArray(allSubjectQuestions);
  }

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
    const readingPool = shuffleArray(byTopic.get("UTME Reading Text") ?? []);
    const readingTarget = Math.min(readingPool.length, 12);
    for (const q of readingPool.slice(0, readingTarget)) {
      if (selected.length < targetCount && !usedIds.has(q.id)) {
        selected.push(q);
        usedIds.add(q.id);
      }
    }
  }

  // Proportional pick per topic based on IBASS syllabus quota
  for (const topicCfg of config.topics) {
    if (subject === "Use of English" && topicCfg.name === "UTME Reading Text") continue;
    const pool = shuffleArray(byTopic.get(topicCfg.name) ?? []);
    const quotaShare = Math.max(1, Math.round((topicCfg.quota / config.totalQuota) * targetCount));
    for (const q of pool.slice(0, quotaShare)) {
      if (selected.length < targetCount && !usedIds.has(q.id)) {
        selected.push(q);
        usedIds.add(q.id);
      }
    }
  }

  // Top up remaining slots if any topic had fewer items than its share
  if (selected.length < targetCount) {
    const remainder = shuffleArray(allSubjectQuestions.filter((q) => !usedIds.has(q.id)));
    for (const q of remainder) {
      if (selected.length >= targetCount) break;
      selected.push(q);
      usedIds.add(q.id);
    }
  }

  return selected;
}

export function buildFullUtmeMockSession(
  questionsBySubject: Map<SubjectName, Question[]>,
  electives: SubjectName[],
  durationMinutes: number
): ActiveExamSession {
  const subjects: SubjectName[] = ["Use of English", ...electives];
  const combined: Question[] = [];

  for (const subj of subjects) {
    const pool = questionsBySubject.get(subj) ?? [];
    const target = subj === "Use of English" ? 60 : 40;
    const sampled = sampleSubjectQuestions(pool, subj, target);
    combined.push(...sampled);
  }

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
  const picked = shuffleArray(filtered).slice(0, count);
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
  const picked = shuffleArray(filtered).slice(0, 50);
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
