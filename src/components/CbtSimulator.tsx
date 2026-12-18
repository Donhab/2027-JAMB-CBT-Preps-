import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid2x2,
  Send,
  X,
  XCircle,
} from "lucide-react";
import type { ActiveExamSession, OptionKey, SubjectName } from "../types/exam";
import { formatDuration } from "../utils/examEngine";
import { CalculatorModal } from "./CalculatorModal";
import { MathText } from "./MathText";

interface CbtSimulatorProps {
  session: ActiveExamSession;
  onUpdateSession: (updater: (prev: ActiveExamSession) => ActiveExamSession) => void;
  onSubmitExam: (finalSession: ActiveExamSession) => void;
  onExitExam: () => void;
}

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export const CbtSimulator: React.FC<CbtSimulatorProps> = ({
  session,
  onUpdateSession,
  onSubmitExam,
  onExitExam,
}) => {
  const [showPaletteSheet, setShowPaletteSheet] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const currentQuestion = session.questions[session.currentIndex];
  const totalQuestions = session.questions.length;

  // Timer countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      onUpdateSession((prev) => {
        if (prev.remainingSeconds <= 1) {
          return { ...prev, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [onUpdateSession]);

  // Auto-submit when timer hits zero
  useEffect(() => {
    if (session.remainingSeconds === 0) {
      onSubmitExam(session);
    }
  }, [session.remainingSeconds, session, onSubmitExam]);

  const selectOption = useCallback(
    (opt: OptionKey) => {
      if (!currentQuestion) return;
      onUpdateSession((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [currentQuestion.id]: opt,
        },
      }));
    },
    [currentQuestion, onUpdateSession]
  );

  const toggleFlag = useCallback(() => {
    if (!currentQuestion) return;
    onUpdateSession((prev) => ({
      ...prev,
      flagged: {
        ...prev.flagged,
        [currentQuestion.id]: !prev.flagged[currentQuestion.id],
      },
    }));
  }, [currentQuestion, onUpdateSession]);

  const goToIndex = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= totalQuestions) return;
      const targetQuestion = session.questions[idx];
      onUpdateSession((prev) => ({
        ...prev,
        currentIndex: idx,
        activeSubject: targetQuestion ? targetQuestion.subject : prev.activeSubject,
      }));
    },
    [totalQuestions, session.questions, onUpdateSession]
  );

  const switchSubject = useCallback(
    (subject: SubjectName) => {
      const firstIdx = session.questions.findIndex((q) => q.subject === subject);
      if (firstIdx !== -1) {
        onUpdateSession((prev) => ({
          ...prev,
          activeSubject: subject,
          currentIndex: firstIdx,
        }));
      }
    },
    [session.questions, onUpdateSession]
  );

  // Keyboard shortcuts: A-D, ArrowLeft, ArrowRight, F
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showCalculator || showSubmitModal || showExitConfirm) {
        if (e.key === "Escape") {
          setShowCalculator(false);
          setShowSubmitModal(false);
          setShowExitConfirm(false);
        }
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const key = e.key.toUpperCase();
      if (key === "A" || key === "B" || key === "C" || key === "D") {
        e.preventDefault();
        selectOption(key as OptionKey);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToIndex(session.currentIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToIndex(session.currentIndex + 1);
      } else if (key === "F") {
        e.preventDefault();
        toggleFlag();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    showCalculator,
    showSubmitModal,
    showExitConfirm,
    selectOption,
    goToIndex,
    toggleFlag,
    session.currentIndex,
  ]);

  const subjectQuestionIndices = useMemo(() => {
    const map = new Map<SubjectName, Array<{ globalIndex: number; localNumber: number; id: string }>>();
    for (const subj of session.subjects) {
      map.set(subj, []);
    }
    session.questions.forEach((q, idx) => {
      const list = map.get(q.subject) ?? [];
      list.push({ globalIndex: idx, localNumber: list.length + 1, id: q.id });
      map.set(q.subject, list);
    });
    return map;
  }, [session.questions, session.subjects]);

  const activeSubjectItems = subjectQuestionIndices.get(currentQuestion?.subject ?? session.activeSubject) ?? [];
  const totalAnswered = Object.keys(session.answers).length;
  const totalFlagged = Object.values(session.flagged).filter(Boolean).length;

  const isLowTime = session.remainingSeconds <= 300;
  const isWarningTime = session.remainingSeconds <= 600 && !isLowTime;

  if (!currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-emerald-900/50 bg-[#101C18] p-6 text-center">
          <p className="text-base text-slate-200">No questions available in this exam session.</p>
          <button
            type="button"
            onClick={onExitExam}
            className="mt-4 min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Return to Launcher
          </button>
        </div>
      </div>
    );
  }

  const chosenOption = session.answers[currentQuestion.id];
  const isFlagged = Boolean(session.flagged[currentQuestion.id]);
  const showFeedbackNow = session.instantExplanation && Boolean(chosenOption);
  const localPosition =
    activeSubjectItems.find((item) => item.globalIndex === session.currentIndex)?.localNumber ??
    session.currentIndex + 1;

  const renderPaletteGrid = (onSelectComplete?: () => void) => (
    <div>
      <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
        <span className="font-medium text-slate-200">{currentQuestion.subject}</span>
        <span className="font-mono tabular-nums">
          {activeSubjectItems.filter((it) => Boolean(session.answers[it.id])).length}/{activeSubjectItems.length} answered
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">
        {activeSubjectItems.map((item) => {
          const isCurrent = item.globalIndex === session.currentIndex;
          const isAns = Boolean(session.answers[item.id]);
          const isFlg = Boolean(session.flagged[item.id]);

          let tileClasses =
            "bg-[#162420] border-slate-700/80 text-slate-300 hover:border-emerald-600/60 hover:text-white";
          if (isAns && isFlg) {
            tileClasses = "bg-amber-500/20 border-amber-400 text-amber-200";
          } else if (isFlg) {
            tileClasses = "bg-amber-500/15 border-amber-500/70 text-amber-300";
          } else if (isAns) {
            tileClasses = "bg-emerald-600 border-emerald-500 text-white";
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                goToIndex(item.globalIndex);
                onSelectComplete?.();
              }}
              aria-label={`Question ${item.localNumber}${isAns ? ", answered" : ""}${isFlg ? ", flagged" : ""}`}
              className={`relative flex min-h-[44px] items-center justify-center rounded-lg border font-mono text-sm font-medium tabular-nums transition-all ${tileClasses} ${
                isCurrent ? "ring-2 ring-white ring-offset-2 ring-offset-[#101C18]" : ""
              }`}
            >
              {item.localNumber}
              {isFlg && (
                <Flag className="absolute right-1 top-1 h-2.5 w-2.5 fill-amber-400 text-amber-400" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-800 pt-3 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-600 text-[10px] text-white">
            <Check className="h-3 w-3" />
          </span>
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-amber-500/80 bg-amber-500/20 text-amber-300">
            <Flag className="h-2.5 w-2.5" />
          </span>
          <span>Flagged</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block h-4 w-4 rounded border border-slate-700 bg-[#162420]" />
          <span>Unanswered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block h-4 w-4 rounded border border-slate-500 ring-2 ring-white" />
          <span>Current</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1210] text-slate-100">
      {/* Compact Sticky Top Bar (<= 56px for mobile sticky budget) */}
      <header className="sticky top-0 z-30 border-b border-emerald-950/80 bg-[#0E1815]/95 backdrop-blur-md">
        <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              className="flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Exit</span>
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{session.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-sm font-semibold tabular-nums ${
                isLowTime
                  ? "border-red-500/60 bg-red-950/60 text-red-300"
                  : isWarningTime
                    ? "border-amber-500/60 bg-amber-950/50 text-amber-300"
                    : "border-emerald-800/60 bg-[#13221D] text-emerald-300"
              }`}
              aria-live="polite"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{formatDuration(session.remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowCalculator(true)}
              aria-label="Open Calculator"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-700/80 bg-[#14221D] text-slate-200 transition-colors hover:border-emerald-600/60 hover:text-white sm:px-3"
            >
              <Calculator className="h-4 w-4" />
              <span className="ml-1.5 hidden text-xs font-medium sm:inline">Calc</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Submit</span>
            </button>
          </div>
        </div>

        {/* Subject Switcher Bar for 4-subject UTME Mock */}
        {session.subjects.length > 1 && (
          <div className="border-t border-emerald-950/60 bg-[#0C1512]">
            <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-3 py-1.5 sm:px-6 exam-scroll">
              {session.subjects.map((subj) => {
                const items = subjectQuestionIndices.get(subj) ?? [];
                const answeredInSubj = items.filter((it) => Boolean(session.answers[it.id])).length;
                const isActive = currentQuestion.subject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => switchSubject(subj)}
                    className={`flex min-h-[36px] items-center gap-2 rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? "bg-emerald-600 text-white"
                        : "bg-[#13201B] text-slate-300 hover:bg-[#1A2B24] hover:text-white"
                    }`}
                  >
                    <span>{subj === "Christian Religious Studies (CRS)" ? "CRS" : subj}</span>
                    <span className="font-mono text-[11px] opacity-85 tabular-nums">
                      {answeredInSubj}/{items.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main 2-Column CBT Workspace */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 pb-24 pt-5 sm:px-6 lg:flex-row lg:pb-10">
        {/* Left/Primary Question Stage */}
        <section className="flex-1 min-w-0">
          <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5 sm:p-7">
            {/* Clean Unboxed Metadata Line (Zero-Pill Discipline) */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                  Question {localPosition} of {activeSubjectItems.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-200">{currentQuestion.topic}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{currentQuestion.difficulty}</span>
              </div>

              <button
                type="button"
                onClick={toggleFlag}
                className={`hidden sm:inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isFlagged
                    ? "border-amber-500/70 bg-amber-500/15 text-amber-300"
                    : "border-slate-700 bg-[#162420] text-slate-300 hover:border-slate-600 hover:text-white"
                }`}
              >
                <Flag className={`h-3.5 w-3.5 ${isFlagged ? "fill-amber-400 text-amber-400" : ""}`} />
                <span>{isFlagged ? "Flagged for Review" : "Flag (F)"}</span>
              </button>
            </div>

            {/* Optional Reading / Unseen Passage */}
            {currentQuestion.passage && (
              <div className="mb-5 max-h-56 overflow-y-auto rounded-xl border border-emerald-900/50 bg-[#0C1512] p-4 exam-scroll">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Reading Passage</span>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
                  {currentQuestion.passage}
                </p>
              </div>
            )}

            {/* Question Prompt */}
            <h2 className="mb-6 text-base font-medium leading-relaxed text-white sm:text-lg">
              <MathText text={currentQuestion.prompt} />
            </h2>

            {/* 4 Large Tap-Target Options */}
            <div className="space-y-3" role="radiogroup" aria-label="Answer options">
              {OPTION_KEYS.map((key) => {
                const isSelected = chosenOption === key;
                const isCorrectOpt = currentQuestion.answer === key;

                let optionStyle =
                  "border-slate-800 bg-[#162420] text-slate-100 hover:border-emerald-700/70 hover:bg-[#1B2D28]";
                let badgeStyle = "border-slate-700 bg-[#0E1815] text-slate-300";

                if (showFeedbackNow) {
                  if (isCorrectOpt) {
                    optionStyle = "border-emerald-500 bg-emerald-950/60 text-white";
                    badgeStyle = "border-emerald-400 bg-emerald-600 text-white";
                  } else if (isSelected && !isCorrectOpt) {
                    optionStyle = "border-red-500 bg-red-950/50 text-red-100";
                    badgeStyle = "border-red-400 bg-red-600 text-white";
                  }
                } else if (isSelected) {
                  optionStyle = "border-emerald-500 bg-emerald-950/55 text-white";
                  badgeStyle = "border-emerald-400 bg-emerald-600 text-white";
                }

                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => selectOption(key)}
                    className={`flex min-h-[54px] w-full items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-all active:scale-[0.995] ${optionStyle}`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold ${badgeStyle}`}
                    >
                      {key}
                    </span>
                    <span className="flex-1 text-sm leading-relaxed sm:text-base">
                      <MathText text={currentQuestion.options[key]} />
                    </span>
                    {isSelected && !showFeedbackNow && (
                      <span className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-300 shrink-0">
                        <Check className="h-4 w-4" />
                        <span className="hidden sm:inline">Selected</span>
                      </span>
                    )}
                    {showFeedbackNow && isCorrectOpt && (
                      <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Correct</span>
                      </span>
                    )}
                    {showFeedbackNow && isSelected && !isCorrectOpt && (
                      <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-300 shrink-0">
                        <XCircle className="h-4 w-4" />
                        <span>Your pick</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Explanation Panel (Topic Drill / Weak-Spot Retry) */}
            {showFeedbackNow && (
              <div className="mt-5 rounded-xl border border-emerald-800/60 bg-[#0D1814] p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold">
                  {chosenOption === currentQuestion.answer ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span className="text-emerald-300">Correct Answer ({currentQuestion.answer})</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-red-400" />
                      <span className="text-red-300">
                        Incorrect — Correct Answer is {currentQuestion.answer}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  <MathText text={currentQuestion.explanation} />
                </p>
              </div>
            )}

            {/* Desktop Question Navigation Footer */}
            <div className="mt-6 hidden items-center justify-between border-t border-slate-800/80 pt-5 lg:flex">
              <button
                type="button"
                disabled={session.currentIndex === 0}
                onClick={() => goToIndex(session.currentIndex - 1)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-[#162420] px-4 text-sm font-medium text-slate-200 transition-colors hover:bg-[#1E312B] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <div className="text-xs text-slate-400">
                Shortcuts: <span className="font-mono text-slate-300">A–D</span> select ·{" "}
                <span className="font-mono text-slate-300">← / →</span> navigate ·{" "}
                <span className="font-mono text-slate-300">F</span> flag
              </div>

              {session.currentIndex < totalQuestions - 1 ? (
                <button
                  type="button"
                  onClick={() => goToIndex(session.currentIndex + 1)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                >
                  <span>Next Question</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                >
                  <Send className="h-4 w-4" />
                  <span>Review & Submit</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Desktop Right Sidebar: Question Palette */}
        <aside className="hidden w-[330px] shrink-0 lg:block">
          <div className="sticky top-28 rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-semibold text-white">Question Palette</h3>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {totalAnswered}/{totalQuestions} total
              </span>
            </div>
            {renderPaletteGrid()}
          </div>
        </aside>
      </main>

      {/* Mobile Sticky Thumb-Zone Navigation Bar (<= 56px height) */}
      <nav
        aria-label="Exam navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-emerald-950/80 bg-[#0E1815]/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid h-14 max-w-xl grid-cols-4 items-center gap-1.5 px-2">
          <button
            type="button"
            disabled={session.currentIndex === 0}
            onClick={() => goToIndex(session.currentIndex - 1)}
            className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#162420] text-xs font-medium text-slate-200 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={toggleFlag}
            className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-xs font-medium ${
              isFlagged
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/60"
                : "bg-[#162420] text-slate-200"
            }`}
          >
            <Flag className={`h-3.5 w-3.5 ${isFlagged ? "fill-amber-400 text-amber-400" : ""}`} />
            <span>{isFlagged ? "Flagged" : "Flag"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPaletteSheet(true)}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#162420] text-xs font-medium text-slate-200"
          >
            <Grid2x2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-mono tabular-nums">
              {totalAnswered}/{totalQuestions}
            </span>
          </button>

          {session.currentIndex < totalQuestions - 1 ? (
            <button
              type="button"
              onClick={() => goToIndex(session.currentIndex + 1)}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-emerald-600 text-xs font-semibold text-white"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-emerald-600 text-xs font-semibold text-white"
            >
              <span>Finish</span>
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Bottom Sheet Palette */}
      {showPaletteSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setShowPaletteSheet(false)}
        >
          <div
            className="max-h-[80vh] w-full overflow-y-auto rounded-t-3xl border-t border-emerald-900/60 bg-[#101C18] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-700" />
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Question Palette</h3>
              <button
                type="button"
                onClick={() => setShowPaletteSheet(false)}
                aria-label="Close palette"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderPaletteGrid(() => setShowPaletteSheet(false))}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-emerald-900/60 bg-[#101C18] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Submit Examination?</h3>
            <p className="mt-1 text-sm text-slate-300">
              Review your completion status before grading. Unanswered questions score 0.
            </p>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-[#0B1210] p-3.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Answered</span>
                <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                  {totalAnswered} / {totalQuestions}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Unanswered</span>
                <span className="font-mono font-semibold text-slate-200 tabular-nums">
                  {totalQuestions - totalAnswered}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Flagged for review</span>
                <span className="font-mono font-semibold text-amber-300 tabular-nums">
                  {totalFlagged}
                </span>
              </div>
            </div>

            {totalQuestions - totalAnswered > 0 && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-800/50 bg-amber-950/30 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  You still have {totalQuestions - totalAnswered} unanswered question(s). You can go back to complete them.
                </span>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="min-h-[44px] rounded-xl border border-slate-700 bg-[#162420] px-4 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Continue Exam
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSubmitModal(false);
                  onSubmitExam(session);
                }}
                className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-[#101C18] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Pause & Exit Session?</h3>
            <p className="mt-1.5 text-sm text-slate-300">
              Your progress is auto-saved locally, or you can discard this session and return to the mode launcher.
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[44px] rounded-xl border border-slate-700 px-4 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  onExitExam();
                }}
                className="min-h-[44px] rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-500"
              >
                Exit Exam
              </button>
            </div>
          </div>
        </div>
      )}

      <CalculatorModal open={showCalculator} onClose={() => setShowCalculator(false)} />
    </div>
  );
};
