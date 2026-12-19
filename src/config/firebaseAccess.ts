// ============================================================================
// FIREBASE CONFIGURATION (Paste your Firebase Web App keys below)
// ============================================================================
// TO RESET A BUYER'S DEVICE IN FIREBASE CONSOLE:
// 1. Open Firebase Console -> Firestore Database -> collection "access_codes"
// 2. Open the buyer's code document (e.g., "JAMB2027-VIP1")
// 3. Edit field "boundDeviceId" back to null (and optionally "activatedAt" to null)
// ============================================================================
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC5flUTBIwJECA8I62yTu33qxC6XJAqXFE",
  authDomain: "jamb-cbt-2026.firebaseapp.com",
  projectId: "jamb-cbt-2026",
  storageBucket: "jamb-cbt-2026.firebasestorage.app",
  messagingSenderId: "549873314555",
  appId: "1:549873314555:web:a75ecefbd2b3d31b39de5e",
  measurementId: "G-Z99YV7JJNR",
};

// ============================================================================
// ADMIN CODE GENERATOR PIN (Change this PIN to your own private number!)
// Open the generator anytime via the subtle "Admin" link or add ?admin=true
// ============================================================================
export const ADMIN_PIN = "2012";

const FIREBASE_APP_CDN = "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
const FIREBASE_FIRESTORE_CDN = "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

export const DEVICE_ID_STORAGE_KEY = "jamb_cbt_device_id";
export const UNLOCKED_STORAGE_KEY = "jamb_cbt_unlocked";
export const UNLOCKED_CODE_STORAGE_KEY = "jamb_cbt_code";
export const UNLOCKED_EXPIRES_STORAGE_KEY = "jamb_cbt_expires_at";
export const FREE_TRIAL_EXPIRES_STORAGE_KEY = "jamb_cbt_free_trial_expires_at";
export const FREE_TRIAL_USED_STORAGE_KEY = "jamb_cbt_free_trial_used";
export const FREE_TRIAL_DURATION_MS = 24 * 60 * 60 * 1000;

interface FirebaseAppModule {
  initializeApp: (config: typeof FIREBASE_CONFIG) => unknown;
  getApps: () => unknown[];
}

interface FirestoreDocSnapshot {
  id?: string;
  exists: () => boolean;
  data: () => Record<string, unknown> | undefined;
}

interface FirestoreQuerySnapshot {
  docs: Array<{
    id: string;
    data: () => Record<string, unknown>;
  }>;
}

interface FirestoreWriteBatch {
  set: (docRef: unknown, data: Record<string, unknown>) => void;
  commit: () => Promise<void>;
}

interface FirestoreTransaction {
  get: (docRef: unknown) => Promise<FirestoreDocSnapshot>;
  update: (docRef: unknown, data: Record<string, unknown>) => void;
}

interface FirebaseFirestoreModule {
  getFirestore: (app: unknown) => unknown;
  collection: (db: unknown, collectionName: string) => unknown;
  doc: (db: unknown, collectionName: string, docId: string) => unknown;
  getDoc: (docRef: unknown) => Promise<FirestoreDocSnapshot>;
  getDocs: (collectionRef: unknown) => Promise<FirestoreQuerySnapshot>;
  setDoc: (docRef: unknown, data: Record<string, unknown>) => Promise<void>;
  updateDoc: (docRef: unknown, data: Record<string, unknown>) => Promise<void>;
  writeBatch: (db: unknown) => FirestoreWriteBatch;
  runTransaction: <T>(
    db: unknown,
    updateFunction: (transaction: FirestoreTransaction) => Promise<T>
  ) => Promise<T>;
  serverTimestamp: () => unknown;
}

let cachedClientsPromise: Promise<{
  db: unknown;
  firestore: FirebaseFirestoreModule;
}> | null = null;

export function isFirebaseConfigured(): boolean {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    Boolean(FIREBASE_CONFIG.projectId) &&
    !FIREBASE_CONFIG.apiKey.includes("YOUR_FIREBASE_API_KEY") &&
    !FIREBASE_CONFIG.projectId.includes("YOUR_PROJECT_ID")
  );
}

/**
 * Generates or retrieves a persistent random Device ID stored in localStorage.
 * Uses crypto.randomUUID() with a cryptographically random fallback.
 */
export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }

    let generated = "";
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      generated = crypto.randomUUID();
    } else if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      generated = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    } else {
      generated = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    }

    localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `session-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

async function loadFirestoreClient() {
  if (!isFirebaseConfigured()) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }

  if (!cachedClientsPromise) {
    cachedClientsPromise = (async () => {
      const [appMod, fsMod] = (await Promise.all([
        import(/* @vite-ignore */ FIREBASE_APP_CDN),
        import(/* @vite-ignore */ FIREBASE_FIRESTORE_CDN),
      ])) as [FirebaseAppModule, FirebaseFirestoreModule];

      const existingApps = appMod.getApps();
      const app =
        existingApps.length > 0 ? existingApps[0] : appMod.initializeApp(FIREBASE_CONFIG);
      const db = fsMod.getFirestore(app);
      return { db, firestore: fsMod };
    })().catch((err) => {
      cachedClientsPromise = null;
      throw err;
    });
  }

  return cachedClientsPromise;
}

export interface VerifyResult {
  ok: boolean;
  normalizedCode?: string;
  expiresAtMs?: number | null;
  error?: string;
  notConfigured?: boolean;
}

/**
 * Verifies an access code in Firestore `access_codes/{CODE}` inside a transaction
 * and binds it to the current deviceId if unclaimed.
 */
export async function verifyAndBindAccessCode(rawCode: string): Promise<VerifyResult> {
  const normalizedCode = rawCode.trim().toUpperCase();
  if (!normalizedCode) {
    return { ok: false, error: "Please enter your access code." };
  }

  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      notConfigured: true,
      error:
        "Firebase is not configured yet. Paste your FIREBASE_CONFIG keys in src/config/firebaseAccess.ts.",
    };
  }

  const deviceId = getOrCreateDeviceId();

  try {
    const { db, firestore } = await loadFirestoreClient();
    const docRef = firestore.doc(db, "access_codes", normalizedCode);

    const outcome = await firestore.runTransaction<VerifyResult>(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        return { ok: false, error: "Invalid or inactive access code." };
      }

      const data = snap.data() || {};
      if (data.active !== true) {
        return { ok: false, error: "Invalid or inactive access code." };
      }

      const existingExpiresMs = parseTimestampMs(data.expiresAt) || null;
      if (existingExpiresMs && Date.now() > existingExpiresMs) {
        return {
          ok: false,
          error: "This 24-hour trial code has expired. Get a full access code to continue.",
        };
      }

      const trialHoursRaw = Number(data.trialHours);
      const trialHours =
        Number.isFinite(trialHoursRaw) && trialHoursRaw > 0 ? trialHoursRaw : null;

      const bound = typeof data.boundDeviceId === "string" ? data.boundDeviceId.trim() : "";

      if (!bound) {
        const computedExpiresMs =
          existingExpiresMs ??
          (trialHours ? Date.now() + trialHours * 60 * 60 * 1000 : null);

        const updatePayload: Record<string, unknown> = {
          boundDeviceId: deviceId,
          activatedAt: firestore.serverTimestamp(),
        };
        if (!existingExpiresMs && computedExpiresMs) {
          updatePayload.expiresAt = new Date(computedExpiresMs).toISOString();
        }

        tx.update(docRef, updatePayload);
        return { ok: true, normalizedCode, expiresAtMs: computedExpiresMs };
      }

      if (bound === deviceId) {
        return { ok: true, normalizedCode, expiresAtMs: existingExpiresMs };
      }

      return {
        ok: false,
        error: "This access code is already linked to another device. Contact support to reset it.",
      };
    });

    if (outcome.ok && outcome.normalizedCode) {
      try {
        localStorage.setItem(UNLOCKED_STORAGE_KEY, "true");
        localStorage.setItem(UNLOCKED_CODE_STORAGE_KEY, outcome.normalizedCode);
        if (outcome.expiresAtMs && outcome.expiresAtMs > 0) {
          localStorage.setItem(UNLOCKED_EXPIRES_STORAGE_KEY, String(outcome.expiresAtMs));
        } else {
          localStorage.removeItem(UNLOCKED_EXPIRES_STORAGE_KEY);
        }
      } catch {
        // ignore storage errors
      }
    }

    return outcome;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("permission-denied") || msg.includes("Missing or insufficient permissions")) {
      return {
        ok: false,
        error:
          "Firestore permission denied. Verify your Firestore Security Rules for access_codes.",
      };
    }
    return {
      ok: false,
      error: "Unable to verify access code right now. Check your internet connection and try again.",
    };
  }
}

export interface ReloadCheckResult {
  stillValid: boolean;
  reason?: string;
}

/**
 * Re-verifies an already-unlocked session on app reload when online and Firebase is configured.
 * Gracefully stays unlocked when offline or when network errors prevent contacting Firestore.
 */
export async function reverifyUnlockedSessionOnReload(): Promise<ReloadCheckResult> {
  try {
    const isUnlocked = localStorage.getItem(UNLOCKED_STORAGE_KEY) === "true";
    if (!isUnlocked) return { stillValid: false };

    // Check locally cached trial expiration first (works even offline)
    const cachedExpiresRaw = localStorage.getItem(UNLOCKED_EXPIRES_STORAGE_KEY);
    if (cachedExpiresRaw) {
      const cachedExpiresMs = Number(cachedExpiresRaw);
      if (Number.isFinite(cachedExpiresMs) && cachedExpiresMs > 0 && Date.now() > cachedExpiresMs) {
        return {
          stillValid: false,
          reason: "Your 24-hour trial has ended. Enter a full access code to continue.",
        };
      }
    }

    const savedCode = (localStorage.getItem(UNLOCKED_CODE_STORAGE_KEY) || "").trim().toUpperCase();
    if (!savedCode) {
      // Dev preview unlock without a code or legacy flag
      return { stillValid: !isFirebaseConfigured() };
    }

    if (!isFirebaseConfigured()) {
      return { stillValid: true };
    }

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { stillValid: true };
    }

    const deviceId = getOrCreateDeviceId();
    const { db, firestore } = await loadFirestoreClient();
    const docRef = firestore.doc(db, "access_codes", savedCode);
    const snap = await firestore.getDoc(docRef);

    if (!snap.exists()) {
      return { stillValid: false, reason: "Invalid or inactive access code." };
    }

    const data = snap.data() || {};
    if (data.active !== true) {
      return { stillValid: false, reason: "Invalid or inactive access code." };
    }

    const expiresMs = parseTimestampMs(data.expiresAt) || null;
    if (expiresMs) {
      try {
        localStorage.setItem(UNLOCKED_EXPIRES_STORAGE_KEY, String(expiresMs));
      } catch {
        // ignore
      }
      if (Date.now() > expiresMs) {
        return {
          stillValid: false,
          reason: "Your 24-hour trial has ended. Enter a full access code to continue.",
        };
      }
    } else {
      try {
        localStorage.removeItem(UNLOCKED_EXPIRES_STORAGE_KEY);
      } catch {
        // ignore
      }
    }

    const bound = typeof data.boundDeviceId === "string" ? data.boundDeviceId.trim() : "";
    if (!bound || bound !== deviceId) {
      return {
        stillValid: false,
        reason:
          "This access code was reset or linked to another device. Please unlock again.",
      };
    }

    return { stillValid: true };
  } catch {
    // Gracefully stay unlocked offline or on transient network hiccups
    return { stillValid: true };
  }
}

// ============================================================================
// ADMIN CODE GENERATOR HELPERS (Client-side Firestore `access_codes` tools)
// ============================================================================

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes ambiguous 0/O/1/I

export interface AccessCodeRecord {
  code: string;
  buyerName: string;
  active: boolean;
  boundDeviceId: string | null;
  trialHours: number | null;
  expiresAtMs: number | null;
  createdAtMs: number;
}

export function generateRandomUtmeCode(prefix = "UTME27"): string {
  const bytes = new Uint8Array(4);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 4; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return `${prefix}-${suffix}`;
}

function parseTimestampMs(raw: unknown): number {
  if (!raw) return 0;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof raw === "object") {
    const obj = raw as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === "function") {
      try {
        return obj.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof obj.seconds === "number") {
      return obj.seconds * 1000;
    }
  }
  return 0;
}

export function formatFirestoreAdminError(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  if (msg.includes("permission-denied") || msg.includes("Missing or insufficient permissions")) {
    return "Firestore blocked this action. Update your Firestore Security Rules to allow list, create, and update on access_codes (see setup note).";
  }
  if (msg.includes("FIREBASE_NOT_CONFIGURED")) {
    return "Firebase is not configured yet in src/config/firebaseAccess.ts.";
  }
  return "Could not connect to Firestore. Check your internet connection and try again.";
}

export async function createSingleAccessCode(buyerName = ""): Promise<AccessCodeRecord> {
  const { db, firestore } = await loadFirestoreClient();
  const cleanName = buyerName.trim().slice(0, 120);

  let code = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateRandomUtmeCode();
    const docRef = firestore.doc(db, "access_codes", candidate);
    const existing = await firestore.getDoc(docRef);
    if (!existing.exists()) {
      code = candidate;
      break;
    }
  }

  if (!code) {
    throw new Error("Could not generate a unique code. Please try again.");
  }

  const docRef = firestore.doc(db, "access_codes", code);
  await firestore.setDoc(docRef, {
    active: true,
    boundDeviceId: null,
    activatedAt: null,
    buyerName: cleanName,
    trialHours: null,
    expiresAt: null,
    createdAt: firestore.serverTimestamp(),
  });

  return {
    code,
    buyerName: cleanName,
    active: true,
    boundDeviceId: null,
    trialHours: null,
    expiresAtMs: null,
    createdAtMs: Date.now(),
  };
}

export async function createTrialAccessCode(
  buyerName = "",
  hours = 24
): Promise<AccessCodeRecord> {
  const { db, firestore } = await loadFirestoreClient();
  const cleanName = buyerName.trim().slice(0, 120);
  const safeHours = Math.max(1, Math.min(168, Math.round(hours)));

  let code = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateRandomUtmeCode("TRIAL");
    const docRef = firestore.doc(db, "access_codes", candidate);
    const existing = await firestore.getDoc(docRef);
    if (!existing.exists()) {
      code = candidate;
      break;
    }
  }

  if (!code) {
    throw new Error("Could not generate a unique trial code. Please try again.");
  }

  const docRef = firestore.doc(db, "access_codes", code);
  await firestore.setDoc(docRef, {
    active: true,
    boundDeviceId: null,
    activatedAt: null,
    buyerName: cleanName,
    trialHours: safeHours,
    expiresAt: null,
    createdAt: firestore.serverTimestamp(),
  });

  return {
    code,
    buyerName: cleanName,
    active: true,
    boundDeviceId: null,
    trialHours: safeHours,
    expiresAtMs: null,
    createdAtMs: Date.now(),
  };
}

export async function createBatchAccessCodes(
  count = 10,
  buyerLabel = ""
): Promise<AccessCodeRecord[]> {
  const { db, firestore } = await loadFirestoreClient();
  const safeCount = Math.min(25, Math.max(1, Math.round(count)));
  const cleanPrefix = buyerLabel.trim().slice(0, 80);

  const uniqueCodes = new Set<string>();
  while (uniqueCodes.size < safeCount) {
    uniqueCodes.add(generateRandomUtmeCode());
  }

  const batch = firestore.writeBatch(db);
  const nowMs = Date.now();
  const records: AccessCodeRecord[] = [];
  let idx = 1;

  for (const code of uniqueCodes) {
    const note = cleanPrefix ? `${cleanPrefix} #${idx}` : "";
    const docRef = firestore.doc(db, "access_codes", code);
    batch.set(docRef, {
      active: true,
      boundDeviceId: null,
      activatedAt: null,
      buyerName: note,
      trialHours: null,
      expiresAt: null,
      createdAt: firestore.serverTimestamp(),
    });
    records.push({
      code,
      buyerName: note,
      active: true,
      boundDeviceId: null,
      trialHours: null,
      expiresAtMs: null,
      createdAtMs: nowMs - idx,
    });
    idx += 1;
  }

  await batch.commit();
  return records;
}

export async function listRecentAccessCodes(maxItems = 50): Promise<AccessCodeRecord[]> {
  const { db, firestore } = await loadFirestoreClient();
  const colRef = firestore.collection(db, "access_codes");
  const snap = await firestore.getDocs(colRef);

  const rows: AccessCodeRecord[] = snap.docs.map((d) => {
    const data = d.data() || {};
    const rawBound = typeof data.boundDeviceId === "string" ? data.boundDeviceId.trim() : "";
    const trialRaw = Number(data.trialHours);
    const trialHours = Number.isFinite(trialRaw) && trialRaw > 0 ? trialRaw : null;
    const expiresAtMs = parseTimestampMs(data.expiresAt) || null;
    return {
      code: d.id,
      buyerName: typeof data.buyerName === "string" ? data.buyerName : "",
      active: data.active === true,
      boundDeviceId: rawBound ? rawBound : null,
      trialHours,
      expiresAtMs,
      createdAtMs: parseTimestampMs(data.createdAt || data.activatedAt),
    };
  });

  rows.sort((a, b) => {
    if (b.createdAtMs !== a.createdAtMs) return b.createdAtMs - a.createdAtMs;
    return a.code.localeCompare(b.code);
  });

  return rows.slice(0, maxItems);
}

export async function resetAccessCodeDevice(code: string): Promise<void> {
  const cleaned = code.trim().toUpperCase();
  if (!cleaned) return;
  const { db, firestore } = await loadFirestoreClient();
  const docRef = firestore.doc(db, "access_codes", cleaned);
  await firestore.updateDoc(docRef, {
    boundDeviceId: null,
    activatedAt: null,
  });
}

