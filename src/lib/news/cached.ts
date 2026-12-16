import { cacheLife } from "next/cache";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { fetchNews } from "./fetch";
import type { NewsResult } from "./types";

/** Cached news for the default watchlist, refreshed about every 15 minutes. */
export async function getNews(): Promise<NewsResult> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  return fetchNews(DEFAULT_WATCHLIST.map((a) => a.symbol));
}
