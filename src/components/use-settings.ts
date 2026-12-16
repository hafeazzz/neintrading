"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_SETTINGS, SETTINGS_EVENT, SETTINGS_KEY, loadSettings, resetSettings, saveSettings, type Settings,
} from "@/lib/settings/settings";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

let cachedRaw: string | null | undefined;
let cachedValue: Settings = DEFAULT_SETTINGS;

function getSnapshot(): Settings {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(SETTINGS_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = loadSettings(storage());
  }
  return cachedValue;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(SETTINGS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SETTINGS_EVENT, onChange);
  };
}

/** Settings saved in this browser. Server render and first paint use the defaults. */
export function useSettings() {
  const settings = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_SETTINGS);
  const save = useCallback((s: Settings) => {
    const saved = saveSettings(storage(), s);
    window.dispatchEvent(new Event(SETTINGS_EVENT));
    return saved;
  }, []);
  const reset = useCallback(() => {
    resetSettings(storage());
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  }, []);
  return { settings, save, reset };
}
