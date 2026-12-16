import Link from "next/link";
import { Suspense } from "react";
import { ASSET_CLASS_LABEL, DEFAULT_WATCHLIST } from "@/lib/assets";
import { performance } from "@/lib/analysis/metrics";
import { formatPct } from "@/lib/format";
import { getHistory } from "@/lib/prices/cached";
import { rankAssets, type RankInput } from "@/lib/ranking/rank";
import { bestStrategyPerAsset, rankStrategies, type RankedStrategy } from "@/lib/ranking/strategies";
import { DEFAULT_FEE } from "@/lib/simulation/backtest";

export default function RankingPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">← Kembali</Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Peringkat aset</h1>
      <p className="mb-4 text-sm text-zinc-500">
        Aset di watchlist, dan strategi sederhana untuk tiap aset, diurutkan berdasarkan return yang disesuaikan
        dengan risiko selama 1 tahun terakhir.
      </p>
      <div role="note" className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
        <strong>Hasil masa lalu tidak menjamin hasil di masa depan.</strong> Peringkat ini hanya menggambarkan
        bagaimana aset bergerak tahun lalu. Ini bukan rekomendasi beli atau jual, dan bukan nasihat keuangan.
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Menghitung peringkat…</p>}>
        <Ranking />
      </Suspense>
      <section className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">
        <h2 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">Cara membaca</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Sharpe</strong>: return per unit naik-turunnya harga. Makin tinggi makin baik; di atas 1 tergolong bagus.</li>
          <li><strong>Sortino</strong>: seperti Sharpe, tapi hanya menghitung penurunan sebagai risiko.</li>
          <li><strong>CAGR</strong>: pertumbuhan per tahun.</li>
          <li><strong>Max drawdown</strong>: penurunan terdalam dari puncak. Makin kecil makin baik.</li>
          <li><strong>Skor</strong> (0–100): rata-rata posisi aset di keempat ukuran itu dibanding aset lain di watchlist.</li>
          <li><strong>Peringkat strategi</strong> memakai ukuran yang sama pada hasil backtest, jadi bisa dibandingkan antar aset.</li>
          <li>Return dihitung dalam mata uang asli aset (USD atau IDR), tanpa efek kurs, biaya, atau pajak.</li>
        </ul>
      </section>
    </main>
  );
}

async function Ranking() {
  const histories = await Promise.all(DEFAULT_WATCHLIST.map((a) => getHistory(a.symbol)));
  const inputs: RankInput[] = [];
  const strategyInputs: { symbol: string; closes: number[]; periodsPerYear: number }[] = [];
  const missing: string[] = [];
  DEFAULT_WATCHLIST.forEach((a, i) => {
    const h = histories[i];
    const periodsPerYear = a.assetClass === "crypto" ? 365 : 252;
    const metrics = h && !h.error ? performance(h.closes, periodsPerYear) : null;
    if (metrics && h) {
      inputs.push({ symbol: a.symbol, name: a.name, metrics });
      strategyInputs.push({ symbol: a.symbol, closes: h.closes, periodsPerYear });
    } else missing.push(a.symbol);
  });
  if (inputs.length === 0) {
    return <p className="text-sm text-zinc-500">Data harga tidak tersedia saat ini, jadi peringkat belum bisa dihitung. Coba lagi nanti.</p>;
  }
  const ranked = rankAssets(inputs);
  const num = (v: number | null) => (v === null ? "–" : v.toFixed(2));
  const pct = (v: number | null) => (v === null ? "–" : formatPct(v, 1));
  const classOf = (s: string) => DEFAULT_WATCHLIST.find((a) => a.symbol === s)!.assetClass;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr>
              <th className="py-1 font-normal">#</th>
              <th className="py-1 font-normal">Aset</th>
              <th className="py-1 text-right font-normal">Skor</th>
              <th className="py-1 text-right font-normal">Sharpe</th>
              <th className="py-1 text-right font-normal">Sortino</th>
              <th className="py-1 text-right font-normal">CAGR</th>
              <th className="py-1 text-right font-normal">Max DD</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((r) => (
              <tr key={r.symbol} className="border-t border-zinc-200 dark:border-zinc-800">
                <td className="py-1 tabular-nums">{r.rank}</td>
                <td className="py-1">
                  <Link href={`/analisis/${encodeURIComponent(r.symbol)}`} className="font-mono underline-offset-2 hover:underline">{r.symbol}</Link>
                  <div className="text-xs text-zinc-500">{r.name} · {ASSET_CLASS_LABEL[classOf(r.symbol)]}</div>
                </td>
                <td className="py-1 text-right font-medium tabular-nums">{Math.round(r.score)}</td>
                <td className="py-1 text-right tabular-nums">{num(r.metrics.sharpe)}</td>
                <td className="py-1 text-right tabular-nums">{num(r.metrics.sortino)}</td>
                <td className={`py-1 text-right tabular-nums ${(r.metrics.cagr ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"}`}>{pct(r.metrics.cagr)}</td>
                <td className="py-1 text-right tabular-nums">{pct(r.metrics.maxDrawdown)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {missing.length > 0 && <p className="mt-2 text-xs text-amber-700">Tidak dapat dimuat, tidak ikut diperingkat: {missing.join(", ")}</p>}
      <StrategyRanking ranked={rankStrategies(strategyInputs)} />
    </div>
  );
}

function StrategyRanking({ ranked }: { ranked: RankedStrategy[] }) {
  if (ranked.length === 0) return null;
  const best = bestStrategyPerAsset(ranked);
  const num = (v: number | null) => (v === null ? "–" : v.toFixed(2));
  const pct = (v: number | null) => (v === null ? "–" : formatPct(v, 1));
  const rows = (list: RankedStrategy[]) =>
    list.map((r) => (
      <tr key={r.symbol} className="border-t border-zinc-200 dark:border-zinc-800">
        <td className="py-1 tabular-nums">{r.rank}</td>
        <td className="py-1">
          <Link href={`/analisis/${encodeURIComponent(r.assetSymbol)}`} className="font-mono underline-offset-2 hover:underline">{r.assetSymbol}</Link>
          <div className="text-xs text-zinc-500">{r.strategyName} · {r.trades} transaksi · {Math.round(r.exposure * 100)}% di pasar</div>
        </td>
        <td className="py-1 text-right font-medium tabular-nums">{Math.round(r.score)}</td>
        <td className="py-1 text-right tabular-nums">{num(r.metrics.sharpe)}</td>
        <td className="py-1 text-right tabular-nums">{num(r.metrics.sortino)}</td>
        <td className={`py-1 text-right tabular-nums ${(r.metrics.cagr ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"}`}>{pct(r.metrics.cagr)}</td>
        <td className="py-1 text-right tabular-nums">{pct(r.metrics.maxDrawdown)}</td>
      </tr>
    ));
  const head = (
    <thead className="text-left text-zinc-500">
      <tr>
        <th className="py-1 font-normal">#</th>
        <th className="py-1 font-normal">Aset · strategi</th>
        <th className="py-1 text-right font-normal">Skor</th>
        <th className="py-1 text-right font-normal">Sharpe</th>
        <th className="py-1 text-right font-normal">Sortino</th>
        <th className="py-1 text-right font-normal">CAGR</th>
        <th className="py-1 text-right font-normal">Max DD</th>
      </tr>
    </thead>
  );
  return (
    <section className="mt-10">
      <h2 className="mb-1 text-xl font-semibold">Peringkat strategi</h2>
      <p className="mb-3 text-sm text-zinc-500">
        Backtest beli &amp; tahan, SMA 20/50 dan RSI 30/55 untuk tiap aset (biaya {formatPct(DEFAULT_FEE, 2).replace("+", "")} per
        transaksi), diberi skor dengan cara yang sama. Strategi yang menang di data lama sering tidak menang lagi.
      </p>
      <h3 className="mb-1 font-medium">Strategi terbaik per aset</h3>
      <div className="mb-6 overflow-x-auto"><table className="w-full text-sm">{head}<tbody>{rows(best)}</tbody></table></div>
      <details>
        <summary className="cursor-pointer text-sm font-medium">Semua kombinasi ({ranked.length})</summary>
        <div className="mt-2 overflow-x-auto"><table className="w-full text-sm">{head}<tbody>{rows(ranked)}</tbody></table></div>
      </details>
    </section>
  );
}
