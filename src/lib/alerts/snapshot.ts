import type { Asset } from "@/lib/assets";
import { last, rsi } from "@/lib/analysis/indicators";
import type { PriceHistory } from "@/lib/prices/history";
import type { PriceResult, StockPriceResult } from "@/lib/prices/types";
import type { MarketSnapshot } from "./alerts";

/**
 * Combine latest quotes and daily history into price + RSI per asset.
 * Price: live quote when available, else the last daily close. RSI(14) from daily closes.
 */
export function buildSnapshot(
  assets: Asset[],
  crypto: PriceResult | null,
  stocks: StockPriceResult[],
  histories: (PriceHistory | null)[],
): MarketSnapshot {
  const quote = new Map<string, { price: number; currency: string }>();
  for (const q of crypto?.quotes ?? []) quote.set(q.symbol, { price: q.priceUsd, currency: "USD" });
  for (const r of stocks) for (const q of r.quotes) quote.set(q.symbol, { price: q.price, currency: q.currency });
  const snap: MarketSnapshot = {};
  assets.forEach((a, i) => {
    const h = histories[i];
    const closes = h && !h.error ? h.closes : [];
    const q = quote.get(a.symbol);
    snap[a.symbol] = {
      price: q?.price ?? (closes.length ? closes[closes.length - 1] : null),
      currency: q?.currency ?? h?.currency ?? a.currency,
      rsi: closes.length > 15 ? last(rsi(closes, 14)) : null,
    };
  });
  return snap;
}
