"use client";

import { useCallback, useSyncExternalStore } from "react";
import { ALERTS_EVENT, ALERTS_KEY, loadAlerts, saveAlerts, type Alert } from "@/lib/alerts/alerts";

const EMPTY: Alert[] = [];

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

let cachedRaw: string | null | undefined;
let cachedValue: Alert[] = EMPTY;

function getSnapshot(): Alert[] {
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(ALERTS_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = loadAlerts(storage());
  }
  return cachedValue;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(ALERTS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(ALERTS_EVENT, onChange);
  };
}

/** Alerts saved in this browser. */
export function useAlerts() {
  const alerts = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const setAlerts = useCallback((next: Alert[]) => {
    const ok = saveAlerts(storage(), next);
    window.dispatchEvent(new Event(ALERTS_EVENT));
    return ok;
  }, []);
  return { alerts, setAlerts };
}

/** Read the latest alerts straight from storage (for use inside async callbacks). */
export function readAlertsNow(): Alert[] {
  return loadAlerts(storage());
}
