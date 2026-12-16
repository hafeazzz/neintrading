/**
 * Price / RSI alerts kept only in this browser (localStorage) and checked while the app is open.
 * Alerts only notify; they never place orders. Everything read back is validated.
 */
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import type { StorageLike } from "@/lib/settings/settings";

export const ALERTS_KEY = "neintrading.alerts.v1";
export const ALERTS_EVENT = "neintrading:alerts";
export const MAX_ALERTS = 50;

export type AlertKind = "price-above" | "price-below" | "rsi-above" | "rsi-below";
export const ALERT_KINDS: AlertKind[] = ["price-above", "price-below", "rsi-above", "rsi-below"];
export const ALERT_KIND_LABEL: Record<AlertKind, string> = {
  "price-above": "Harga naik ke atas",
  "price-below": "Harga turun ke bawah",
  "rsi-above": "RSI(14) di atas",
  "rsi-below": "RSI(14) di bawah",
};

export interface Alert {
  id: string;
  symbol: string;
  kind: AlertKind;
  threshold: number;
  createdAt: string; // ISO
  /** Set when it fired; a fired alert stays off until re-armed. */
  triggeredAt: string | null;
  triggeredValue: number | null;
}

export interface MarketPoint {
  price: number | null;
  currency: string;
  rsi: number | null;
}
export type MarketSnapshot = Record<string, MarketPoint>;

const KNOWN = new Set(DEFAULT_WATCHLIST.map((a) => a.symbol));

function validAlert(o: unknown): Alert | null {
  if (!o || typeof o !== "object") return null;
  const a = o as Record<string, unknown>;
  if (typeof a.id !== "string" || !/^[\w-]{1,64}$/.test(a.id)) return null;
  if (typeof a.symbol !== "string" || !KNOWN.has(a.symbol)) return null;
  if (typeof a.kind !== "string" || !ALERT_KINDS.includes(a.kind as AlertKind)) return null;
  const threshold = a.threshold;
  if (typeof threshold !== "number" || !Number.isFinite(threshold) || threshold <= 0) return null;
  if (a.kind.startsWith("rsi") && threshold >= 100) return null;
  const iso = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
  return {
    id: a.id,
    symbol: a.symbol,
    kind: a.kind as AlertKind,
    threshold,
    createdAt: iso(a.createdAt) ?? new Date(0).toISOString(),
    triggeredAt: iso(a.triggeredAt),
    triggeredValue: typeof a.triggeredValue === "number" && Number.isFinite(a.triggeredValue) ? a.triggeredValue : null,
  };
}

export function validateAlerts(raw: unknown): Alert[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Alert[] = [];
  for (const item of raw) {
    const a = validAlert(item);
    if (a && !seen.has(a.id)) {
      seen.add(a.id);
      out.push(a);
    }
    if (out.length >= MAX_ALERTS) break;
  }
  return out;
}

export function loadAlerts(storage: StorageLike | null | undefined): Alert[] {
  try {
    const raw = storage?.getItem(ALERTS_KEY);
    return raw ? validateAlerts(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function saveAlerts(storage: StorageLike | null | undefined, alerts: Alert[]): boolean {
  try {
    if (!storage) return false;
    storage.setItem(ALERTS_KEY, JSON.stringify(validateAlerts(alerts)));
    return true;
  } catch {
    return false;
  }
}

export function newAlert(symbol: string, kind: AlertKind, threshold: number, now = new Date(), rand = Math.random): Alert | null {
  return validAlert({
    id: `${now.getTime().toString(36)}-${Math.floor(rand() * 1e9).toString(36)}`,
    symbol,
    kind,
    threshold,
    createdAt: now.toISOString(),
    triggeredAt: null,
    triggeredValue: null,
  });
}

/** Value an alert compares against, or null when the data isn't available. */
function valueFor(a: Alert, snap: MarketSnapshot): number | null {
  const p = snap[a.symbol];
  if (!p) return null;
  return a.kind.startsWith("price") ? p.price : p.rsi;
}

export function isMet(a: Alert, value: number): boolean {
  return a.kind.endsWith("above") ? value >= a.threshold : value <= a.threshold;
}

/**
 * Check active alerts against a snapshot. Returns the updated list and the alerts that just fired.
 * Missing data never fires an alert.
 */
export function evaluateAlerts(alerts: Alert[], snap: MarketSnapshot, now = new Date()): { alerts: Alert[]; fired: Alert[] } {
  const fired: Alert[] = [];
  const updated = alerts.map((a) => {
    if (a.triggeredAt) return a;
    const v = valueFor(a, snap);
    if (v === null || !Number.isFinite(v) || !isMet(a, v)) return a;
    const f = { ...a, triggeredAt: now.toISOString(), triggeredValue: v };
    fired.push(f);
    return f;
  });
  return { alerts: updated, fired };
}

export function rearm(alerts: Alert[], id: string): Alert[] {
  return alerts.map((a) => (a.id === id ? { ...a, triggeredAt: null, triggeredValue: null } : a));
}

export function describeAlert(a: Alert): string {
  const t = a.kind.startsWith("rsi") ? a.threshold.toFixed(0) : a.threshold.toLocaleString("id-ID");
  return `${a.symbol}: ${ALERT_KIND_LABEL[a.kind]} ${t}`;
}
