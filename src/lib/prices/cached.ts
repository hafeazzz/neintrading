import { cacheLife } from "next/cache";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { fetchCryptoPrices } from "./crypto";
import { fetchStockPrices } from "./stocks";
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
