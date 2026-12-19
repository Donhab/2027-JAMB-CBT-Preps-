import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Database,
  ExternalLink,
  Layers,
  Lock,
  LogOut,
  Play,
  RotateCcw,
  Target,
  Trash2,
} from "lucide-react";
import { SUBJECT_LIST, getSubjectConfig } from "../data/syllabus";
import type {
  ActiveExamSession,
  ExamAttemptRecord,
  Question,
  ReadingTextConfig,
  SubjectName,
  SubjectStats,
} from "../types/exam";
import { formatDuration, formatTrialCountdown } from "../utils/examEngine";

interface HomeLauncherProps {
  statsMatrix: SubjectStats[];
  attempts: ExamAttemptRecord[];
  weakQuestions: Question[];
  readingText: ReadingTextConfig;
  savedSession: ActiveExamSession | null;
  isDemoMode: boolean;
  trialRemainingMs?: number | null;
  buyUrl: string;
  onResumeSavedSession: () => void;
  onDiscardSavedSession: () => void;
  onStartMock: (electives: SubjectName[], durationMinutes: number) => void;
  onStartDrill: (
    subject: SubjectName,
    topic: string,
    count: number,
    instantExplanation: boolean
  ) => void;
  onStartWeakSpot: (subjectFilter: SubjectName | "All Subjects") => void;
  onStartDemo: () => void;
  onSwitchMode: () => void;
  onOpenAdmin: () => void;
}

type ActiveTab = "mock" | "drill" | "weak-spot";

const ELECTIVE_SUBJECTS = SUBJECT_LIST.filter((s) => s.name !== "Use of English");

export const HomeLauncher: React.FC<HomeLauncherProps> = ({
  statsMatrix,
  attempts,
  weakQuestions,
  readingText,
  savedSession,
  isDemoMode,
  trialRemainingMs = null,
  buyUrl,
  onResumeSavedSession,
  onDiscardSavedSession,
  onStartMock,
  onStartDrill,
  onStartWeakSpot,
  onStartDemo,
  onSwitchMode,
  onOpenAdmin,
}) => {
  const isTrialActive = trialRemainingMs !== null && trialRemainingMs > 0;
  const [activeTab, setActiveTab] = useState<ActiveTab>("mock");

  // Full UTME Mock state
  const [selectedElectives, setSelectedElectives] = useState<SubjectName[]>([
    "Mathematics",
    "Physics",
    "Chemistry",
  ]);
  const [durationMinutes, setDurationMinutes] = useState<number>(120);

  // Topic Drill state
  const [drillSubject, setDrillSubject] = useState<SubjectName>("Use of English");
  const [drillTopic, setDrillTopic] = useState<string>("All Topics");
  const [drillCount, setDrillCount] = useState<number>(25);
  const [instantExplanation, setInstantExplanation] = useState<boolean>(true);

  // Weak-Spot Retry state
  const [weakFilter, setWeakFilter] = useState<SubjectName | "All Subjects">("All Subjects");

  const statsMap = useMemo(() => {
    const m = new Map<SubjectName, SubjectStats>();
    for (const s of statsMatrix) {
      m.set(s.subject, s);
    }
    return m;
  }, [statsMatrix]);

  const totalBankQuestions = useMemo(
    () => statsMatrix.reduce((sum, s) => sum + s.count, 0),
    [statsMatrix]
  );

  const bestMockScore = useMemo(() => {
    const mocks = attempts.filter((a) => a.utmeScore400 !== null);
    if (mocks.length === 0) return null;
    return Math.max(...mocks.map((m) => m.utmeScore400 ?? 0));
  }, [attempts]);

  const toggleElective = (subject: SubjectName) => {
    setSelectedElectives((prev) => {
      if (prev.includes(subject)) {
        return prev.filter((s) => s !== subject);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), subject];
      }
      return [...prev, subject];
    });
  };

  const drillSubjectConfig = getSubjectConfig(drillSubject);
  const drillStats = statsMap.get(drillSubject);
  const availableForDrillTopic =
    drillTopic === "All Topics"
      ? drillStats?.count ?? 0
      : drillStats?.topicCounts[drillTopic] ?? 0;

  const weakCountsBySubject = useMemo(() => {
    const m = new Map<SubjectName, number>();
    for (const q of weakQuestions) {
      m.set(q.subject, (m.get(q.subject) ?? 0) + 1);
    }
    return m;
  }, [weakQuestions]);

  const filteredWeakCount =
    weakFilter === "All Subjects"
      ? weakQuestions.length
      : weakCountsBySubject.get(weakFilter) ?? 0;

  return (
    <div className="min-h-screen bg-[#0B1210] text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-emerald-950/80 bg-[#0D1714]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            PremierUTME
          </a>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex">
            <button
              type="button"
              onClick={() => setActiveTab("mock")}
              className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
                activeTab === "mock" ? "text-emerald-400 underline underline-offset-8" : ""
              }`}
            >
              UTME Mock
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("drill")}
              className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
                activeTab === "drill" ? "text-emerald-400 underline underline-offset-8" : ""
              }`}
            >
              Topic Drill
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("weak-spot")}
              className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
                activeTab === "weak-spot" ? "text-emerald-400 underline underline-offset-8" : ""
              }`}
            >
              Weak-Spot Retry
            </button>
            <a
              href="#history"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Score History
            </a>
          </nav>

          {/* Zone 3: Primary action + Logout / Switch Mode */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSwitchMode}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#101C18] px-3 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout / Switch Mode</span>
              <span className="sm:hidden">Switch Mode</span>
            </button>

            {isDemoMode || isTrialActive ? (
              <button
                type="button"
                onClick={onSwitchMode}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{isTrialActive ? "Enter Code" : "Unlock Full App"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-700/70 bg-[#14251F] px-3.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/50 hover:text-white whitespace-nowrap shrink-0"
              >
                <Database className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline">Bank &amp; Generator</span>
                <span className="sm:hidden">Bank</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Active 24-Hour Trial Live Countdown Banner */}
        {isTrialActive && trialRemainingMs !== null && (
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-sky-700/60 bg-sky-950/25 p-4 sm:flex-row sm:items-center sm:px-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-300">
                <Clock className="h-4 w-4" />
                <span>24-Hour Trial Active</span>
                <span className="rounded-md border border-sky-700/70 bg-[#0B1210] px-2 py-0.5 font-mono text-xs text-white tabular-nums">
                  {formatTrialCountdown(trialRemainingMs)} remaining
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
                Full access to all 10 JAMB subjects, mocks, and drills is unlocked. When the countdown ends, the screen locks automatically and asks for an activation code.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={buyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-700/70 bg-[#101E19] px-3.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-950"
              >
                <span>Buy Access Code</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={onSwitchMode}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Enter Activation Code</span>
              </button>
            </div>
          </div>
        )}

        {/* Demo Mode Notice Banner */}
        {isDemoMode && (
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-amber-700/60 bg-amber-950/25 p-4 sm:flex-row sm:items-center sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Lock className="h-3.5 w-3.5" />
                <span>Free 10-Question Demo Mode</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
                You are previewing Use of English (10 questions). Unlock full access to enable all 10 JAMB subjects, 120-minute 400-scale mocks, and Weak-Spot Retry.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={buyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-700/70 bg-[#101E19] px-3.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-950"
              >
                <span>Buy Access Code</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={onSwitchMode}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Unlock Full 10 Subjects</span>
              </button>
            </div>
          </div>
        )}
        {/* Auto-Saved Session Resume Prompt */}
        {savedSession && (
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-700/60 bg-[#11211B] p-4 sm:flex-row sm:items-center sm:px-6">
            <div>
              <p className="text-sm font-semibold text-white">
                Unfinished Session Saved: {savedSession.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-300 font-mono tabular-nums">
                {Object.keys(savedSession.answers).length}/{savedSession.questions.length} answered ·{" "}
                {formatDuration(savedSession.remainingSeconds)} remaining
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onDiscardSavedSession}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Discard</span>
              </button>
              <button
                type="button"
                onClick={onResumeSavedSession}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Resume Exam</span>
              </button>
            </div>
          </div>
        )}

        {/* Hero Introduction + 4-Column KPI Strip */}
        <section className="mb-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald-400">
                10 Subjects · IBASS Syllabus Aligned · 400-Scale UTME Engine
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-white text-balance sm:text-4xl">
                Practice under real JAMB UTME exam conditions.
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                Run timed 4-subject mocks using the 60/40 UTME question ratio, drill individual syllabus topics with instant explanations, or retry missed questions from past attempts.
              </p>
            </div>

            <div className="text-xs text-slate-400">
              Prescribed English Text:{" "}
              <span className="font-medium text-slate-200">{readingText.title}</span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-4">
              <p className="text-xs text-slate-400">Question Bank</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {totalBankQuestions.toLocaleString()}
                <span className="text-sm font-normal text-slate-400"> / 10,000</span>
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-4">
              <p className="text-xs text-slate-400">Weak Spots Queued</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                {weakQuestions.length}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-4">
              <p className="text-xs text-slate-400">Completed Sessions</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {attempts.length}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-4">
              <p className="text-xs text-slate-400">Best UTME Mock</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {bestMockScore !== null ? `${bestMockScore}/400` : "—"}
              </p>
            </div>
          </div>
        </section>

        {/* Mobile/Tablet Segmented Mode Selector */}
        <div className="mb-6 flex items-center gap-1 rounded-xl border border-emerald-950/80 bg-[#111C18] p-1.5 sm:inline-flex">
          <button
            type="button"
            onClick={() => setActiveTab("mock")}
            className={`flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors sm:flex-initial whitespace-nowrap shrink-0 ${
              activeTab === "mock"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Full UTME Mock</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("drill")}
            className={`flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors sm:flex-initial whitespace-nowrap shrink-0 ${
              activeTab === "drill"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Target className="h-4 w-4" />
            <span>Topic Drill</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("weak-spot")}
            className={`flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors sm:flex-initial whitespace-nowrap shrink-0 ${
              activeTab === "weak-spot"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Weak-Spot ({weakQuestions.length})</span>
          </button>
        </div>

        {/* Mode Configurator Panels */}
        {activeTab === "mock" && (
          <section className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5 sm:p-7">
            <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-white sm:text-xl">
                  Full UTME Mock (400-Scale)
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Compulsory Use of English (60-question ratio) plus 3 elective subjects (40-question ratio each).
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-400" />
                <label htmlFor="mock-duration" className="text-xs font-medium text-slate-300">
                  Duration
                </label>
                <select
                  id="mock-duration"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1210] px-3 font-mono text-xs font-medium text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value={120}>120 mins (Standard)</option>
                  <option value={90}>90 mins</option>
                  <option value={60}>60 mins</option>
                  <option value={30}>30 mins (Quick)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Subject Selection Grid */}
              <div className="lg:col-span-2">
                <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                  <span>Select 3 Elective Subjects</span>
                  <span className="font-mono text-emerald-300 tabular-nums">
                    {selectedElectives.length}/3 electives chosen
                  </span>
                </div>

                {/* Locked English Card */}
                <div className="mb-3 flex items-center justify-between rounded-xl border border-emerald-700/60 bg-emerald-950/35 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-white">1. Use of English</p>
                    <p className="text-xs text-slate-300">
                      Compulsory · 60-Q ratio · {statsMap.get("Use of English")?.count ?? 0} in bank
                    </p>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-300">
                    <Check className="h-4 w-4" />
                    Included
                  </span>
                </div>

                {/* 9 Elective Toggle Cards */}
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {ELECTIVE_SUBJECTS.map((subj) => {
                    const isPicked = !isDemoMode && selectedElectives.includes(subj.name);
                    const countInBank = statsMap.get(subj.name)?.count ?? 0;
                    return (
                      <button
                        key={subj.name}
                        type="button"
                        onClick={() => {
                          if (isDemoMode) {
                            onSwitchMode();
                            return;
                          }
                          toggleElective(subj.name);
                        }}
                        className={`flex min-h-[64px] flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                          isDemoMode
                            ? "border-slate-800/70 bg-[#0B1210]/70 text-slate-400 hover:border-amber-700/60"
                            : isPicked
                              ? "border-emerald-500 bg-emerald-950/50 text-white"
                              : "border-slate-800 bg-[#0E1714] text-slate-300 hover:border-slate-700 hover:text-white"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold leading-snug">{subj.name}</span>
                          {isDemoMode ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 shrink-0">
                              <Lock className="h-3 w-3" />
                              <span>Locked</span>
                            </span>
                          ) : (
                            isPicked && <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                          )}
                        </div>
                        <span className="mt-2 font-mono text-xs text-slate-400 tabular-nums">
                          {isDemoMode ? "Full version required" : `${countInBank} / 1,000 Qs`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mock Summary & Launch */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1613] p-5">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {isDemoMode ? "Demo Mode Scope" : "Selected Combination"}
                  </h3>
                  {isDemoMode ? (
                    <div className="mt-3 space-y-2.5 text-xs text-slate-300">
                      <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
                        <span>1. Use of English (Demo)</span>
                        <span className="font-mono text-emerald-300 tabular-nums">10 Qs</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-800/70 pb-2 text-slate-400">
                        <span>2–4. Electives &amp; 120m Mock</span>
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </span>
                      </div>
                      <p className="pt-1 leading-relaxed text-slate-400">
                        Full 120-minute 400-scale mocks across all 10 subjects require an access code.
                      </p>
                    </div>
                  ) : (
                    <>
                      <ul className="mt-3 space-y-2.5 text-sm">
                        {(["Use of English", ...selectedElectives] as SubjectName[]).map((subj, idx) => {
                          const bankCount = statsMap.get(subj)?.count ?? 0;
                          const target = subj === "Use of English" ? 60 : 40;
                          const sessionCount = Math.min(bankCount, target);
                          return (
                            <li
                              key={subj}
                              className="flex items-center justify-between border-b border-slate-800/70 pb-2 text-xs"
                            >
                              <span className="text-slate-200">
                                {idx + 1}. {subj}
                              </span>
                              <span className="font-mono text-emerald-300 tabular-nums">
                                {sessionCount} Qs
                              </span>
                            </li>
                          );
                        })}
                      </ul>

                      {totalBankQuestions < 180 && (
                        <p className="mt-3 text-xs leading-relaxed text-slate-400">
                          Running on starter seed questions. Open{" "}
                          <button
                            type="button"
                            onClick={onOpenAdmin}
                            className="font-semibold text-emerald-300 underline hover:text-emerald-200"
                          >
                            Bank &amp; Generator
                          </button>{" "}
                          to generate 25–50 questions per batch up to 1,000 per subject.
                        </p>
                      )}
                    </>
                  )}
                </div>

                {isDemoMode ? (
                  <div className="mt-6 space-y-2.5">
                    <button
                      type="button"
                      onClick={onStartDemo}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start 10-Question English Demo</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSwitchMode}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-amber-600/60 bg-amber-950/30 px-4 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-900/40"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Unlock Full 10 Subjects</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={selectedElectives.length !== 3}
                    onClick={() => onStartMock(selectedElectives, durationMinutes)}
                    className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>Start Full UTME Mock</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === "drill" && (
          <section className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5 sm:p-7">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-5">
              <div>
                <h2 className="text-lg font-bold text-white sm:text-xl">Topic Drill Mode</h2>
                <p className="mt-1 text-sm text-slate-300">
                  Focus on a single syllabus topic with optional instant step-by-step explanations after every pick.
                </p>
              </div>
              {isDemoMode && (
                <button
                  type="button"
                  onClick={onSwitchMode}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-600/60 bg-amber-950/30 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-900/40"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Unlock Full 10 Subjects</span>
                </button>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="drill-subject" className="mb-2 block text-xs font-medium text-slate-300">
                  1. Choose Subject
                </label>
                <select
                  id="drill-subject"
                  value={isDemoMode ? "Use of English" : drillSubject}
                  onChange={(e) => {
                    const next = e.target.value as SubjectName;
                    if (isDemoMode && next !== "Use of English") {
                      onSwitchMode();
                      return;
                    }
                    setDrillSubject(next);
                    setDrillTopic("All Topics");
                  }}
                  className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  {SUBJECT_LIST.map((s) => {
                    const lockedSubj = isDemoMode && s.name !== "Use of English";
                    return (
                      <option key={s.name} value={s.name} disabled={lockedSubj}>
                        {s.name} {lockedSubj ? "(Locked in Demo)" : `(${statsMap.get(s.name)?.count ?? 0})`}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label htmlFor="drill-topic" className="mb-2 block text-xs font-medium text-slate-300">
                  2. Syllabus Topic
                </label>
                <select
                  id="drill-topic"
                  value={drillTopic}
                  onChange={(e) => setDrillTopic(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="All Topics">
                    All Topics ({drillStats?.count ?? 0} available)
                  </option>
                  {drillSubjectConfig.topics.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} ({drillStats?.topicCounts[t.name] ?? 0} / {t.quota})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-slate-300">
                  3. Drill Length
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[10, 25, 50].map((num) => {
                    const lockedLen = isDemoMode && num > 10;
                    const activeLen = isDemoMode ? num === 10 : drillCount === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          if (lockedLen) {
                            onSwitchMode();
                            return;
                          }
                          setDrillCount(num);
                        }}
                        className={`flex min-h-[46px] items-center justify-center gap-1 rounded-xl border font-mono text-sm font-semibold tabular-nums transition-colors ${
                          lockedLen
                            ? "border-slate-800 bg-[#0B1210]/60 text-slate-500 hover:border-amber-700/60"
                            : activeLen
                              ? "border-emerald-500 bg-emerald-600 text-white"
                              : "border-slate-700 bg-[#0B1210] text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {lockedLen && <Lock className="h-3 w-3 text-amber-400" />}
                        <span>{num} Qs</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-between gap-4 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={instantExplanation}
                  onChange={(e) => setInstantExplanation(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-600 bg-[#0B1210] text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-sm text-slate-200">
                  Show instant explanation &amp; distractor breakdown after selecting an option
                </span>
              </label>

              <button
                type="button"
                disabled={availableForDrillTopic === 0}
                onClick={() =>
                  onStartDrill(
                    isDemoMode ? "Use of English" : drillSubject,
                    drillTopic,
                    isDemoMode ? 10 : drillCount,
                    instantExplanation
                  )
                }
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <span>
                  Start Drill ({Math.min(isDemoMode ? 10 : drillCount, availableForDrillTopic)} Qs)
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {activeTab === "weak-spot" && (
          <section className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5 sm:p-7">
            <div className="mb-5 flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-white sm:text-xl">Weak-Spot Retry Queue</h2>
                <p className="mt-1 text-sm text-slate-300">
                  Questions you missed or skipped in past attempts are automatically queued here until answered correctly.
                </p>
              </div>

              {!isDemoMode && (
                <div className="flex items-center gap-3">
                  <select
                    aria-label="Filter weak spots by subject"
                    value={weakFilter}
                    onChange={(e) => setWeakFilter(e.target.value as SubjectName | "All Subjects")}
                    className="min-h-[44px] rounded-xl border border-slate-700 bg-[#0B1210] px-3 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="All Subjects">All Subjects ({weakQuestions.length})</option>
                    {SUBJECT_LIST.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name} ({weakCountsBySubject.get(s.name) ?? 0})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={filteredWeakCount === 0}
                    onClick={() => onStartWeakSpot(weakFilter)}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Retry {filteredWeakCount} Question{filteredWeakCount === 1 ? "" : "s"}</span>
                  </button>
                </div>
              )}
            </div>

            {isDemoMode ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-amber-800/50 bg-[#0D1613] py-10 px-4 text-center">
                <Lock className="h-8 w-8 text-amber-400" />
                <p className="mt-3 text-sm font-semibold text-white">
                  Weak-Spot Retry Requires Full Access
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-400">
                  Unlock all 10 subjects to save weak-spot queues across mocks and drill missed questions until mastered.
                </p>
                <button
                  type="button"
                  onClick={onSwitchMode}
                  className="mt-4 flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Unlock Full 10 Subjects</span>
                </button>
              </div>
            ) : weakQuestions.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-[#0D1613] py-10 text-center">
                <BookOpen className="h-8 w-8 text-emerald-400/70" />
                <p className="mt-3 text-sm font-semibold text-white">No weak spots queued yet</p>
                <p className="mt-1 max-w-md text-xs text-slate-400">
                  Complete a Full UTME Mock or Topic Drill. Any missed questions will appear here for targeted mastery.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SUBJECT_LIST.filter((s) => (weakCountsBySubject.get(s.name) ?? 0) > 0).map((s) => {
                  const count = weakCountsBySubject.get(s.name) ?? 0;
                  return (
                    <div
                      key={s.name}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0D1613] p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{s.name}</p>
                        <p className="mt-0.5 font-mono text-xs text-amber-300 tabular-nums">
                          {count} question{count > 1 ? "s" : ""} to master
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartWeakSpot(s.name)}
                        className="min-h-[38px] rounded-lg border border-emerald-700/70 bg-emerald-950/40 px-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/60"
                      >
                        Retry
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Recent Attempt History */}
        <section id="history" className="mt-8 rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-white sm:text-lg">Recent Attempt History</h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {attempts.length} recorded
            </span>
          </div>

          {attempts.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No completed exam attempts yet. Launch a Full Mock or Topic Drill above to begin tracking your scores.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="pb-2.5 font-medium">Exam Session</th>
                    <th className="pb-2.5 font-medium">Mode</th>
                    <th className="pb-2.5 font-medium">Score</th>
                    <th className="pb-2.5 font-medium">Time Used</th>
                    <th className="pb-2.5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {attempts.slice(0, 10).map((att) => (
                    <tr key={att.id} className="text-slate-200">
                      <td className="py-3 font-medium text-white">{att.title}</td>
                      <td className="py-3 text-xs capitalize text-slate-400">{att.mode}</td>
                      <td className="py-3 font-mono font-semibold text-emerald-300 tabular-nums">
                        {att.utmeScore400 !== null
                          ? `${att.utmeScore400}/400 (${att.totalCorrect}/${att.totalQuestions})`
                          : `${att.percentage}% (${att.totalCorrect}/${att.totalQuestions})`}
                      </td>
                      <td className="py-3 font-mono text-xs text-slate-300 tabular-nums">
                        {formatDuration(att.durationUsedSeconds)}
                      </td>
                      <td className="py-3 text-right text-xs text-slate-400 tabular-nums">
                        {new Date(att.completedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
