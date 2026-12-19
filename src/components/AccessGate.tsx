import React, { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, Clock, ExternalLink, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { isFirebaseConfigured, verifyAndBindAccessCode } from "../config/firebaseAccess";
import { formatTrialCountdown } from "../utils/examEngine";

interface AccessGateProps {
  buyUrl: string;
  initialNotice?: string | null;
  freeTrialUsed?: boolean;
  freeTrialRemainingMs?: number | null;
  onUnlockFull: () => void;
  onStartTrial: () => void;
  onOpenCodeAdmin?: () => void;
}

export const AccessGate: React.FC<AccessGateProps> = ({
  buyUrl,
  initialNotice = null,
  freeTrialUsed = false,
  freeTrialRemainingMs = null,
  onUnlockFull,
  onStartTrial,
  onOpenCodeAdmin,
}) => {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialNotice);
  const [devPreviewAvailable, setDevPreviewAvailable] = useState(
    () => import.meta.env.DEV && !isFirebaseConfigured()
  );

  useEffect(() => {
    if (initialNotice) {
      setError(initialNotice);
    }
  }, [initialNotice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError("Please enter your access code to unlock the full simulator.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await verifyAndBindAccessCode(cleaned);

      if (!result.ok) {
        if (import.meta.env.DEV && result.notConfigured) {
          setDevPreviewAvailable(true);
          setError(
            "Firebase config placeholders are still active in src/config/firebaseAccess.ts. Paste your FIREBASE_CONFIG keys to test live device locking, or use the dev preview unlock below."
          );
          return;
        }
        setError(result.error || "Invalid or inactive access code.");
        return;
      }

      onUnlockFull();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#0B1210] px-4 py-10 text-slate-100 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-xs font-medium text-emerald-400">
            10 JAMB Subjects · Single-Device Protected · Offline-Ready Bank
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white text-balance sm:text-3xl">
            JAMB UTME CBT Simulator
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Enter your activation code to unlock full lifetime access across all 10 subjects, 120-minute 400-scale mocks, and topic drills—or start a 24-hour free trial.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-950/90 bg-[#111C18] p-6 shadow-2xl sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="access-code-input"
                className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-200"
              >
                <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
                <span>Access Code</span>
              </label>
              <input
                id="access-code-input"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter your access code (e.g. JAMB2027-VIP1)"
                className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-4 font-mono text-sm uppercase text-white placeholder:normal-case placeholder:font-sans placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-800/70 bg-red-950/40 px-3.5 py-3 text-xs leading-relaxed text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{loading ? "Verifying Device & Code..." : "Unlock Full App"}</span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {/* Local AI Studio / Vite dev-only fallback (compiled out in production builds) */}
          {import.meta.env.DEV && devPreviewAvailable && (
            <div className="mt-4 rounded-xl border border-amber-700/60 bg-amber-950/30 p-3.5">
              <p className="text-xs font-medium text-amber-200">
                Local Dev Preview Helper (disabled in production)
              </p>
              <button
                type="button"
                onClick={onUnlockFull}
                className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-amber-500/60 bg-amber-500/15 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Preview Dev Mode: Unlock Full App</span>
              </button>
            </div>
          )}

          {/* Clear Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-xs font-medium text-slate-400">or try before buying</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          {freeTrialRemainingMs !== null && freeTrialRemainingMs > 0 ? (
            <button
              type="button"
              onClick={onStartTrial}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-700/70 bg-[#14251F] px-5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/50 hover:text-white"
            >
              <Clock className="h-4 w-4 text-emerald-400" />
              <span>
                Resume 24-Hour Trial ({formatTrialCountdown(freeTrialRemainingMs)} left)
              </span>
            </button>
          ) : freeTrialUsed ? (
            <div className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#0D1613] px-4 text-center text-xs font-medium text-slate-400">
              <Lock className="h-4 w-4 shrink-0 text-amber-400" />
              <span>24-hour free trial ended — enter activation code above</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartTrial}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-700/70 bg-[#14251F] px-5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/50 hover:text-white"
            >
              <Clock className="h-4 w-4 text-emerald-400" />
              <span>Start 24-Hour Free Trial</span>
            </button>
          )}
          <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-500">
            Locks automatically after 24 hours and asks for an activation code.
          </p>

          <div className="mt-5 border-t border-slate-800/80 pt-4 text-center">
            <a
              href={buyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-medium text-emerald-300 transition-colors hover:text-emerald-200 hover:underline"
            >
              <span>Don&apos;t have a code yet? Get instant access</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {onOpenCodeAdmin && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={onOpenCodeAdmin}
              className="text-[11px] font-medium text-slate-600 transition-colors hover:text-emerald-400"
            >
              (c) 2027
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
