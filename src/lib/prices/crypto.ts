/**
 * Crypto prices from CoinGecko's free public API (no key, read-only market data).
 * This module only reads public prices; it never touches any exchange account.
 */
import type { Asset } from "@/lib/assets";
import type { PriceQuote, PriceResult } from "./types";

export const COINGECKO_SIMPLE_PRICE = "https://api.coingecko.com/api/v3/simple/price";
const SOURCE = "CoinGecko";
const TIMEOUT_MS = 8000;

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export function buildCoinGeckoUrl(ids: string[]): string {
  const params = new URLSearchParams({
    ids: ids.join(","),
    vs_currencies: "usd,idr",
    include_24hr_change: "true",
  });
  return `${COINGECKO_SIMPLE_PRICE}?${params.toString()}`;
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Parse a CoinGecko /simple/price response. Untrusted data: only numeric fields are read. */
export function parseCoinGecko(body: unknown, assets: Asset[]): PriceQuote[] {
  if (!body || typeof body !== "object") return [];
  const data = body as Record<string, Record<string, unknown> | undefined>;
  const quotes: PriceQuote[] = [];
  for (const a of assets) {
    if (!a.coingeckoId) continue;
    const row = data[a.coingeckoId];
    const usd = row ? num(row.usd) : null;
    if (usd === null || usd <= 0) continue;
    const change = row ? num(row.usd_24h_change) : null;
    quotes.push({
      symbol: a.symbol,
      priceUsd: usd,
      priceIdr: row ? num(row.idr) : null,
      change24h: change === null ? null : change / 100,
    });
  }
  return quotes;
}

/** Fetch crypto prices. Never throws; failures come back in `error`. */
export async function fetchCryptoPrices(
  assets: Asset[],
  fetchImpl: FetchLike = fetch,
  now: () => Date = () => new Date(),
): Promise<PriceResult> {
  const crypto = assets.filter((a) => a.assetClass === "crypto" && a.coingeckoId);
  const base = { source: SOURCE, fetchedAt: now().toISOString() };
  if (crypto.length === 0) return { ...base, quotes: [], error: null };
  try {
    const res = await fetchImpl(buildCoinGeckoUrl(crypto.map((a) => a.coingeckoId!)), {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { ...base, quotes: [], error: `${SOURCE} merespons HTTP ${res.status}` };
    const quotes = parseCoinGecko(await res.json(), crypto);
    return { ...base, quotes, error: quotes.length ? null : `${SOURCE}: data harga kosong` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ...base, quotes: [], error: `${SOURCE} tidak dapat dihubungi (${msg})` };
  }
}
