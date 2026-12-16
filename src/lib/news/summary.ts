import type { AssetNewsSummary, NewsItem } from "./types";

export function moodOf(score: number): AssetNewsSummary["mood"] {
  return score > 0.15 ? "positif" : score < -0.15 ? "negatif" : "netral";
}

/** Simple, non-LLM summary per asset: count, average sentiment, top headlines. */
export function summarizeAsset(items: NewsItem[], symbol: string, maxHeadlines = 3): AssetNewsSummary {
  const related = items
    .filter((i) => i.symbols.includes(symbol))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const sentiment = related.length ? related.reduce((s, i) => s + i.sentiment, 0) / related.length : 0;
  const mood = moodOf(sentiment);
  const sources = [...new Set(related.map((i) => i.source))];
  const text =
    related.length === 0
      ? "Belum ada berita terbaru yang menyebut aset ini."
      : `${related.length} berita terbaru dari ${sources.join(", ")}; nada keseluruhan ${mood}. ` +
        `Terbaru: "${related[0].title}".`;
  return { symbol, count: related.length, sentiment, mood, text, headlines: related.slice(0, maxHeadlines) };
}
