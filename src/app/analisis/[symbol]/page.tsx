import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LineChart } from "@/components/line-chart";
import { ASSET_CLASS_LABEL, DEFAULT_WATCHLIST } from "@/lib/assets";
import { analysisSeries, analysisSnapshot } from "@/lib/analysis/summary";
import { formatPct } from "@/lib/format";
import { getHistory } from "@/lib/prices/cached";
import { backtestAll, DEFAULT_FEE } from "@/lib/simulation/backtest";
import { monteCarlo } from "@/lib/simulation/monte-carlo";
import { formatPrice } from "@/app/stock-prices";

export function generateStaticParams() {
  return DEFAULT_WATCHLIST.map((a) => ({ symbol: a.symbol }));
}

export default async function AnalysisPage({ params }: PageProps<"/analisis/[symbol]">) {
  const { symbol: raw } = await params;
  const symbol = decodeURIComponent(raw);
  const asset = DEFAULT_WATCHLIST.find((a) => a.symbol === symbol);
  if (!asset) notFound();
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">← Kembali</Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        {asset.name} <span className="font-mono text-xl text-zinc-500">{asset.symbol}</span>
      </h1>
      <p className="mb-6 text-sm text-zinc-500">{ASSET_CLASS_LABEL[asset.assetClass]} · analisis teknikal 1 tahun (harian)</p>
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat riwayat harga…</p>}>
        <Analysis symbol={asset.symbol} periodsPerYear={asset.assetClass === "crypto" ? 365 : 252} />
      </Suspense>
      <p className="mt-8 text-xs text-zinc-500">
        Indikator menggambarkan data masa lalu dan bukan nasihat keuangan. Hasil masa lalu tidak menjamin hasil di masa depan.
      </p>
    </main>
  );
}

async function Analysis({ symbol, periodsPerYear }: { symbol: string; periodsPerYear: number }) {
  const h = await getHistory(symbol);
  if (!h || h.error || h.closes.length < 30) {
    return <p className="text-sm text-zinc-500">Riwayat harga tidak tersedia saat ini{h?.error ? ` (${h.error})` : ""}. Coba lagi nanti.</p>;
  }
  const s = analysisSeries(h.closes);
  const snap = analysisSnapshot(h.closes, periodsPerYear)!;
  const price = (v: number | null) => (v === null ? "–" : formatPrice(v, h.currency));
  const stats: [string, string][] = [
    ["Harga terakhir", price(snap.lastClose)],
    ["SMA20 / SMA50", `${price(snap.sma20)} / ${price(snap.sma50)}`],
    ["EMA20", price(snap.ema20)],
    ["RSI(14)", snap.rsi14 === null ? "–" : snap.rsi14.toFixed(1)],
    ["Volatilitas tahunan", snap.volatility === null ? "–" : formatPct(snap.volatility, 1).replace("+", "")],
    ["Max drawdown 1 thn", formatPct(snap.maxDrawdown, 1)],
  ];
  return (
    <div>
      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
            <dt className="text-xs text-zinc-500">{k}</dt>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="mb-6 list-disc pl-5 text-sm">
        {snap.notes.map((n) => <li key={n}>{n}</li>)}
      </ul>
      <LineChart
        title="Harga, SMA & EMA"
        dates={h.dates}
        format={(v) => price(v)}
        lines={[
          { label: "Harga", values: h.closes, color: "#2563eb" },
          { label: "SMA20", values: s.sma20, color: "#f59e0b" },
          { label: "SMA50", values: s.sma50, color: "#10b981" },
          { label: "EMA20", values: s.ema20, color: "#a855f7", dashed: true },
        ]}
      />
      <LineChart title="RSI (14)" dates={h.dates} height={140} yMin={0} yMax={100} guides={[30, 70]} format={(v) => v.toFixed(0)}
        lines={[{ label: "RSI", values: s.rsi14, color: "#2563eb" }]} />
      <LineChart title="MACD (12, 26, 9)" dates={h.dates} height={140} guides={[0]}
        lines={[
          { label: "MACD", values: s.macd, color: "#2563eb" },
          { label: "Sinyal", values: s.macdSignal, color: "#f59e0b" },
        ]} />
      <LineChart title="Drawdown dari puncak" dates={h.dates} height={140} yMax={0} format={(v) => formatPct(v, 0)}
        lines={[{ label: "Drawdown", values: s.drawdown, color: "#dc2626" }]} />
      <Backtests closes={h.closes} dates={h.dates} periodsPerYear={periodsPerYear} />
      <MonteCarlo closes={h.closes} periodsPerYear={periodsPerYear} />
    </div>
  );
}

const STRATEGY_COLORS: Record<string, string> = { "buy-hold": "#71717a", "sma-20-50": "#2563eb", "rsi-30-55": "#f59e0b" };

function Backtests({ closes, dates, periodsPerYear }: { closes: number[]; dates: string[]; periodsPerYear: number }) {
  const results = backtestAll(closes, periodsPerYear);
  if (results.length === 0) return null;
  const pct = (v: number | null) => (v === null ? "–" : formatPct(v, 1));
  return (
    <section className="mt-10">
      <h2 className="mb-1 text-xl font-semibold">Backtest strategi (1 tahun)</h2>
      <p className="mb-3 text-sm text-zinc-500">
        Strategi sederhana dibandingkan dengan beli &amp; tahan, dengan biaya {formatPct(DEFAULT_FEE, 2).replace("+", "")} per
        transaksi. Sinyal dieksekusi keesokan harinya.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr>
              <th className="py-1 font-normal">Strategi</th>
              <th className="py-1 text-right font-normal">Return</th>
              <th className="py-1 text-right font-normal">CAGR</th>
              <th className="py-1 text-right font-normal">Max DD</th>
              <th className="py-1 text-right font-normal">Transaksi</th>
              <th className="py-1 text-right font-normal">Menang</th>
              <th className="py-1 text-right font-normal">Waktu di pasar</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id} className="border-t border-zinc-200 dark:border-zinc-800" title={r.description}>
                <td className="py-1">
                  {r.name}
                  <div className="text-xs text-zinc-500">{r.description}</div>
                </td>
                <td className={`py-1 text-right tabular-nums ${r.totalReturn >= 0 ? "text-emerald-600" : "text-red-600"}`}>{pct(r.totalReturn)}</td>
                <td className="py-1 text-right tabular-nums">{pct(r.cagr)}</td>
                <td className="py-1 text-right tabular-nums">{pct(r.maxDrawdown)}</td>
                <td className="py-1 text-right tabular-nums">{r.trades}</td>
                <td className="py-1 text-right tabular-nums">{r.winRate === null ? "–" : `${Math.round(r.winRate * 100)}%`}</td>
                <td className="py-1 text-right tabular-nums">{Math.round(r.exposure * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4">
        <LineChart
          title="Pertumbuhan modal (1 = modal awal)"
          dates={dates}
          format={(v) => v.toFixed(2)}
          guides={[1]}
          lines={results.map((r) => ({ label: r.name, values: r.equity, color: STRATEGY_COLORS[r.id] ?? "#000", dashed: r.id === "buy-hold" }))}
        />
      </div>
      <p className="text-xs text-zinc-500">
        Hasil backtest masa lalu tidak menjamin hasil di masa depan dan rentan &quot;terlalu pas&quot; dengan data lama.
      </p>
    </section>
  );
}

function MonteCarlo({ closes, periodsPerYear }: { closes: number[]; periodsPerYear: number }) {
  const month = Math.round(periodsPerYear / 12);
  const horizons = [
    { label: "1 bulan", days: month },
    { label: "3 bulan", days: month * 3 },
    { label: "1 tahun", days: periodsPerYear },
  ];
  const results = horizons.map((h) => ({ ...h, r: monteCarlo(closes, h.days, { simulations: 2000 }) }));
  const fan = results[1].r;
  if (!fan) return null;
  const pct = (v: number) => formatPct(v, 1);
  const days = fan.fan.p50.map((_, i) => `hari ${i}`);
  return (
    <section className="mt-10">
      <h2 className="mb-1 text-xl font-semibold">Monte Carlo: rentang hasil yang mungkin</h2>
      <p className="mb-3 text-sm text-zinc-500">
        2.000 skenario dibuat dengan mengacak ulang return harian 1 tahun terakhir. Ini gambaran rentang risiko dari
        perilaku masa lalu, bukan ramalan.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr>
              <th className="py-1 font-normal">Jangka</th>
              <th className="py-1 text-right font-normal">Skenario buruk (P5)</th>
              <th className="py-1 text-right font-normal">Tengah (median)</th>
              <th className="py-1 text-right font-normal">Skenario baik (P95)</th>
              <th className="py-1 text-right font-normal">Peluang rugi</th>
              <th className="py-1 text-right font-normal">Peluang rugi &gt;20%</th>
            </tr>
          </thead>
          <tbody>
            {results.map(({ label, r }) =>
              r ? (
                <tr key={label} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="py-1">{label}</td>
                  <td className="py-1 text-right tabular-nums text-red-600">{pct(r.p5)}</td>
                  <td className="py-1 text-right tabular-nums">{pct(r.median)}</td>
                  <td className="py-1 text-right tabular-nums text-emerald-600">{pct(r.p95)}</td>
                  <td className="py-1 text-right tabular-nums">{Math.round(r.probLoss * 100)}%</td>
                  <td className="py-1 text-right tabular-nums">{Math.round(r.probBigLoss * 100)}%</td>
                </tr>
              ) : null,
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4">
        <LineChart
          title="Kipas skenario 3 bulan (1 = nilai hari ini)"
          dates={days}
          guides={[1]}
          format={(v) => v.toFixed(2)}
          lines={[
            { label: "P95", values: fan.fan.p95, color: "#10b981", dashed: true },
            { label: "P75", values: fan.fan.p75, color: "#6ee7b7" },
            { label: "Median", values: fan.fan.p50, color: "#2563eb" },
            { label: "P25", values: fan.fan.p25, color: "#fca5a5" },
            { label: "P5", values: fan.fan.p5, color: "#dc2626", dashed: true },
          ]}
        />
      </div>
      <p className="text-xs text-zinc-500">
        Pasar bisa bergerak di luar rentang ini (kejadian ekstrem jarang muncul di data 1 tahun). Hasil masa lalu tidak
        menjamin hasil di masa depan.
      </p>
    </section>
  );
}
