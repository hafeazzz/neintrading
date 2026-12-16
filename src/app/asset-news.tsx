import { HiddenNote, WatchlistOnly } from "@/components/watchlist-only";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { formatWIB } from "@/lib/format";
import { getNews } from "@/lib/news/cached";
import { summarizeAsset } from "@/lib/news/summary";

const MOOD_STYLE = {
  positif: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  negatif: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  netral: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
} as const;

export async function AssetNews() {
  const news = await getNews();
  if (news.error) {
    return <p className="text-sm text-zinc-500">Berita tidak tersedia saat ini ({news.error}). Coba lagi nanti.</p>;
  }
  const summaries = DEFAULT_WATCHLIST.map((a) => summarizeAsset(news.items, a.symbol));
  return (
    <div>
      <ul className="space-y-4">
        {summaries.map((s) => (
          <WatchlistOnly key={s.symbol} symbol={s.symbol}><li>
            <div className="flex items-center gap-2">
              <span className="font-mono font-medium">{s.symbol}</span>
              <span className={`rounded px-1.5 py-0.5 text-xs ${MOOD_STYLE[s.mood]}`}>{s.mood}</span>
              <span className="text-xs text-zinc-500">{s.count} berita</span>
            </div>
            <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{s.text}</p>
            {s.headlines.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-sm">
                {s.headlines.map((h) => (
                  <li key={h.link}>
                    <a href={h.link} target="_blank" rel="noopener noreferrer nofollow" className="underline-offset-2 hover:underline">
                      {h.title}
                    </a>{" "}
                    <span className="text-xs text-zinc-500">— {h.source}</span>
                  </li>
                ))}
              </ul>
            )}
          </li></WatchlistOnly>
        ))}
      </ul>
      <HiddenNote symbols={summaries.map((s) => s.symbol)} />
      <p className="mt-3 text-xs text-zinc-500">
        Ringkasan sederhana dari judul berita RSS gratis (tanpa AI); nada positif/negatif dihitung dari kata kunci dan
        bisa keliru. {news.failedSources.length > 0 && `Gagal dimuat: ${news.failedSources.join(", ")}. `}
        Diperbarui {formatWIB(new Date(news.fetchedAt))}.
      </p>
    </div>
  );
}
