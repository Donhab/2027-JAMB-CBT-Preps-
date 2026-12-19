import { useCallback, useEffect, useState } from "react";
import { AccessGate } from "./components/AccessGate";
import { AdminCodeGeneratorModal } from "./components/AdminCodeGeneratorModal";
import { AdminDrawer } from "./components/AdminDrawer";
import { CbtSimulator } from "./components/CbtSimulator";
import { ExamResults } from "./components/ExamResults";
import { HomeLauncher } from "./components/HomeLauncher";
import {
  UNLOCKED_CODE_STORAGE_KEY,
  UNLOCKED_EXPIRES_STORAGE_KEY,
  UNLOCKED_STORAGE_KEY,
  getOrCreateDeviceId,
  reverifyUnlockedSessionOnReload,
} from "./config/firebaseAccess";
import { DEFAULT_READING_TEXT, SUBJECT_LIST } from "./data/syllabus";
import {
  getExamAttempts,
  getQuestionsBySubject,
  getReadingTextConfig,
  getSubjectStatsMatrix,
  getWeakSpotQuestions,
  initializeBankIfEmpty,
  saveExamAttempt,
} from "./db/indexedDb";
import type {
  ActiveExamSession,
  AppAccessMode,
  ExamAttemptRecord,
  Question,
  ReadingTextConfig,
  SubjectName,
  SubjectStats,
} from "./types/exam";
import {
  buildDemoSession,
  buildFullUtmeMockSession,
  buildTopicDrillSession,
  buildWeakSpotSession,
  scoreExamSession,
} from "./utils/examEngine";

// Live Selar checkout link for PremierUTME JAMB CBT full access pass
export const BUY_URL = "https://selar.com/00019267p0";

const SAVED_SESSION_KEY = "premier_utme_active_session_v1";

function loadSavedSession(): ActiveExamSession | null {
  try {
    const raw = localStorage.getItem(SAVED_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveExamSession;
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getInitialAccessMode(): AppAccessMode {
  try {
    return localStorage.getItem(UNLOCKED_STORAGE_KEY) === "true" ? "full" : "gate";
  } catch {
    return "gate";
  }
}

export default function App() {
  const [accessMode, setAccessMode] = useState<AppAccessMode>(() => getInitialAccessMode());
  const [gateNotice, setGateNotice] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  const [statsMatrix, setStatsMatrix] = useState<SubjectStats[]>([]);
  const [attempts, setAttempts] = useState<ExamAttemptRecord[]>([]);
  const [weakQuestions, setWeakQuestions] = useState<Question[]>([]);
  const [readingText, setReadingText] = useState<ReadingTextConfig>(DEFAULT_READING_TEXT);

  const [savedSession, setSavedSession] = useState<ActiveExamSession | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(null);
  const [completedResult, setCompletedResult] = useState<{
    attempt: ExamAttemptRecord;
    questions: Question[];
  } | null>(null);

  const [adminOpen, setAdminOpen] = useState(false);
  const [codeAdminOpen, setCodeAdminOpen] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get("admin") === "true";
    } catch {
      return false;
    }
  });

  const refreshBankState = useCallback(async () => {
    const [matrix, attemptList, weakData, rtConfig] = await Promise.all([
      getSubjectStatsMatrix(),
      getExamAttempts(),
      getWeakSpotQuestions(),
      getReadingTextConfig(),
    ]);
    setStatsMatrix(matrix);
    setAttempts(attemptList);
    setWeakQuestions(weakData.questions);
    setReadingText(rtConfig);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      try {
        // Ensure a persistent deviceId exists in localStorage on first load
        getOrCreateDeviceId();

        await initializeBankIfEmpty();
        if (cancelled) return;
        await refreshBankState();
        if (cancelled) return;
        setSavedSession(loadSavedSession());

        // Re-verify an already unlocked session against Firestore when online
        if (localStorage.getItem(UNLOCKED_STORAGE_KEY) === "true") {
          reverifyUnlockedSessionOnReload().then((check) => {
            if (cancelled) return;
            if (!check.stillValid) {
              try {
                localStorage.removeItem(UNLOCKED_STORAGE_KEY);
                localStorage.removeItem(UNLOCKED_CODE_STORAGE_KEY);
                localStorage.removeItem(UNLOCKED_EXPIRES_STORAGE_KEY);
              } catch {
                // ignore
              }
              setActiveSession(null);
              setCompletedResult(null);
              setGateNotice(check.reason || "Please re-enter your access code.");
              setAccessMode("gate");
            }
          });
        }
      } catch (err) {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : "Failed to initialize IndexedDB bank.");
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    };

    boot();
    return () => {
      cancelled = true;
    };
  }, [refreshBankState]);

  // Auto-save active session to localStorage
  useEffect(() => {
    if (activeSession) {
      try {
        localStorage.setItem(SAVED_SESSION_KEY, JSON.stringify(activeSession));
      } catch {
        // ignore storage quota edge cases
      }
    }
  }, [activeSession]);

  const handleUnlockFull = useCallback(() => {
    try {
      localStorage.setItem(UNLOCKED_STORAGE_KEY, "true");
    } catch {
      // ignore storage edge cases
    }
    setGateNotice(null);
    setCompletedResult(null);
    setActiveSession(null);
    setAccessMode("full");
  }, []);

  const handleSwitchMode = useCallback(() => {
    try {
      localStorage.removeItem(UNLOCKED_STORAGE_KEY);
      localStorage.removeItem(UNLOCKED_CODE_STORAGE_KEY);
      localStorage.removeItem(UNLOCKED_EXPIRES_STORAGE_KEY);
      localStorage.removeItem(SAVED_SESSION_KEY);
    } catch {
      // ignore storage edge cases
    }
    setGateNotice(null);
    setSavedSession(null);
    setActiveSession(null);
    setCompletedResult(null);
    setAdminOpen(false);
    setAccessMode("gate");
  }, []);

  // Automatically lock out active 24-hour trial sessions when their timer ends (even offline)
  useEffect(() => {
    if (accessMode !== "full") return;

    const checkExpiry = () => {
      try {
        const raw = localStorage.getItem(UNLOCKED_EXPIRES_STORAGE_KEY);
        if (!raw) return;
        const expiresMs = Number(raw);
        if (Number.isFinite(expiresMs) && expiresMs > 0 && Date.now() > expiresMs) {
          localStorage.removeItem(UNLOCKED_STORAGE_KEY);
          localStorage.removeItem(UNLOCKED_CODE_STORAGE_KEY);
          localStorage.removeItem(UNLOCKED_EXPIRES_STORAGE_KEY);
          setActiveSession(null);
          setCompletedResult(null);
          setAdminOpen(false);
          setGateNotice("Your 24-hour trial has ended. Enter a full access code to continue.");
          setAccessMode("gate");
        }
      } catch {
        // ignore storage errors
      }
    };

    checkExpiry();
    const timer = window.setInterval(checkExpiry, 60_000);
    return () => window.clearInterval(timer);
  }, [accessMode]);

  const handleStartDemo = useCallback(async () => {
    let demoSubject: SubjectName = "Use of English";
    let pool = await getQuestionsBySubject("Use of English");

    if (pool.length === 0) {
      for (const s of SUBJECT_LIST) {
        const candidate = await getQuestionsBySubject(s.name);
        if (candidate.length > 0) {
          demoSubject = s.name;
          pool = candidate;
          break;
        }
      }
    }

    const session = buildDemoSession(pool, demoSubject);
    setAccessMode("demo");
    setCompletedResult(null);
    setActiveSession(session);
  }, []);

  const handleStartMock = async (electives: SubjectName[], durationMinutes: number) => {
    if (accessMode !== "full") {
      handleSwitchMode();
      return;
    }
    const subjects: SubjectName[] = ["Use of English", ...electives];
    const poolMap = new Map<SubjectName, Question[]>();
    await Promise.all(
      subjects.map(async (subj) => {
        const list = await getQuestionsBySubject(subj);
        poolMap.set(subj, list);
      })
    );

    const session = buildFullUtmeMockSession(poolMap, electives, durationMinutes);
    setCompletedResult(null);
    setActiveSession(session);
  };

  const handleStartDrill = async (
    subject: SubjectName,
    topic: string,
    count: number,
    instantExplanation: boolean
  ) => {
    const safeSubject = accessMode === "demo" ? "Use of English" : subject;
    const safeCount = accessMode === "demo" ? Math.min(10, count) : count;
    const pool = await getQuestionsBySubject(safeSubject);
    const session = buildTopicDrillSession(safeSubject, topic, pool, safeCount, instantExplanation);
    setCompletedResult(null);
    setActiveSession(session);
  };

  const handleStartWeakSpot = (subjectFilter: SubjectName | "All Subjects") => {
    if (accessMode !== "full") {
      handleSwitchMode();
      return;
    }
    const session = buildWeakSpotSession(weakQuestions, subjectFilter);
    setCompletedResult(null);
    setActiveSession(session);
  };

  const handleSubmitExam = useCallback(
    async (finalSession: ActiveExamSession) => {
      const record = scoreExamSession(finalSession);
      await saveExamAttempt(record);
      localStorage.removeItem(SAVED_SESSION_KEY);
      setSavedSession(null);
      setActiveSession(null);
      setCompletedResult({
        attempt: record,
        questions: finalSession.questions,
      });
      await refreshBankState();
    },
    [refreshBankState]
  );

  const handleExitExam = useCallback(() => {
    setSavedSession(loadSavedSession());
    setActiveSession(null);
  }, []);

  const handleDiscardSaved = () => {
    localStorage.removeItem(SAVED_SESSION_KEY);
    setSavedSession(null);
  };

  const handleResumeSaved = () => {
    if (!savedSession) return;
    setCompletedResult(null);
    setActiveSession(savedSession);
  };

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1210] text-slate-200">
        <div className="text-center">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <p className="text-sm font-medium">Loading UTME Question Bank...</p>
        </div>
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1210] p-6 text-slate-200">
        <div className="max-w-md rounded-2xl border border-red-800/70 bg-[#141D1A] p-6">
          <h1 className="text-lg font-bold text-white">Storage Initialization Error</h1>
          <p className="mt-2 text-sm text-red-200">{bootError}</p>
        </div>
      </div>
    );
  }

  if (accessMode === "gate") {
    return (
      <>
        <AccessGate
          buyUrl={BUY_URL}
          initialNotice={gateNotice}
          onUnlockFull={handleUnlockFull}
          onStartDemo={handleStartDemo}
          onOpenCodeAdmin={() => setCodeAdminOpen(true)}
        />
        <AdminCodeGeneratorModal
          open={codeAdminOpen}
          onClose={() => setCodeAdminOpen(false)}
        />
      </>
    );
  }

  if (activeSession) {
    return (
      <CbtSimulator
        session={activeSession}
        onUpdateSession={(updater) =>
          setActiveSession((prev) => (prev ? updater(prev) : prev))
        }
        onSubmitExam={handleSubmitExam}
        onExitExam={handleExitExam}
      />
    );
  }

  if (completedResult) {
    return (
      <div className="min-h-screen bg-[#0B1210] text-slate-100">
        <ExamResults
          attempt={completedResult.attempt}
          questions={completedResult.questions}
          isDemoMode={accessMode === "demo"}
          buyUrl={BUY_URL}
          onUnlockFull={handleSwitchMode}
          onBackHome={() => setCompletedResult(null)}
          onRetryWeakSpots={() => {
            const missedSet = new Set(completedResult.attempt.missedQuestionIds);
            const missedQs = completedResult.questions.filter((q) => missedSet.has(q.id));
            if (missedQs.length > 0) {
              const session = buildWeakSpotSession(missedQs, "All Subjects");
              setCompletedResult(null);
              setActiveSession(session);
            }
          }}
        />
      </div>
    );
  }

  return (
    <>
      <HomeLauncher
        statsMatrix={statsMatrix}
        attempts={attempts}
        weakQuestions={weakQuestions}
        readingText={readingText}
        savedSession={savedSession}
        isDemoMode={accessMode === "demo"}
        buyUrl={BUY_URL}
        onResumeSavedSession={handleResumeSaved}
        onDiscardSavedSession={handleDiscardSaved}
        onStartMock={handleStartMock}
        onStartDrill={handleStartDrill}
        onStartWeakSpot={handleStartWeakSpot}
        onStartDemo={handleStartDemo}
        onSwitchMode={handleSwitchMode}
        onOpenAdmin={() => {
          if (accessMode === "full") setAdminOpen(true);
        }}
      />

      {accessMode === "full" && (
        <AdminDrawer
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          statsMatrix={statsMatrix}
          readingText={readingText}
          onBankUpdated={refreshBankState}
          onReadingTextUpdated={(cfg) => setReadingText(cfg)}
        />
      )}

      <AdminCodeGeneratorModal
        open={codeAdminOpen}
        onClose={() => setCodeAdminOpen(false)}
      />
    </>
  );
}
