import { NEWS_FEEDS, type Feed } from "./feeds";
import { parseFeed } from "./parse";
import { sentimentScore, tagSymbols } from "./tag";
import type { NewsItem, NewsResult } from "./types";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
const TIMEOUT_MS = 8000;
const MAX_BYTES = 2_000_000;

async function fetchFeed(feed: Feed, fetchImpl: FetchLike): Promise<string | null> {
  try {
    const res = await fetchImpl(feed.url, {
      headers: { accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text.length > MAX_BYTES ? null : text;
  } catch {
    return null;
  }
}

/** Fetch all feeds, tag items to watchlist symbols. Never throws. */
export async function fetchNews(
  symbols: string[],
  feeds: Feed[] = NEWS_FEEDS,
  fetchImpl: FetchLike = fetch,
  now: () => Date = () => new Date(),
): Promise<NewsResult> {
  const bodies = await Promise.all(feeds.map((f) => fetchFeed(f, fetchImpl)));
  const failedSources: string[] = [];
  const seen = new Set<string>();
  const items: NewsItem[] = [];
  bodies.forEach((xml, i) => {
    const raw = xml ? parseFeed(xml) : [];
    if (raw.length === 0) {
      failedSources.push(feeds[i].name);
      return;
    }
    for (const r of raw) {
      const key = r.title.toLowerCase().slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);
      const text = `${r.title}. ${r.summary}`;
      items.push({ ...r, source: feeds[i].name, symbols: tagSymbols(text, symbols), sentiment: sentimentScore(text) });
    }
  });
  items.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  return {
    items,
    failedSources,
    fetchedAt: now().toISOString(),
    error: items.length ? null : "Semua sumber berita gagal dimuat",
  };
}
