/**
 * Stock prices from Yahoo Finance's public chart endpoint (no key, read-only market data).
 * This module only reads public prices; it never touches any broker account.
 */
import type { Asset, AssetClass } from "@/lib/assets";
import type { StockPriceResult, StockQuote } from "./types";

export const YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart/";
const SOURCE = "Yahoo Finance";
const TIMEOUT_MS = 8000;

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export function buildYahooChartUrl(symbol: string): string {
  return `${YAHOO_CHART}${encodeURIComponent(symbol)}?range=5d&interval=1d`;
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Parse a Yahoo chart response. Untrusted data: only the meta price fields are read. */
export function parseYahooChart(body: unknown, symbol: string): StockQuote | null {
  const meta = (body as { chart?: { result?: Array<{ meta?: Record<string, unknown> }> } } | null)
    ?.chart?.result?.[0]?.meta;
  if (!meta || typeof meta !== "object") return null;
  const price = num(meta.regularMarketPrice);
  if (price === null || price <= 0) return null;
  const prev = num(meta.chartPreviousClose) ?? num(meta.previousClose);
  const currency = typeof meta.currency === "string" && /^[A-Z]{3}$/.test(meta.currency) ? meta.currency : "USD";
  return {
    symbol,
    price,
    currency,
    changePct: prev && prev > 0 ? price / prev - 1 : null,
  };
}

async function fetchOne(symbol: string, fetchImpl: FetchLike): Promise<StockQuote | null> {
  try {
    const res = await fetchImpl(buildYahooChartUrl(symbol), {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return parseYahooChart(await res.json(), symbol);
  } catch {
    return null;
  }
}

/** Fetch prices for every asset of the given class. Never throws. */
export async function fetchStockPrices(
  assets: Asset[],
  assetClass: AssetClass,
  fetchImpl: FetchLike = fetch,
  now: () => Date = () => new Date(),
): Promise<StockPriceResult> {
  const symbols = assets.filter((a) => a.assetClass === assetClass).map((a) => a.symbol);
  const base = { source: SOURCE, fetchedAt: now().toISOString() };
  if (symbols.length === 0) return { ...base, quotes: [], failed: [], error: null };
  const results = await Promise.all(symbols.map((s) => fetchOne(s, fetchImpl)));
  const quotes = results.filter((q): q is StockQuote => q !== null);
  const failed = symbols.filter((_, i) => results[i] === null);
  return {
    ...base,
    quotes,
    failed,
    error: quotes.length ? null : `${SOURCE} tidak dapat dihubungi atau data kosong`,
  };
}
