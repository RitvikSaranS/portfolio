'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

interface Stored<T> {
  savedAt: string;
  values: T;
}

/** What was stored when the editor opened (later autosaves are this editor's own). */
const atOpen = new Map<string, string | null>();
const noSubscription = () => () => undefined;

/**
 * Keeps unsaved editor changes in this browser (S4), so a closed tab or a crash
 * loses nothing. Offers them back only if they're newer than the saved record.
 */
export function useAutosave<T>(
  key: string,
  values: T,
  dirty: boolean,
  recordUpdatedAt: string | null,
) {
  const raw = useSyncExternalStore(
    noSubscription,
    () => {
      if (!atOpen.has(key)) atOpen.set(key, localStorage.getItem(key));
      return atOpen.get(key) ?? null;
    },
    () => null,
  );
  const [dismissed, setDismissed] = useState(false);

  const recovered = useMemo(() => {
    try {
      const stored = JSON.parse(raw ?? 'null') as Stored<T> | null;
      return stored && (!recordUpdatedAt || stored.savedAt > recordUpdatedAt) ? stored : null;
    } catch {
      return null;
    }
  }, [raw, recordUpdatedAt]);

  useEffect(() => () => void atOpen.delete(key), [key]);

  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {
      localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), values }));
    }, 800);
    return () => clearTimeout(timer);
  }, [key, values, dirty]);

  return {
    recovered: dismissed ? null : recovered,
    dismiss: () => setDismissed(true),
    /** After a successful save: the server has it now. */
    clear: () => {
      localStorage.removeItem(key);
      setDismissed(true);
    },
  };
}
