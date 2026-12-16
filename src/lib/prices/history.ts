/** Daily price history from Yahoo Finance's public chart endpoint (no key, read-only). */
import type { Asset } from "@/lib/assets";
import { YAHOO_CHART } from "./stocks";

export interface PriceHistory {
  symbol: string;
  dates: string[]; // YYYY-MM-DD
  closes: number[];
  currency: string;
  error: string | null;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Yahoo symbol: crypto uses "BTC-USD", stocks use their own symbol. */
export function yahooSymbol(asset: Asset): string {
  return asset.assetClass === "crypto" ? `${asset.symbol}-USD` : asset.symbol;
}

export function buildHistoryUrl(symbol: string, range = "1y"): string {
  return `${YAHOO_CHART}${encodeURIComponent(symbol)}?range=${range}&interval=1d`;
}

/** Parse timestamps + closes; drops null/invalid points. Untrusted data: numbers only. */
export function parseHistory(body: unknown): { dates: string[]; closes: number[]; currency: string } | null {
  const result = (body as { chart?: { result?: Array<Record<string, unknown>> } } | null)?.chart?.result?.[0];
  if (!result) return null;
  const ts = result.timestamp;
  const closes = (result.indicators as { quote?: Array<{ close?: unknown }> } | undefined)?.quote?.[0]?.close;
  if (!Array.isArray(ts) || !Array.isArray(closes)) return null;
  const meta = result.meta as { currency?: unknown } | undefined;
  const currency = typeof meta?.currency === "string" && /^[A-Z]{3}$/.test(meta.currency) ? meta.currency : "USD";
  const out = { dates: [] as string[], closes: [] as number[], currency };
  for (let i = 0; i < Math.min(ts.length, closes.length); i++) {
    const t = ts[i];
    const c = closes[i];
    if (typeof t !== "number" || typeof c !== "number" || !Number.isFinite(c) || c <= 0) continue;
    out.dates.push(new Date(t * 1000).toISOString().slice(0, 10));
    out.closes.push(c);
  }
  return out.closes.length ? out : null;
}

/** Fetch about a year of daily closes for a Yahoo symbol. Never throws. */
export async function fetchYahooHistory(
  yahooSym: string,
  displaySymbol: string,
  currency: string,
  fetchImpl: FetchLike = fetch,
): Promise<PriceHistory> {
  const empty = { symbol: displaySymbol, dates: [], closes: [], currency };
  try {
    const res = await fetchImpl(buildHistoryUrl(yahooSym), {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { ...empty, error: `Yahoo Finance merespons HTTP ${res.status}` };
    const parsed = parseHistory(await res.json());
    if (!parsed) return { ...empty, error: "Data riwayat harga kosong" };
    return { symbol: displaySymbol, ...parsed, error: null };
  } catch (err) {
    return { ...empty, error: `Yahoo Finance tidak dapat dihubungi (${err instanceof Error ? err.message : String(err)})` };
  }
}

/** Fetch about a year of daily closes for a watchlist asset. Never throws. */
export function fetchHistory(asset: Asset, fetchImpl: FetchLike = fetch): Promise<PriceHistory> {
  return fetchYahooHistory(yahooSymbol(asset), asset.symbol, asset.currency, fetchImpl);
}

/** USD→IDR daily rate (Rupiah per 1 USD), Yahoo symbol "IDR=X". */
export function fetchUsdIdrHistory(fetchImpl: FetchLike = fetch): Promise<PriceHistory> {
  return fetchYahooHistory("IDR=X", "USDIDR", "IDR", fetchImpl);
}
