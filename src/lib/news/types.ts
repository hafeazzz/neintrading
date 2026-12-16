export interface NewsItem {
  title: string;
  link: string;
  summary: string;
  source: string;
  publishedAt: string | null; // ISO
  /** Watchlist symbols this headline mentions. */
  symbols: string[];
  /** -1 (negative) .. +1 (positive), keyword-based. */
  sentiment: number;
}

export interface NewsResult {
  items: NewsItem[];
  failedSources: string[];
  fetchedAt: string;
  error: string | null;
}

export interface AssetNewsSummary {
  symbol: string;
  count: number;
  sentiment: number;
  mood: "positif" | "negatif" | "netral";
  /** Short plain-language summary built from headlines (no LLM). */
  text: string;
  headlines: NewsItem[];
}
