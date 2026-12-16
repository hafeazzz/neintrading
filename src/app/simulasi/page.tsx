import Link from "next/link";
import { Suspense } from "react";
import { LineChart } from "@/components/line-chart";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { formatIDR, formatPct } from "@/lib/format";
import { getHistory, getUsdIdrHistory } from "@/lib/prices/cached";
import { ApplySavedSettings } from "./apply-saved-settings";
import { DEFAULT_LOSS_TOLERANCE, DEFAULT_MONTHLY_IDR, parseDcaParams, simulateDca } from "@/lib/simulation/dca";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function SimulationPage({ searchParams }: PageProps<"/simulasi">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">← Kembali</Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Simulator DCA</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Bagaimana hasilnya jika kamu membeli rutin setiap bulan selama 1 tahun terakhir? Hanya simulasi pada data
        masa lalu, tidak ada order yang dibuat.
      </p>
      <Suspense fallback={<p className="text-sm text-zinc-500">Menyiapkan simulasi…</p>}>
        <Simulation searchParams={searchParams as SearchParams} />
      </Suspense>
      <p className="mt-8 text-xs text-zinc-500">
        Bukan nasihat keuangan. Hasil masa lalu tidak menjamin hasil di masa depan. Biaya transaksi dan pajak belum
        dihitung.
      </p>
    </main>
  );
}

async function Simulation({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const symbolParam = first(sp.symbol);
  const asset = DEFAULT_WATCHLIST.find((a) => a.symbol === symbolParam) ?? DEFAULT_WATCHLIST[0];
  const { monthlyAmount, lossTolerance } = parseDcaParams({ amount: first(sp.amount), tolerance: first(sp.tolerance) });

  const hasParams = first(sp.amount) !== undefined || first(sp.tolerance) !== undefined;
  const form = (
    <form method="get" className="mb-8 grid gap-4 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900">
      <label className="text-sm">
        Aset
        <select name="symbol" defaultValue={asset.symbol} className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700">
          {DEFAULT_WATCHLIST.map((a) => (
            <option key={a.symbol} value={a.symbol}>{a.symbol} — {a.name}</option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Per bulan (Rp)
        <input name="amount" inputMode="numeric" defaultValue={monthlyAmount} placeholder={String(DEFAULT_MONTHLY_IDR)}
          className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700" />
      </label>
      <label className="text-sm">
        Batas rugi (%)
        <input name="tolerance" type="number" min={1} max={90} defaultValue={Math.round(lossTolerance * 100)}
          placeholder={String(DEFAULT_LOSS_TOLERANCE * 100)}
          className="mt-1 w-full rounded border border-zinc-300 bg-transparent p-2 dark:border-zinc-700" />
      </label>
      <div className="flex items-end">
        <button type="submit" className="w-full rounded bg-zinc-900 p-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">Simulasikan</button>
      </div>
      <ApplySavedSettings hasParams={hasParams} symbol={asset.symbol} />
      <p className="text-xs text-zinc-500 sm:col-span-4">
        Default bisa diubah di <Link href="/pengaturan" className="underline underline-offset-2">Pengaturan</Link> (disimpan di browser ini).
      </p>
    </form>
  );

  const [history, fx] = await Promise.all([getHistory(asset.symbol), asset.currency === "USD" ? getUsdIdrHistory() : null]);
  if (!history || history.error || history.closes.length < 30) {
    return (
      <>
        {form}
        <p className="text-sm text-zinc-500">Riwayat harga tidak tersedia saat ini{history?.error ? ` (${history.error})` : ""}. Coba lagi nanti.</p>
      </>
    );
  }
  const needsFx = asset.currency === "USD";
  const fxOk = !needsFx || (fx !== null && !fx.error && fx.closes.length > 0);
  const fxByDate = needsFx && fxOk ? Object.fromEntries(fx!.dates.map((d, i) => [d, fx!.closes[i]])) : undefined;
  const result = simulateDca({
    dates: history.dates,
    closes: history.closes,
    fxByDate,
    fxFallback: needsFx ? (fxOk ? fx!.closes[0] : 1) : 1,
    monthlyAmount,
    lossTolerance,
  });
  if (!result) return form;

  const breached = result.toleranceBreachedOn !== null;
  const stats: [string, string][] = [
    ["Total disetor", formatIDR(result.invested)],
    ["Nilai akhir", formatIDR(result.value)],
    ["Untung / rugi", `${formatIDR(result.profit)} (${formatPct(result.returnPct, 1)})`],
    ["Kondisi terburuk", `${formatPct(result.worstReturn, 1)}${result.worstReturnDate ? ` (${result.worstReturnDate})` : ""}`],
    ["Max drawdown nilai", formatPct(result.maxDrawdown, 1)],
    ["Jumlah pembelian", `${result.buys.length}×`],
  ];

  return (
    <>
      {form}
      {!fxOk && (
        <p className="mb-4 text-sm text-amber-700">
          Kurs USD/IDR tidak tersedia, jadi hasil dihitung tanpa perubahan kurs (persentase tetap berlaku, nilai Rupiah tidak).
        </p>
      )}
      <div className={`mb-6 rounded-lg border p-4 text-sm ${breached
        ? "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
        : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"}`}>
        {breached
          ? `Melewati batas rugi ${Math.round(lossTolerance * 100)}%: pada ${result.toleranceBreachedOn} kerugian di atas kertas lebih dari batasmu. Pertimbangkan apakah aset ini cocok dengan toleransi risikomu.`
          : `Dalam periode ini kerugian di atas kertas tidak pernah melewati batas rugi ${Math.round(lossTolerance * 100)}%.`}
      </div>
      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
            <dt className="text-xs text-zinc-500">{k}</dt>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <LineChart
        title={`DCA ${asset.symbol}: disetor vs nilai (Rupiah)`}
        dates={result.series.dates}
        format={(v) => formatIDR(v)}
        lines={[
          { label: "Total disetor", values: result.series.invested, color: "#71717a", dashed: true },
          { label: "Nilai portofolio", values: result.series.value, color: "#2563eb" },
        ]}
      />
    </>
  );
}
