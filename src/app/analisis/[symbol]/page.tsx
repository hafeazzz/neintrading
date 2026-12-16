import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LineChart } from "@/components/line-chart";
import { ASSET_CLASS_LABEL, DEFAULT_WATCHLIST } from "@/lib/assets";
import { analysisSeries, analysisSnapshot } from "@/lib/analysis/summary";
import { formatPct } from "@/lib/format";
import { getHistory } from "@/lib/prices/cached";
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
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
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
    </div>
  );
}
