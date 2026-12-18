export type SubjectName =
  | "Use of English"
  | "Mathematics"
  | "Biology"
  | "Chemistry"
  | "Physics"
  | "Economics"
  | "Government"
  | "Literature-in-English"
  | "Commerce"
  | "Christian Religious Studies (CRS)";

export type Difficulty = "easy" | "medium" | "hard";
export type OptionKey = "A" | "B" | "C" | "D";

export interface Question {
  id: string;
  subject: SubjectName;
  topic: string;
  subtopic: string;
  difficulty: Difficulty;
  passage: string | null;
  prompt: string;
  options: Record<OptionKey, string>;
  answer: OptionKey;
  explanation: string;
  fingerprint: string;
}

export interface TopicQuota {
  name: string;
  code: string;
  quota: number;
  subtopics: string[];
  requiresPassage?: boolean;
}

export interface SubjectConfig {
  name: SubjectName;
  code: string;
  slug: string;
  utmeMockCount: number; // 60 for Use of English, 40 for electives
  totalQuota: number; // 1000
  topics: TopicQuota[];
}

export interface SubjectStats {
  subject: SubjectName;
  count: number;
  topicsCovered: number;
  totalTopics: number;
  duplicatesRejected: number;
  topicCounts: Record<string, number>;
}

export interface ReadingTextConfig {
  title: string;
  author: string;
  synopsis: string;
  updatedAt: number;
}

export type ExamMode = "mock" | "drill" | "weak-spot" | "demo";
export type AppAccessMode = "gate" | "demo" | "full";

export interface ActiveExamSession {
  id: string;
  mode: ExamMode;
  title: string;
  subjects: SubjectName[];
  questions: Question[];
  answers: Record<string, OptionKey>;
  flagged: Record<string, boolean>;
  currentIndex: number;
  activeSubject: SubjectName;
  durationSeconds: number;
  remainingSeconds: number;
  instantExplanation: boolean;
  startedAt: number;
}

export interface SubjectScoreBreakdown {
  subject: SubjectName;
  total: number;
  attempted: number;
  correct: number;
  scaled100: number;
}

export interface ExamAttemptRecord {
  id: string;
  mode: ExamMode;
  title: string;
  completedAt: number;
  durationUsedSeconds: number;
  subjects: SubjectName[];
  totalQuestions: number;
  totalCorrect: number;
  utmeScore400: number | null; // non-null for 4-subject Full UTME Mock
  percentage: number;
  subjectBreakdowns: SubjectScoreBreakdown[];
  missedQuestionIds: string[];
  answers: Record<string, OptionKey>;
  questionIds: string[];
}
