import { useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "saving" | "saved" | "offline" | "error";

const KEY_PREFIX = "eb-draft:";
const key = (auditId: string, stepKey: string) => `${KEY_PREFIX}${auditId}:${stepKey}`;

export function saveLocal(auditId: string, stepKey: string, payload: unknown) {
  try {
    localStorage.setItem(key(auditId, stepKey), JSON.stringify({ payload, savedAt: Date.now() }));
  } catch {
    /* ignore quota */
  }
}

export function readLocal<T = unknown>(auditId: string, stepKey: string): { payload: T; savedAt: number } | null {
  try {
    const raw = localStorage.getItem(key(auditId, stepKey));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearLocal(auditId: string, stepKey: string) {
  try {
    localStorage.removeItem(key(auditId, stepKey));
  } catch {
    /* ignore */
  }
}

/**
 * Debounced autosave + local draft buffer.
 * - Writes to localStorage immediately on every change.
 * - Calls `save(value)` after `debounceMs` of inactivity.
 * - On success: clears the local key and surfaces "saved".
 * - On failure: keeps local key and surfaces "offline".
 *
 * `enabled` lets you defer until initial data is hydrated.
 */
export function useAutosave<T>(opts: {
  auditId: string;
  stepKey: string;
  value: T;
  save: (value: T) => Promise<void>;
  enabled?: boolean;
  debounceMs?: number;
}) {
  const { auditId, stepKey, value, save, enabled = true, debounceMs = 1500 } = opts;
  const [status, setStatus] = useState<SaveStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRun = useRef(true);
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    if (!enabled) return;
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    saveLocal(auditId, stepKey, value);
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        await saveRef.current(value);
        clearLocal(auditId, stepKey);
        setStatus("saved");
      } catch {
        setStatus(navigator.onLine ? "error" : "offline");
      }
    }, debounceMs);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(value), enabled, auditId, stepKey, debounceMs]);

  // Try to flush pending local drafts when we come back online.
  useEffect(() => {
    if (!enabled) return;
    const retry = async () => {
      const local = readLocal<T>(auditId, stepKey);
      if (!local) return;
      try {
        await saveRef.current(local.payload);
        clearLocal(auditId, stepKey);
        setStatus("saved");
      } catch {
        setStatus("offline");
      }
    };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [auditId, stepKey, enabled]);

  return { status, setStatus };
}

/** Read local draft for hydration on mount, prefer it if newer than server. */
export function pickHydration<T>(
  auditId: string,
  stepKey: string,
  serverValue: T,
  serverUpdatedAt: string | null | undefined,
): { value: T; restored: boolean } {
  const local = readLocal<T>(auditId, stepKey);
  if (!local) return { value: serverValue, restored: false };
  const serverTs = serverUpdatedAt ? new Date(serverUpdatedAt).getTime() : 0;
  if (local.savedAt > serverTs) return { value: local.payload, restored: true };
  return { value: serverValue, restored: false };
}
