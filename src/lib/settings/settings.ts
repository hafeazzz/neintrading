/**
 * User settings kept only in the browser (localStorage). No account, nothing sent to a server.
 * Everything read back is validated, so a corrupted or hand-edited value can't break the app.
 */
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { DEFAULT_LOSS_TOLERANCE, DEFAULT_MONTHLY_IDR } from "@/lib/simulation/dca";

export const SETTINGS_KEY = "neintrading.settings.v1";
export const SETTINGS_EVENT = "neintrading:settings";

export interface Settings {
  monthlyAmount: number; // IDR
  lossTolerance: number; // 0.01..0.9
  watchlist: string[]; // symbols from DEFAULT_WATCHLIST, in watchlist order
}

export const DEFAULT_SETTINGS: Settings = {
  monthlyAmount: DEFAULT_MONTHLY_IDR,
  lossTolerance: DEFAULT_LOSS_TOLERANCE,
  watchlist: DEFAULT_WATCHLIST.map((a) => a.symbol),
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Turn any value into valid settings, falling back to defaults field by field. */
export function validateSettings(raw: unknown): Settings {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const amount = typeof o.monthlyAmount === "number" && Number.isFinite(o.monthlyAmount) ? Math.round(o.monthlyAmount) : NaN;
  const tol = typeof o.lossTolerance === "number" && Number.isFinite(o.lossTolerance) ? o.lossTolerance : NaN;
  const known = DEFAULT_WATCHLIST.map((a) => a.symbol);
  const wanted = Array.isArray(o.watchlist) ? new Set(o.watchlist.filter((s): s is string => typeof s === "string")) : null;
  const watchlist = wanted ? known.filter((s) => wanted.has(s)) : DEFAULT_SETTINGS.watchlist;
  return {
    monthlyAmount: amount >= 10_000 && amount <= 1_000_000_000 ? amount : DEFAULT_SETTINGS.monthlyAmount,
    lossTolerance: tol >= 0.01 && tol <= 0.9 ? tol : DEFAULT_SETTINGS.lossTolerance,
    watchlist: watchlist.length > 0 ? watchlist : DEFAULT_SETTINGS.watchlist,
  };
}

export function loadSettings(storage: StorageLike | null | undefined): Settings {
  if (!storage) return DEFAULT_SETTINGS;
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    return raw ? validateSettings(JSON.parse(raw)) : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Save validated settings. Returns what was saved, or null if storage failed (e.g. private mode). */
export function saveSettings(storage: StorageLike | null | undefined, s: Settings): Settings | null {
  const clean = validateSettings(s);
  if (!storage) return null;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return null;
  }
}

export function resetSettings(storage: StorageLike | null | undefined): void {
  try {
    storage?.removeItem(SETTINGS_KEY);
  } catch {
    // ignore
  }
}

/** Query string for /simulasi from saved settings. */
export function dcaQuery(s: Settings, symbol?: string): string {
  const p = new URLSearchParams({ amount: String(s.monthlyAmount), tolerance: String(Math.round(s.lossTolerance * 100)) });
  if (symbol) p.set("symbol", symbol);
  return p.toString();
}

/** Which of `symbols` the watchlist keeps, and how many it hides. */
export function splitByWatchlist(watchlist: string[], symbols: string[]): { shown: string[]; hidden: string[] } {
  const keep = new Set(watchlist);
  return { shown: symbols.filter((s) => keep.has(s)), hidden: symbols.filter((s) => !keep.has(s)) };
}
