import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  KeyRound,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import {
  ADMIN_PIN,
  createBatchAccessCodes,
  createSingleAccessCode,
  createTrialAccessCode,
  formatFirestoreAdminError,
  listRecentAccessCodes,
  resetAccessCodeDevice,
  type AccessCodeRecord,
} from "../config/firebaseAccess";

interface AdminCodeGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  onResetLocalTrial?: () => void;
}

function getAppBaseUrl(): string {
  if (typeof window === "undefined") return "";
  return window.location.origin;
}

function formatWhatsAppMessage(
  code: string,
  buyerName: string,
  trialHours?: number | null
): string {
  const greeting = buyerName.trim() ? `Hi ${buyerName.trim()},` : "Hi,";
  const appUrl = getAppBaseUrl();
  if (trialHours && trialHours > 0) {
    return [
      `${greeting} your ${trialHours}-hour full-access trial for PremierUTME JAMB CBT is ready!`,
      "",
      `Trial Code: ${code}`,
      `App Link: ${appUrl}`,
      "",
      `Open the link, enter your Trial Code, and tap Unlock Full App. Your ${trialHours}-hour timer starts the moment you unlock (locks to your first device).`,
    ].join("\n");
  }
  return [
    `${greeting} your PremierUTME JAMB CBT Full Access is ready!`,
    "",
    `Access Code: ${code}`,
    `App Link: ${appUrl}`,
    "",
    "Open the link, enter your Access Code, and tap Unlock Full App. (Note: this code locks to your first device.)",
  ].join("\n");
}

function getStatusBadge(row: AccessCodeRecord): { label: string; className: string } {
  const now = Date.now();
  if (!row.active) {
    return { label: "Disabled", className: "font-medium text-red-300" };
  }
  if (row.expiresAtMs && now > row.expiresAtMs) {
    return { label: "Expired", className: "font-semibold text-red-400" };
  }
  if (row.boundDeviceId) {
    if (row.expiresAtMs) {
      const hoursLeft = Math.max(1, Math.ceil((row.expiresAtMs - now) / 3_600_000));
      return { label: `Trial (${hoursLeft}h left)`, className: "font-semibold text-sky-300" };
    }
    return { label: "Active", className: "font-semibold text-emerald-400" };
  }
  if (row.trialHours && row.trialHours > 0) {
    return { label: `${row.trialHours}h Trial`, className: "font-medium text-sky-300" };
  }
  return { label: "Unused", className: "font-medium text-amber-300" };
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const AdminCodeGeneratorModal: React.FC<AdminCodeGeneratorModalProps> = ({
  open,
  onClose,
  onResetLocalTrial,
}) => {
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  const [buyerName, setBuyerName] = useState("");
  const [codes, setCodes] = useState<AccessCodeRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [generatingSingle, setGeneratingSingle] = useState(false);
  const [generatingTrial, setGeneratingTrial] = useState(false);
  const [generatingBatch, setGeneratingBatch] = useState(false);
  const [resettingCode, setResettingCode] = useState<string | null>(null);

  const [lastSingle, setLastSingle] = useState<AccessCodeRecord | null>(null);
  const [lastBatch, setLastBatch] = useState<AccessCodeRecord[] | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const flashCopied = (id: string) => {
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 2000);
  };

  const refreshCodes = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const list = await listRecentAccessCodes(60);
      setCodes(list);
    } catch (err) {
      setError(formatFirestoreAdminError(err));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (open && unlocked) {
      void refreshCodes();
    }
  }, [open, unlocked, refreshCodes]);

  if (!open) return null;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() !== ADMIN_PIN) {
      setPinError("Incorrect Admin PIN.");
      return;
    }
    setPinError(null);
    setPinInput("");
    setUnlocked(true);
  };

  const handleGenerateSingle = async () => {
    setGeneratingSingle(true);
    setError(null);
    setLastBatch(null);
    try {
      const created = await createSingleAccessCode(buyerName);
      setLastSingle(created);
      setBuyerName("");
      setCodes((prev) => [created, ...prev.filter((r) => r.code !== created.code)]);
    } catch (err) {
      setError(formatFirestoreAdminError(err));
    } finally {
      setGeneratingSingle(false);
    }
  };

  const handleGenerateTrial = async () => {
    setGeneratingTrial(true);
    setError(null);
    setLastBatch(null);
    try {
      const created = await createTrialAccessCode(buyerName, 24);
      setLastSingle(created);
      setBuyerName("");
      setCodes((prev) => [created, ...prev.filter((r) => r.code !== created.code)]);
    } catch (err) {
      setError(formatFirestoreAdminError(err));
    } finally {
      setGeneratingTrial(false);
    }
  };

  const handleGenerateBatch = async () => {
    setGeneratingBatch(true);
    setError(null);
    setLastSingle(null);
    try {
      const created = await createBatchAccessCodes(10, buyerName);
      setLastBatch(created);
      setBuyerName("");
      setCodes((prev) => {
        const createdSet = new Set(created.map((c) => c.code));
        return [...created, ...prev.filter((r) => !createdSet.has(r.code))];
      });
    } catch (err) {
      setError(formatFirestoreAdminError(err));
    } finally {
      setGeneratingBatch(false);
    }
  };

  const handleResetDevice = async (code: string) => {
    setResettingCode(code);
    setError(null);
    try {
      await resetAccessCodeDevice(code);
      setCodes((prev) =>
        prev.map((row) => (row.code === code ? { ...row, boundDeviceId: null } : row))
      );
    } catch (err) {
      setError(formatFirestoreAdminError(err));
    } finally {
      setResettingCode(null);
    }
  };

  const handleClose = () => {
    setPinError(null);
    setError(null);
    onClose();
  };

  const handleLockAndClose = () => {
    setUnlocked(false);
    setPinInput("");
    setLastSingle(null);
    setLastBatch(null);
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Access Code Generator"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-emerald-950/90 bg-[#0B1210] shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-950/80 bg-[#111C18] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Admin Code Generator
              </h2>
              <p className="text-xs text-slate-400">
                Create buyer access codes &amp; reset locked devices
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unlocked && (
              <button
                type="button"
                onClick={handleLockAndClose}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B1210] px-3 text-xs font-medium text-slate-300 hover:text-white"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Admin Code Generator"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* PIN Gate */}
        {!unlocked ? (
          <form onSubmit={handlePinSubmit} className="p-6">
            <div className="mx-auto max-w-xs space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-800/70 bg-[#111C18] text-emerald-400">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Enter Admin PIN</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Unlock the Firestore code generator for buyer passes.
                </p>
              </div>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError(null);
                }}
                placeholder="Admin PIN"
                className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-[#111C18] px-4 text-center font-mono text-base tracking-[0.25em] text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              {pinError && (
                <p role="alert" className="text-xs font-medium text-red-300">
                  {pinError}
                </p>
              )}
              <button
                type="submit"
                className="min-h-[48px] w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
              >
                Unlock Generator
              </button>
            </div>
          </form>
        ) : (
          /* Unlocked Generator Body */
          <div className="flex-1 space-y-5 overflow-y-auto p-5 exam-scroll">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-800/70 bg-red-950/40 px-3.5 py-3 text-xs leading-relaxed text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Generator Controls */}
            <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-4 sm:p-5">
              <label
                htmlFor="buyer-name-input"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Buyer Name or Note (optional)
              </label>
              <input
                id="buyer-name-input"
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g. Chinedu Okafor / WhatsApp Selar Order"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />

              <div className="mt-3.5 grid gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={handleGenerateSingle}
                  disabled={generatingSingle || generatingTrial || generatingBatch}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>{generatingSingle ? "Creating..." : "Generate 1 Code"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleGenerateTrial}
                  disabled={generatingSingle || generatingTrial || generatingBatch}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-sky-600/70 bg-sky-950/50 px-3.5 text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-900/50 disabled:opacity-60"
                >
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>{generatingTrial ? "Creating..." : "24-Hour Trial"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleGenerateBatch}
                  disabled={generatingSingle || generatingTrial || generatingBatch}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-emerald-700/70 bg-[#14251F] px-3.5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/50 disabled:opacity-60"
                >
                  <Layers className="h-4 w-4 shrink-0" />
                  <span>{generatingBatch ? "Creating 10..." : "Batch (10 codes)"}</span>
                </button>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-400">
                24-hour trials start counting down the moment the student unlocks the app and auto-expire automatically—even offline.
              </p>

              {onResetLocalTrial && (
                <div className="mt-3.5 flex flex-col justify-between gap-2.5 border-t border-slate-800/80 pt-3.5 sm:flex-row sm:items-center">
                  <p className="text-[11px] text-slate-400">
                    Testing on this device? Clear the saved trial &amp; unlock state to preview the fresh landing screen.
                  </p>
                  <button
                    type="button"
                    onClick={onResetLocalTrial}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-amber-600/60 bg-amber-950/30 px-3.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-900/40 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Trial (This Device)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Single Code Result */}
            {lastSingle && (
              <div
                className={`rounded-2xl border p-4 ${
                  lastSingle.trialHours
                    ? "border-sky-600/60 bg-sky-950/35"
                    : "border-emerald-600/60 bg-emerald-950/35"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p
                      className={`text-xs font-medium ${
                        lastSingle.trialHours ? "text-sky-300" : "text-emerald-300"
                      }`}
                    >
                      {lastSingle.trialHours
                        ? `New ${lastSingle.trialHours}-Hour Trial Code Created`
                        : "New Code Created"}
                    </p>
                    <p className="mt-0.5 font-mono text-xl font-bold tracking-wider text-white">
                      {lastSingle.code}
                    </p>
                    {lastSingle.buyerName && (
                      <p className="mt-0.5 text-xs text-slate-300">{lastSingle.buyerName}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyText(
                        formatWhatsAppMessage(
                          lastSingle.code,
                          lastSingle.buyerName,
                          lastSingle.trialHours
                        )
                      );
                      if (ok) flashCopied("single-wa");
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    {copiedId === "single-wa" ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    <span>
                      {copiedId === "single-wa" ? "Copied for WhatsApp!" : "Copy Code + App Link"}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Batch Result */}
            {lastBatch && lastBatch.length > 0 && (
              <div className="rounded-2xl border border-emerald-600/60 bg-emerald-950/35 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-emerald-300">
                    {lastBatch.length} New Codes Created
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      const text = lastBatch.map((item) => item.code).join("\n");
                      const ok = await copyText(text);
                      if (ok) flashCopied("batch-all");
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    {copiedId === "batch-all" ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === "batch-all" ? "Copied All!" : "Copy All"}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-xs text-white sm:grid-cols-3">
                  {lastBatch.map((item) => (
                    <div
                      key={item.code}
                      className="rounded-lg border border-emerald-800/70 bg-[#0B1210] px-2.5 py-2 text-center"
                    >
                      {item.code}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Codes Table */}
            <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18]">
              <div className="flex items-center justify-between border-b border-slate-800/90 px-4 py-3">
                <h3 className="text-sm font-bold text-white">
                  Recent Codes ({codes.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void refreshCodes()}
                  disabled={loadingList}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B1210] px-3 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {loadingList && codes.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  Loading codes from Firestore...
                </div>
              ) : codes.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  No codes found yet. Tap &quot;Generate 1 Code&quot; above to create your first pass.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] text-left text-xs">
                    <thead className="border-b border-slate-800 bg-[#0B1210]/70 text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Code</th>
                        <th className="px-4 py-2.5 font-medium">Buyer Name</th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                        <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {codes.map((row) => {
                        const isUsed = Boolean(row.boundDeviceId);
                        const statusBadge = getStatusBadge(row);
                        return (
                          <tr key={row.code} className="hover:bg-emerald-950/20">
                            <td className="px-4 py-3 font-mono font-semibold text-white">
                              {row.code}
                            </td>
                            <td className="px-4 py-3 text-slate-300">
                              {row.buyerName || <span className="text-slate-500">—</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className={statusBadge.className}>{statusBadge.label}</span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await copyText(
                                      formatWhatsAppMessage(row.code, row.buyerName, row.trialHours)
                                    );
                                    if (ok) flashCopied(row.code);
                                  }}
                                  title="Copy Code + App Link"
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-700 bg-[#0B1210] px-2.5 text-[11px] font-medium text-slate-200 hover:border-emerald-600 hover:text-emerald-300"
                                >
                                  {copiedId === row.code ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                  <span>{copiedId === row.code ? "Copied" : "Copy"}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => void handleResetDevice(row.code)}
                                  disabled={!isUsed || resettingCode === row.code}
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-700 bg-[#0B1210] px-2.5 text-[11px] font-medium text-slate-200 hover:border-amber-500/70 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>
                                    {resettingCode === row.code ? "Resetting..." : "Reset Device"}
                                  </span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
