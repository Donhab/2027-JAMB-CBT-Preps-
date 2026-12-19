import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Lock,
  Play,
  ShieldCheck,
  Square,
  Upload,
  Unlock,
  X,
} from "lucide-react";
import { SUBJECT_LIST, getSubjectConfig } from "../data/syllabus";
import {
  getAllQuestions,
  getQuestionsBySubject,
  importMixedJsonBank,
  ingestQuestionsForSubject,
  saveReadingTextConfig,
} from "../db/indexedDb";
import type { ReadingTextConfig, SubjectName, SubjectStats } from "../types/exam";

interface AdminDrawerProps {
  open: boolean;
  onClose: () => void;
  statsMatrix: SubjectStats[];
  readingText: ReadingTextConfig;
  onBankUpdated: () => Promise<void>;
  onReadingTextUpdated: (cfg: ReadingTextConfig) => void;
}

type DrawerTab = "generator" | "matrix" | "syllabus";

export const AdminDrawer: React.FC<AdminDrawerProps> = ({
  open,
  onClose,
  statsMatrix,
  readingText,
  onBankUpdated,
  onReadingTextUpdated,
}) => {
  const [tab, setTab] = useState<DrawerTab>("generator");

  // Commercial Lock state (token kept strictly in React memory)
  const [lockEnabled, setLockEnabled] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [newLockPasscode, setNewLockPasscode] = useState("");
  const [showLockSetup, setShowLockSetup] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Batch Generator state
  const [genSubject, setGenSubject] = useState<SubjectName>("Use of English");
  const [genTopic, setGenTopic] = useState<string>(SUBJECT_LIST[0].topics[0].name);
  const [batchSize, setBatchSize] = useState<25 | 35 | 50>(25);
  const [batchRuns, setBatchRuns] = useState<number>(1);
  const [difficultyMix, setDifficultyMix] = useState<"balanced" | "hard" | "foundational">("balanced");
  const [isGenerating, setIsGenerating] = useState(false);
  const stopFlagRef = useRef(false);
  const [genProgress, setGenProgress] = useState<{
    currentRun: number;
    totalRuns: number;
    added: number;
    rejectedDuplicates: number;
    rejectedInvalid: number;
    samples: string[];
    error: string | null;
    completedMessage: string | null;
  } | null>(null);

  // Matrix expand & import status
  const [expandedSubject, setExpandedSubject] = useState<SubjectName | null>(null);
  const [matrixNotice, setMatrixNotice] = useState<string | null>(null);
  const importSubjectTargetRef = useRef<SubjectName | "MIXED">("MIXED");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Editable reading text state
  const [editTitle, setEditTitle] = useState(readingText.title);
  const [editAuthor, setEditAuthor] = useState(readingText.author);
  const [editSynopsis, setEditSynopsis] = useState(readingText.synopsis);
  const [readingSavedMsg, setReadingSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setEditTitle(readingText.title);
    setEditAuthor(readingText.author);
    setEditSynopsis(readingText.synopsis);
  }, [readingText]);

  // Sync admin lock status when drawer opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const checkStatus = async () => {
      try {
        const headers: Record<string, string> = {};
        if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
        const res = await fetch("/api/admin/status", { headers });
        if (!res.ok) return;
        const data = (await res.json()) as {
          lockEnabled: boolean;
          envConfigured: boolean;
          authorized: boolean;
        };
        if (!cancelled) {
          setLockEnabled(data.lockEnabled);
          setEnvConfigured(data.envConfigured);
          setAuthorized(data.authorized);
        }
      } catch {
        // ignore transient errors
      }
    };

    checkStatus();
    return () => {
      cancelled = true;
    };
  }, [open, adminToken]);

  const subjectConfig = getSubjectConfig(genSubject);
  const statsMap = useMemo(() => {
    const m = new Map<SubjectName, SubjectStats>();
    for (const s of statsMatrix) m.set(s.subject, s);
    return m;
  }, [statsMatrix]);

  const totalBankCount = useMemo(
    () => statsMatrix.reduce((sum, s) => sum + s.count, 0),
    [statsMatrix]
  );

  if (!open) return null;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid passcode.");
        return;
      }
      setAdminToken(data.token || null);
      setAuthorized(true);
      setPasscodeInput("");
    } catch {
      setAuthError("Unable to reach server for passcode verification.");
    }
  };

  const handleEnableLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      const res = await fetch("/api/admin/enable-lock", {
        method: "POST",
        headers,
        body: JSON.stringify({ passcode: newLockPasscode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not enable lock.");
        return;
      }
      setAdminToken(data.token);
      setLockEnabled(true);
      setAuthorized(true);
      setNewLockPasscode("");
      setShowLockSetup(false);
    } catch {
      setAuthError("Failed to enable commercial lock.");
    }
  };

  const handleDisableLock = async () => {
    setAuthError(null);
    try {
      const headers: Record<string, string> = {};
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      const res = await fetch("/api/admin/disable-lock", { method: "POST", headers });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Failed to disable lock.");
        return;
      }
      setLockEnabled(false);
      setAdminToken(null);
      setAuthorized(true);
    } catch {
      setAuthError("Failed to disable commercial lock.");
    }
  };

  const handleLockNow = () => {
    setAdminToken(null);
    setAuthorized(false);
  };

  const handleRunBatchGenerator = async () => {
    setIsGenerating(true);
    stopFlagRef.current = false;

    const topicObj = subjectConfig.topics.find((t) => t.name === genTopic) ?? subjectConfig.topics[0];
    let totalAdded = 0;
    let totalDupes = 0;
    let totalInvalid = 0;
    const samples: string[] = [];

    setGenProgress({
      currentRun: 1,
      totalRuns: batchRuns,
      added: 0,
      rejectedDuplicates: 0,
      rejectedInvalid: 0,
      samples: [],
      error: null,
      completedMessage: null,
    });

    try {
      for (let run = 1; run <= batchRuns; run++) {
        if (stopFlagRef.current) break;

        setGenProgress((prev) =>
          prev ? { ...prev, currentRun: run, completedMessage: null } : prev
        );

        // Fetch existing prompts in this topic so Gemini avoids generating them
        const existingInSubject = await getQuestionsBySubject(genSubject);
        const avoidPrompts = existingInSubject
          .filter((q) => q.topic === topicObj.name)
          .slice(-30)
          .map((q) => q.prompt);

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (adminToken) headers.Authorization = `Bearer ${adminToken}`;

        const res = await fetch("/api/generate-questions", {
          method: "POST",
          headers,
          body: JSON.stringify({
            subject: genSubject,
            topic: topicObj.name,
            subtopics: topicObj.subtopics,
            requiresPassage: Boolean(topicObj.requiresPassage),
            count: batchSize,
            difficultyMix,
            readingTextTitle: readingText.title,
            readingTextAuthor: readingText.author,
            readingTextSynopsis: readingText.synopsis,
            avoidPrompts,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            setAuthorized(false);
            setAdminToken(null);
          }
          throw new Error(data.error || `Server responded with ${res.status}`);
        }

        const candidates = Array.isArray(data.questions) ? data.questions : [];
        const ingestRes = await ingestQuestionsForSubject(genSubject, candidates, {
          enforceTopicQuota: false,
        });

        totalAdded += ingestRes.added;
        totalDupes += ingestRes.rejectedDuplicates;
        totalInvalid += ingestRes.rejectedInvalid;
        for (const s of ingestRes.rejectionSamples) {
          if (samples.length < 5) samples.push(s);
        }

        await onBankUpdated();

        setGenProgress({
          currentRun: run,
          totalRuns: batchRuns,
          added: totalAdded,
          rejectedDuplicates: totalDupes,
          rejectedInvalid: totalInvalid,
          samples: [...samples],
          error: null,
          completedMessage:
            run === batchRuns || stopFlagRef.current
              ? `Batch complete: +${totalAdded} unique questions saved to IndexedDB.`
              : null,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Batch generation failed.";
      setGenProgress((prev) =>
        prev
          ? { ...prev, error: msg }
          : {
              currentRun: 1,
              totalRuns: batchRuns,
              added: totalAdded,
              rejectedDuplicates: totalDupes,
              rejectedInvalid: totalInvalid,
              samples,
              error: msg,
              completedMessage: null,
            }
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAutoFillSubjectToThousand = async () => {
    setIsGenerating(true);
    stopFlagRef.current = false;

    const targetGoal = 1000;
    const topics = subjectConfig.topics;
    let totalAdded = 0;
    let totalDupes = 0;
    let totalInvalid = 0;
    const samples: string[] = [];
    let currentExisting = await getQuestionsBySubject(genSubject);
    const maxRuns = Math.max(1, Math.ceil((targetGoal - currentExisting.length) / batchSize) + 2);

    setGenProgress({
      currentRun: 1,
      totalRuns: maxRuns,
      added: 0,
      rejectedDuplicates: 0,
      rejectedInvalid: 0,
      samples: [],
      error: null,
      completedMessage: null,
    });

    try {
      let run = 0;
      while (currentExisting.length < targetGoal && run < maxRuns && !stopFlagRef.current) {
        run++;
        // Pick the syllabus topic currently furthest below its quota ratio
        const topicCounts = new Map<string, number>();
        for (const q of currentExisting) {
          topicCounts.set(q.topic, (topicCounts.get(q.topic) ?? 0) + 1);
        }
        const topicObj = [...topics].sort((a, b) => {
          const ratioA = (topicCounts.get(a.name) ?? 0) / Math.max(1, a.quota);
          const ratioB = (topicCounts.get(b.name) ?? 0) / Math.max(1, b.quota);
          return ratioA - ratioB;
        })[0];

        setGenProgress((prev) =>
          prev ? { ...prev, currentRun: run, totalRuns: maxRuns, completedMessage: null } : prev
        );

        const avoidPrompts = currentExisting
          .filter((q) => q.topic === topicObj.name)
          .slice(-30)
          .map((q) => q.prompt);

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (adminToken) headers.Authorization = `Bearer ${adminToken}`;

        const neededNow = Math.min(batchSize, Math.max(10, targetGoal - currentExisting.length));
        const res = await fetch("/api/generate-questions", {
          method: "POST",
          headers,
          body: JSON.stringify({
            subject: genSubject,
            topic: topicObj.name,
            subtopics: topicObj.subtopics,
            requiresPassage: Boolean(topicObj.requiresPassage),
            count: neededNow,
            difficultyMix,
            readingTextTitle: readingText.title,
            readingTextAuthor: readingText.author,
            readingTextSynopsis: readingText.synopsis,
            avoidPrompts,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            setAuthorized(false);
            setAdminToken(null);
          }
          throw new Error(data.error || `Server responded with ${res.status}`);
        }

        const candidates = Array.isArray(data.questions) ? data.questions : [];
        const ingestRes = await ingestQuestionsForSubject(genSubject, candidates, {
          enforceTopicQuota: false,
        });

        totalAdded += ingestRes.added;
        totalDupes += ingestRes.rejectedDuplicates;
        totalInvalid += ingestRes.rejectedInvalid;
        for (const s of ingestRes.rejectionSamples) {
          if (samples.length < 5) samples.push(s);
        }

        currentExisting = await getQuestionsBySubject(genSubject);
        await onBankUpdated();

        const reached = currentExisting.length >= targetGoal;
        setGenProgress({
          currentRun: run,
          totalRuns: maxRuns,
          added: totalAdded,
          rejectedDuplicates: totalDupes,
          rejectedInvalid: totalInvalid,
          samples: [...samples],
          error: null,
          completedMessage:
            reached || stopFlagRef.current
              ? `${genSubject} now has ${currentExisting.length.toLocaleString()} unique questions (+${totalAdded} added).`
              : null,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Auto-fill generation failed.";
      setGenProgress((prev) =>
        prev
          ? { ...prev, error: msg }
          : {
              currentRun: 1,
              totalRuns: maxRuns,
              added: totalAdded,
              rejectedDuplicates: totalDupes,
              rejectedInvalid: totalInvalid,
              samples,
              error: msg,
              completedMessage: null,
            }
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadJson = (filename: string, payload: unknown) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportSubject = async (subject: SubjectName, slug: string) => {
    const questions = await getQuestionsBySubject(subject);
    downloadJson(`${slug}-bank.json`, questions);
    setMatrixNotice(`Exported ${questions.length} ${subject} questions to ${slug}-bank.json.`);
  };

  const handleExportAll = async () => {
    const all = await getAllQuestions();
    downloadJson("premier-utme-full-bank.json", all);
    setMatrixNotice(`Exported full bank (${all.length} questions across 10 subjects).`);
  };

  const triggerImportFor = (target: SubjectName | "MIXED") => {
    importSubjectTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.questions)
          ? parsed.questions
          : null;

      if (!items) {
        setMatrixNotice("Import failed: JSON must be an array of question objects.");
        return;
      }

      const target = importSubjectTargetRef.current;
      if (target === "MIXED") {
        const res = await importMixedJsonBank(items);
        await onBankUpdated();
        setMatrixNotice(
          `Merged ${res.totalAdded} unique questions (${res.totalRejectedDuplicates} duplicates rejected, ${res.totalRejectedInvalid} invalid, ${res.totalRejectedQuota} over 1,000 cap).`
        );
      } else {
        const res = await ingestQuestionsForSubject(target, items);
        await onBankUpdated();
        setMatrixNotice(
          `${target}: Added ${res.added} unique questions (${res.rejectedDuplicates} duplicates rejected, ${res.rejectedInvalid} invalid).`
        );
      }
    } catch {
      setMatrixNotice("Import failed: Could not parse valid JSON file.");
    }
  };

  const handleSaveReadingText = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: ReadingTextConfig = {
      title: editTitle.trim() || readingText.title,
      author: editAuthor.trim() || readingText.author,
      synopsis: editSynopsis.trim() || readingText.synopsis,
      updatedAt: Date.now(),
    };
    await saveReadingTextConfig(updated);
    onReadingTextUpdated(updated);
    setReadingSavedMsg("Reading text syllabus saved to IndexedDB.");
    window.setTimeout(() => setReadingSavedMsg(null), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-label="Question Bank & Batch Generator"
    >
      <div className="flex h-full w-full max-w-5xl flex-col border-l border-emerald-950 bg-[#0D1613] text-slate-100 shadow-2xl">
        {/* Drawer Header */}
        <header className="flex items-center justify-between gap-4 border-b border-emerald-950/80 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-white">Question Bank &amp; Generator</h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {totalBankCount.toLocaleString()} / 10,000 total questions stored in IndexedDB
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!envConfigured && (
              <>
                {!lockEnabled ? (
                  <button
                    type="button"
                    onClick={() => setShowLockSetup((v) => !v)}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#14231D] px-3 text-xs font-medium text-slate-200 hover:border-emerald-600/60"
                  >
                    <Unlock className="h-3.5 w-3.5 text-slate-400" />
                    <span className="hidden sm:inline">Enable Commercial Lock</span>
                  </button>
                ) : authorized ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLockNow}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-700/60 bg-amber-950/40 px-3 text-xs font-medium text-amber-200 hover:bg-amber-900/50"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Lock</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisableLock}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
                    >
                      Disable Lock
                    </button>
                  </div>
                ) : null}
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Optional Commercial Lock Setup Bar */}
        {showLockSetup && !lockEnabled && authorized && (
          <form
            onSubmit={handleEnableLock}
            className="flex flex-wrap items-center gap-3 border-b border-emerald-900/60 bg-[#11201A] px-5 py-3 sm:px-6"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <input
              type="password"
              value={newLockPasscode}
              onChange={(e) => setNewLockPasscode(e.target.value)}
              placeholder="Set commercial admin passcode (min 4 chars)"
              className="min-h-[38px] flex-1 min-w-[200px] rounded-lg border border-slate-700 bg-[#0B1210] px-3 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[38px] rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Activate Passcode Lock
            </button>
          </form>
        )}

        {/* Locked Gate */}
        {lockEnabled && !authorized ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <form
              onSubmit={handleUnlock}
              className="w-full max-w-sm rounded-2xl border border-emerald-900/60 bg-[#111C18] p-6"
            >
              <div className="mb-4 flex items-center gap-2.5 text-emerald-400">
                <Lock className="h-5 w-5" />
                <h3 className="text-base font-bold text-white">Commercial Admin Lock</h3>
              </div>
              <p className="mb-4 text-xs leading-relaxed text-slate-300">
                Enter the administrator passcode to access batch generation, bank imports, and syllabus configuration.
              </p>

              {authError && (
                <div className="mb-3 rounded-lg border border-red-800/70 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                  {authError}
                </div>
              )}

              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter admin passcode"
                className="mb-4 min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                Unlock Admin Drawer
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 border-b border-emerald-950/80 bg-[#0B1210] px-5 py-2 sm:px-6">
              {(
                [
                  ["generator", "Batch Generator"],
                  ["matrix", "10-Subject Progress Matrix"],
                  ["syllabus", "UTME Reading Text"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    tab === key
                      ? "bg-emerald-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 exam-scroll">
              {authError && (
                <div className="mb-4 rounded-xl border border-red-800/70 bg-red-950/40 px-4 py-3 text-xs text-red-200">
                  {authError}
                </div>
              )}

              {/* TAB 1: CHUNKED BATCH GENERATOR */}
              {tab === "generator" && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5">
                    <h3 className="text-base font-bold text-white">
                      Chunked AI Question Batch Generator
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Generates original IBASS-aligned questions in 25–50 item batches via Gemini structured JSON schema, automatically rejecting any exact fingerprint match or ≥80% Jaccard prompt similarity within the same subject.
                    </p>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="gen-subject"
                          className="mb-1.5 block text-xs font-medium text-slate-300"
                        >
                          Subject
                        </label>
                        <select
                          id="gen-subject"
                          disabled={isGenerating}
                          value={genSubject}
                          onChange={(e) => {
                            const nextSubj = e.target.value as SubjectName;
                            setGenSubject(nextSubj);
                            setGenTopic(getSubjectConfig(nextSubj).topics[0].name);
                          }}
                          className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        >
                          {SUBJECT_LIST.map((s) => (
                            <option key={s.name} value={s.name}>
                              {s.name} ({statsMap.get(s.name)?.count ?? 0} / 1,000)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="gen-topic"
                          className="mb-1.5 block text-xs font-medium text-slate-300"
                        >
                          Syllabus Topic Quota
                        </label>
                        <select
                          id="gen-topic"
                          disabled={isGenerating}
                          value={genTopic}
                          onChange={(e) => setGenTopic(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        >
                          {subjectConfig.topics.map((t) => {
                            const cur = statsMap.get(genSubject)?.topicCounts[t.name] ?? 0;
                            return (
                              <option key={t.name} value={t.name}>
                                {t.name} ({cur} / {t.quota})
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="gen-size"
                          className="mb-1.5 block text-xs font-medium text-slate-300"
                        >
                          Questions per API Batch
                        </label>
                        <select
                          id="gen-size"
                          disabled={isGenerating}
                          value={batchSize}
                          onChange={(e) => setBatchSize(Number(e.target.value) as 25 | 35 | 50)}
                          className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                        >
                          <option value={25}>25 questions / call (Recommended)</option>
                          <option value={35}>35 questions / call</option>
                          <option value={50}>50 questions / call</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="gen-runs"
                            className="mb-1.5 block text-xs font-medium text-slate-300"
                          >
                            Sequential Batches
                          </label>
                          <select
                            id="gen-runs"
                            disabled={isGenerating}
                            value={batchRuns}
                            onChange={(e) => setBatchRuns(Number(e.target.value))}
                            className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                          >
                            <option value={1}>1 batch ({batchSize} Qs)</option>
                            <option value={2}>2 batches ({batchSize * 2} Qs)</option>
                            <option value={4}>4 batches ({batchSize * 4} Qs)</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="gen-diff"
                            className="mb-1.5 block text-xs font-medium text-slate-300"
                          >
                            Difficulty Mix
                          </label>
                          <select
                            id="gen-diff"
                            disabled={isGenerating}
                            value={difficultyMix}
                            onChange={(e) =>
                              setDifficultyMix(
                                e.target.value as "balanced" | "hard" | "foundational"
                              )
                            }
                            className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                          >
                            <option value="balanced">Balanced UTME</option>
                            <option value="hard">Hard Focus</option>
                            <option value="foundational">Foundational</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                      <div className="text-xs text-slate-400">
                        Subtopics:{" "}
                        <span className="text-slate-200">
                          {(
                            subjectConfig.topics.find((t) => t.name === genTopic)?.subtopics ?? []
                          ).join(" · ")}
                        </span>
                      </div>

                      {!isGenerating ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleAutoFillSubjectToThousand}
                            disabled={(statsMap.get(genSubject)?.count ?? 0) >= 1000}
                            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-600/70 bg-[#14251F] px-4 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>
                              {(statsMap.get(genSubject)?.count ?? 0) >= 1000
                                ? `${genSubject} Ready (1,000)`
                                : "Auto-Fill to 1,000"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={handleRunBatchGenerator}
                            className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                          >
                            <Play className="h-4 w-4" />
                            <span>Generate Batch</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            stopFlagRef.current = true;
                          }}
                          className="flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-500 whitespace-nowrap shrink-0"
                        >
                          <Square className="h-4 w-4" />
                          <span>Stop After Current</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Live Batch Execution Report */}
                  {genProgress && (
                    <div className="rounded-2xl border border-emerald-900/60 bg-[#111C18] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {isGenerating
                            ? `Generating Batch ${genProgress.currentRun} of ${genProgress.totalRuns}...`
                            : "Batch Generation Report"}
                        </span>
                        <span className="font-mono text-xs text-emerald-300 tabular-nums">
                          Accepted: +{genProgress.added} · Duplicates Rejected:{" "}
                          {genProgress.rejectedDuplicates}
                        </span>
                      </div>

                      {isGenerating && (
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{
                              width: `${Math.round((genProgress.currentRun / genProgress.totalRuns) * 100)}%`,
                            }}
                          />
                        </div>
                      )}

                      {genProgress.completedMessage && (
                        <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-300">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>{genProgress.completedMessage}</span>
                        </div>
                      )}

                      {genProgress.error && (
                        <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-800/60 bg-red-950/40 p-3 text-xs text-red-200">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                          <span>{genProgress.error}</span>
                        </div>
                      )}

                      {genProgress.samples.length > 0 && (
                        <div className="mt-3 border-t border-slate-800 pt-3">
                          <p className="text-xs font-medium text-amber-300">
                            Sample Rejected Duplicates:
                          </p>
                          <ul className="mt-1 space-y-1 text-xs text-slate-400">
                            {genProgress.samples.map((s, i) => (
                              <li key={i} className="truncate">
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: 10-SUBJECT PROGRESS MATRIX */}
              {tab === "matrix" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-300">
                      Click any subject row to inspect per-topic syllabus quotas, or export/import split JSON packs.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerImportFor("MIXED")}
                        className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#14231D] px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Import &amp; Merge JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportAll}
                        className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Full Bank</span>
                      </button>
                    </div>
                  </div>

                  {matrixNotice && (
                    <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/35 px-4 py-2.5 text-xs text-emerald-200">
                      {matrixNotice}
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  <div className="overflow-x-auto rounded-2xl border border-emerald-950/80 bg-[#111C18]">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-800 text-xs text-slate-400">
                          <th className="px-4 py-3 font-medium">Subject</th>
                          <th className="px-4 py-3 font-medium">Current / 1,000</th>
                          <th className="px-4 py-3 font-medium">Topics Covered</th>
                          <th className="px-4 py-3 font-medium">Duplicates Rejected</th>
                          <th className="px-4 py-3 font-medium text-right">JSON Pack</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {SUBJECT_LIST.map((cfg) => {
                          const stat = statsMap.get(cfg.name);
                          const count = stat?.count ?? 0;
                          const pct = Math.min(100, Math.round((count / 1000) * 100));
                          const isExpanded = expandedSubject === cfg.name;

                          return (
                            <React.Fragment key={cfg.name}>
                              <tr className="hover:bg-[#162420]/70">
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedSubject(isExpanded ? null : cfg.name)
                                    }
                                    className="flex items-center gap-2 text-left font-medium text-white"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="h-4 w-4 text-emerald-400 shrink-0" />
                                    ) : (
                                      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                                    )}
                                    <span>{cfg.name}</span>
                                  </button>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2.5">
                                    <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                                      {count} / 1,000
                                    </span>
                                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                                      <div
                                        className="h-full bg-emerald-500"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-slate-300 tabular-nums">
                                  {stat?.topicsCovered ?? 0} / {cfg.topics.length}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-amber-300 tabular-nums">
                                  {stat?.duplicatesRejected ?? 0}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleExportSubject(cfg.name, cfg.slug)}
                                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-700 bg-[#0B1210] px-2.5 text-xs text-slate-200 hover:border-emerald-600/60"
                                    >
                                      <Download className="h-3 w-3" />
                                      <span>Export</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => triggerImportFor(cfg.name)}
                                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-700 bg-[#0B1210] px-2.5 text-xs text-slate-200 hover:border-emerald-600/60"
                                    >
                                      <Upload className="h-3 w-3" />
                                      <span>Import</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr>
                                  <td colSpan={5} className="bg-[#0B1210]/80 px-6 py-3">
                                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                      {cfg.topics.map((t) => {
                                        const tCount = stat?.topicCounts[t.name] ?? 0;
                                        return (
                                          <div
                                            key={t.name}
                                            className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#111C18] px-3 py-2 text-xs"
                                          >
                                            <span className="truncate pr-2 text-slate-300">
                                              {t.name}
                                            </span>
                                            <span className="font-mono font-semibold text-emerald-300 tabular-nums shrink-0">
                                              {tCount}/{t.quota}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: EDITABLE UTME READING TEXT SYLLABUS */}
              {tab === "syllabus" && (
                <form
                  onSubmit={handleSaveReadingText}
                  className="rounded-2xl border border-emerald-950/80 bg-[#111C18] p-5"
                >
                  <div className="mb-4 flex items-center gap-2 text-emerald-400">
                    <BookOpen className="h-5 w-5" />
                    <h3 className="text-base font-bold text-white">
                      Use of English Prescribed Reading Text
                    </h3>
                  </div>
                  <p className="mb-5 text-xs leading-relaxed text-slate-300">
                    Verified UTME syllabus novel details are injected into the Batch Generator when creating{" "}
                    <span className="font-medium text-white">UTME Reading Text</span> items. Update here whenever JAMB updates the prescribed novel.
                  </p>

                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="rt-title"
                          className="mb-1.5 block text-xs font-medium text-slate-300"
                        >
                          Prescribed Text Title
                        </label>
                        <input
                          id="rt-title"
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="rt-author"
                          className="mb-1.5 block text-xs font-medium text-slate-300"
                        >
                          Author
                        </label>
                        <input
                          id="rt-author"
                          type="text"
                          value={editAuthor}
                          onChange={(e) => setEditAuthor(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1210] px-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="rt-synopsis"
                        className="mb-1.5 block text-xs font-medium text-slate-300"
                      >
                        Syllabus Plot, Characters &amp; Themes Context
                      </label>
                      <textarea
                        id="rt-synopsis"
                        rows={5}
                        value={editSynopsis}
                        onChange={(e) => setEditSynopsis(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#0B1210] p-3.5 text-sm leading-relaxed text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-emerald-300">{readingSavedMsg || "\u00A0"}</span>
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-500"
                      >
                        Save Reading Text Config
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
