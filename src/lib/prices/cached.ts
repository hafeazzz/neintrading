import { cacheLife } from "next/cache";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { fetchCryptoPrices } from "./crypto";
import { fetchStockPrices } from "./stocks";
import { fetchHistory, fetchUsdIdrHistory, type PriceHistory } from "./history";
import type { PriceResult, StockPriceResult } from "./types";

/** Cached crypto prices for the default watchlist (refreshed about every minute, see `minutes` profile). */
export async function getCryptoPrices(): Promise<PriceResult> {
  "use cache";
  cacheLife("minutes");
  return fetchCryptoPrices(DEFAULT_WATCHLIST);
}

/** Cached US stock prices for the default watchlist (refreshed about every minute). */
export async function getUsStockPrices(): Promise<StockPriceResult> {
  "use cache";
  cacheLife("minutes");
  return fetchStockPrices(DEFAULT_WATCHLIST, "us-stock");
}

/** Cached IDX (Bursa Efek Indonesia) stock prices in Rupiah for the default watchlist. */
export async function getIdxStockPrices(): Promise<StockPriceResult> {
  "use cache";
  cacheLife("minutes");
  return fetchStockPrices(DEFAULT_WATCHLIST, "idx-stock");
}

/** Cached ~1 year of daily closes for one watchlist asset, refreshed about hourly. */
export async function getHistory(symbol: string): Promise<PriceHistory | null> {
  "use cache";
  cacheLife("hours");
  const asset = DEFAULT_WATCHLIST.find((a) => a.symbol === symbol);
  return asset ? fetchHistory(asset) : null;
}

/** Cached USD→IDR daily rates for about a year, refreshed about hourly. */
export async function getUsdIdrHistory(): Promise<PriceHistory> {
  "use cache";
  cacheLife("hours");
  return fetchUsdIdrHistory();
}
