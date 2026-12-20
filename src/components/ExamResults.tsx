import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Lock,
  MessageCircle,
  MinusCircle,
  RotateCcw,
  Send,
  Share2,
  XCircle,
} from "lucide-react";
import type { ExamAttemptRecord, OptionKey, Question } from "../types/exam";
import { formatDuration } from "../utils/examEngine";
import { MathText } from "./MathText";

interface ExamResultsProps {
  attempt: ExamAttemptRecord;
  questions: Question[];
  isDemoMode?: boolean;
  buyUrl?: string;
  onUnlockFull?: () => void;
  onBackHome: () => void;
  onRetryWeakSpots: () => void;
}

type ReviewFilter = "all" | "incorrect" | "correct";

export const ExamResults: React.FC<ExamResultsProps> = ({
  attempt,
  questions,
  isDemoMode = false,
  buyUrl = "",
  onUnlockFull,
  onBackHome,
  onRetryWeakSpots,
}) => {
  const [filter, setFilter] = useState<ReviewFilter>("all");

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const chosen = attempt.answers[q.id];
      const isRight = chosen === q.answer;
      if (filter === "incorrect") return !isRight;
      if (filter === "correct") return isRight;
      return true;
    });
  }, [questions, attempt.answers, filter]);

  const missedCount = attempt.missedQuestionIds.length;
  const isDemoAttempt = isDemoMode || attempt.mode === "demo";

  const shareLinks = useMemo(() => {
    const appUrl =
      typeof window !== "undefined" && window.location.origin.startsWith("http")
        ? window.location.origin
        : "https://2027-jamb-cbt-preps-j7r2.vercel.app";

    const headline =
      attempt.utmeScore400 !== null
        ? `I just scored ${attempt.utmeScore400}/400 (${attempt.totalCorrect}/${attempt.totalQuestions}) on the 2027 JAMB UTME CBT Simulator!`
        : `I just scored ${attempt.totalCorrect}/${attempt.totalQuestions} (${attempt.percentage}%) on the 2027 JAMB UTME CBT Simulator (${attempt.title})!`;

    const breakdownLines =
      attempt.subjectBreakdowns.length > 1
        ? attempt.subjectBreakdowns.map(
            (row) => `• ${row.subject}: ${row.scaled100}/100 (${row.correct}/${row.total})`
          )
        : [];

    const message = [
      headline,
      ...breakdownLines,
      `Time used: ${formatDuration(attempt.durationUsedSeconds)}`,
      "",
      "Try the 24-hour free trial and see if you can beat my score:",
      appUrl,
    ].join("\n");

    const shortText = `${headline} Try the 24-hour free trial and see if you can beat my score:`;

    return {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(message)}`,
      telegram: `https://t.me/share/url?url=${encodeURIComponent(appUrl)}&text=${encodeURIComponent(shortText)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(appUrl)}&quote=${encodeURIComponent(shortText)}`,
      x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortText)}&url=${encodeURIComponent(appUrl)}`,
    };
  }, [attempt]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700/80 bg-[#111C18] px-4 text-sm font-medium text-slate-200 transition-colors hover:bg-[#192A24]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isDemoAttempt ? "Back to Demo Home" : "Back to Simulator Home"}</span>
        </button>

        {isDemoAttempt && onUnlockFull ? (
          <button
            type="button"
            onClick={onUnlockFull}
            className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            <Lock className="h-4 w-4" />
            <span>Unlock Full 10 Subjects</span>
          </button>
        ) : (
          missedCount > 0 && (
            <button
              type="button"
              onClick={onRetryWeakSpots}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              <RotateCcw className="h-4 w-4" />
              <span>
                Retry {missedCount} Missed Question{missedCount > 1 ? "s" : ""}
              </span>
            </button>
          )
        )}
      </div>

      {/* Demo Upgrade Call-to-Action Banner */}
      {isDemoAttempt && onUnlockFull && (
        <section className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-700/70 bg-[#11221C] p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-xs font-semibold text-emerald-300">Free 10-Question Demo Complete</p>
            <h2 className="mt-1 text-base font-bold text-white sm:text-lg">
              Ready for all 10 JAMB subjects, 120-minute 400-scale mocks &amp; Weak-Spot Retry?
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Enter your access code to unlock full practice across Mathematics, Biology, Chemistry, Physics, Economics, Government, Literature, Commerce, and CRS.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {buyUrl && (
              <a
                href={buyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-600/70 bg-[#0D1915] px-4 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-950"
              >
                <span>Get Access Code</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onUnlockFull}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Unlock Full Version</span>
            </button>
          </div>
        </section>
      )}

      {/* Score Summary Card */}
      <section className="mb-6 rounded-2xl border border-emerald-950/80 bg-[#111C18] p-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium text-emerald-400">
              {attempt.mode === "mock"
                ? "Full UTME Mock Scorecard"
                : attempt.mode === "demo"
                  ? "Free 10-Question Demo Scorecard"
                  : attempt.mode === "drill"
                    ? "Topic Drill Summary"
                    : "Weak-Spot Retry Summary"}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white text-balance sm:text-3xl">
              {attempt.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>Completed {new Date(attempt.completedAt).toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Time Used: {formatDuration(attempt.durationUsedSeconds)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 border-t border-slate-800 pt-4 md:border-t-0 md:pt-0">
            {attempt.utmeScore400 !== null ? (
              <div>
                <p className="text-xs text-slate-400">UTME Aggregate</p>
                <p className="font-mono text-4xl font-bold text-emerald-400 tabular-nums">
                  {attempt.utmeScore400}
                  <span className="text-lg font-medium text-slate-400">/400</span>
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs text-slate-400">Accuracy Score</p>
                <p className="font-mono text-4xl font-bold text-emerald-400 tabular-nums">
                  {attempt.percentage}%
                </p>
              </div>
            )}

            <div className="border-l border-slate-800 pl-6">
              <p className="text-xs text-slate-400">Raw Correct</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">
                {attempt.totalCorrect}/{attempt.totalQuestions}
              </p>
            </div>
          </div>
        </div>

        {/* Per-Subject Breakdown Table */}
        <div className="mt-6 overflow-x-auto border-t border-slate-800/80 pt-5">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="pb-2.5 font-medium">Subject</th>
                <th className="pb-2.5 font-medium">Attempted</th>
                <th className="pb-2.5 font-medium">Correct</th>
                <th className="pb-2.5 font-medium text-right">UTME Scaled (/100)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {attempt.subjectBreakdowns.map((row) => (
                <tr key={row.subject} className="text-slate-200">
                  <td className="py-3 font-medium text-white">{row.subject}</td>
                  <td className="py-3 font-mono tabular-nums">
                    {row.attempted}/{row.total}
                  </td>
                  <td className="py-3 font-mono tabular-nums">
                    {row.correct}/{row.total}
                  </td>
                  <td className="py-3 text-right font-mono font-semibold text-emerald-300 tabular-nums">
                    {row.scaled100}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Share Score CTA (WhatsApp, Telegram, Facebook, X) */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-800/80 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-xs text-slate-400">
            Challenge friends or share your score on WhatsApp, Telegram, Facebook, or X.
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={shareLinks.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-[#062111] transition-colors hover:bg-[#22c35e] sm:flex-initial whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Share my scores on WhatsApp</span>
            </a>
            <a
              href={shareLinks.telegram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share score on Telegram"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1613] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-500/70 hover:text-sky-300"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Telegram</span>
            </a>
            <a
              href={shareLinks.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share score on Facebook"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1613] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-blue-500/70 hover:text-blue-300"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Facebook</span>
            </a>
            <a
              href={shareLinks.x}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share score on X"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1613] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-500/70 hover:text-white"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>X</span>
            </a>
          </div>
        </div>
      </section>

      {/* Answer & Explanation Review */}
      <section className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Detailed Answer Review</h2>

          <div className="flex items-center gap-1 rounded-xl bg-[#0B1210] p-1">
            {(
              [
                ["all", `All (${questions.length})`],
                ["incorrect", `Incorrect (${missedCount})`],
                ["correct", `Correct (${attempt.totalCorrect})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === key
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No questions match this filter.
          </p>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((q, idx) => {
              const chosen = attempt.answers[q.id] as OptionKey | undefined;
              const isCorrect = chosen === q.answer;
              const isUnanswered = !chosen;

              return (
                <article
                  key={q.id}
                  className="rounded-xl border border-slate-800/90 bg-[#0D1613] p-4 sm:p-5"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-slate-400">
                      <span className="font-mono font-semibold text-slate-300 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.topic}</span>
                    </div>

                    <div className="flex items-center gap-1.5 font-medium">
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          <span className="text-emerald-300">Correct ({q.answer})</span>
                        </>
                      ) : isUnanswered ? (
                        <>
                          <MinusCircle className="h-4 w-4 text-amber-400" />
                          <span className="text-amber-300">Skipped · Answer: {q.answer}</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-red-400" />
                          <span className="text-red-300">
                            Picked {chosen} · Answer: {q.answer}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {q.passage && (
                    <div className="mb-3 rounded-lg border border-slate-800 bg-[#09100E] p-3 text-xs leading-relaxed text-slate-300">
                      {q.passage}
                    </div>
                  )}

                  <p className="mb-3 text-sm font-medium leading-relaxed text-white sm:text-base">
                    <MathText text={q.prompt} />
                  </p>

                  <div className="mb-3 grid gap-2 sm:grid-cols-2">
                    {(["A", "B", "C", "D"] as OptionKey[]).map((key) => {
                      const isAns = q.answer === key;
                      const isUser = chosen === key;
                      let cls = "border-slate-800 bg-[#121E1A] text-slate-300";
                      if (isAns) {
                        cls = "border-emerald-600/80 bg-emerald-950/50 text-emerald-100";
                      } else if (isUser && !isAns) {
                        cls = "border-red-600/80 bg-red-950/40 text-red-200";
                      }
                      return (
                        <div
                          key={key}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm ${cls}`}
                        >
                          <span className="font-mono font-semibold">{key}.</span>
                          <span>
                            <MathText text={q.options[key]} />
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                    <span className="font-semibold text-emerald-300">Explanation: </span>
                    <MathText text={q.explanation} />
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
