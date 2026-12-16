import { cacheLife } from "next/cache";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { fetchCryptoPrices } from "./crypto";
import type { PriceResult } from "./types";

/** Cached crypto prices for the default watchlist (refreshed about every minute, see `minutes` profile). */
export async function getCryptoPrices(): Promise<PriceResult> {
  "use cache";
  cacheLife("minutes");
  return fetchCryptoPrices(DEFAULT_WATCHLIST);
}
