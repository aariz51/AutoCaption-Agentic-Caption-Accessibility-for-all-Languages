/**
 * Session Persistence for Caption Editor
 *
 * Saves captions + video blob to IndexedDB so the editor
 * survives page refresh. Uses a simple key-value store.
 *
 * Storage:
 *   - "captions" → JSON array of Caption objects
 *   - "videoBlob" → video Blob
 *   - "targetLanguage" → string
 *   - "timestamp" → number (for expiry — auto-clear after 24h)
 */

"use client";

const DB_NAME = "autocaption_session";
const STORE_NAME = "editor_state";
const DB_VERSION = 1;
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function dbPut(key: string, value: unknown): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function dbClear(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ─── Public API ────────────────────────────────────────────────────────

export interface SavedSession {
  captions: { index: number; start: number; end: number; text: string }[];
  targetLanguage: string;
  videoBlob: Blob;
  coverage?: number;
  warnings: string[];
}

/**
 * Save current editor session to IndexedDB.
 */
export async function saveSession(
  captions: { index: number; start: number; end: number; text: string }[],
  videoFile: File | Blob,
  targetLanguage: string,
  quality?: { coverage?: number; warnings?: string[] }
): Promise<void> {
  try {
    await dbPut("captions", JSON.stringify(captions));
    await dbPut("videoBlob", videoFile);
    await dbPut("targetLanguage", targetLanguage);
    await dbPut("coverage", quality?.coverage);
    await dbPut("warnings", quality?.warnings ?? []);
    await dbPut("timestamp", Date.now());
    console.log(
      `[Session] Saved: ${captions.length} captions, ${(videoFile.size / (1024 * 1024)).toFixed(1)}MB video`
    );
  } catch (err) {
    console.warn("[Session] Save failed:", err);
  }
}

/**
 * Restore saved session from IndexedDB.
 * Returns null if no valid session exists or it's expired.
 */
export async function restoreSession(): Promise<SavedSession | null> {
  try {
    const timestamp = await dbGet<number>("timestamp");
    if (!timestamp || Date.now() - timestamp > MAX_AGE_MS) {
      await clearSession();
      return null;
    }

    const captionsJson = await dbGet<string>("captions");
    const videoBlob = await dbGet<Blob>("videoBlob");
    const targetLanguage = await dbGet<string>("targetLanguage");
    const coverage = await dbGet<number>("coverage");
    const warnings = await dbGet<string[]>("warnings");

    if (!captionsJson || !videoBlob) {
      return null;
    }

    const captions = JSON.parse(captionsJson);
    if (!Array.isArray(captions) || captions.length === 0) {
      return null;
    }

    console.log(
      `[Session] Restored: ${captions.length} captions, ${(videoBlob.size / (1024 * 1024)).toFixed(1)}MB video`
    );

    return {
      captions,
      targetLanguage: targetLanguage || "roman_urdu",
      videoBlob,
      coverage,
      warnings: Array.isArray(warnings) ? warnings : [],
    };
  } catch (err) {
    console.warn("[Session] Restore failed:", err);
    return null;
  }
}

/**
 * Clear saved session.
 */
export async function clearSession(): Promise<void> {
  try {
    await dbClear();
    console.log("[Session] Cleared");
  } catch (err) {
    console.warn("[Session] Clear failed:", err);
  }
}

/**
 * Check if a saved session exists (quick check without loading blobs).
 */
export async function hasSession(): Promise<boolean> {
  try {
    const timestamp = await dbGet<number>("timestamp");
    if (!timestamp || Date.now() - timestamp > MAX_AGE_MS) return false;
    const captionsJson = await dbGet<string>("captions");
    return !!captionsJson;
  } catch {
    return false;
  }
}
