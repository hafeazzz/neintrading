import Link from "next/link";
import { Suspense } from "react";
import { CryptoPrices } from "./crypto-prices";
import { StockPrices } from "./stock-prices";
import { WatchlistCards } from "./watchlist-cards";
import { AssetNews } from "./asset-news";
import { WatchlistAny } from "@/components/watchlist-only";
import { DEFAULT_WATCHLIST, type AssetClass } from "@/lib/assets";

const symbolsOf = (cls: AssetClass) => DEFAULT_WATCHLIST.filter((a) => a.assetClass === cls).map((a) => a.symbol);

const ROADMAP = [
  { step: 1, title: "Setup: Next.js, README, ROADMAP, PROGRESS, tes", done: true },
  { step: 2, title: "Watchlist harga (kripto, saham AS, saham IDX) dari data publik gratis", done: true },
  { step: 3, title: "Ringkasan berita per aset dari RSS gratis (ringkasan AI opsional ditunda)", done: true },
  { step: 4, title: "Analisis: SMA/EMA, RSI, MACD, volatilitas, drawdown + grafik — klik simbol di watchlist", done: true },
  { step: 5, title: "Simulasi: simulator DCA (Rp1.000.000/bulan), backtest, Monte Carlo", done: true },
  { step: 6, title: "Peringkat aset dan strategi berdasarkan return yang disesuaikan risiko", done: true },
  { step: 7, title: "Polesan dashboard (menu, watchlist di semua bagian, tampilan HP), pengaturan tersimpan, alert", done: true },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">neintrading</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Aplikasi riset trading pribadi. Hanya menganalisis dan memberi saran.
        </p>
      </header>

      <div
        role="note"
        className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
      >
        <strong>Bukan nasihat keuangan.</strong> Aplikasi ini tidak pernah menempatkan, mengubah atau
        membatalkan order, dan tidak terhubung ke akun broker atau exchange. Hasil masa lalu dan
        simulasi tidak menjamin hasil di masa depan.
      </div>

      <section className="mb-10">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Watchlist</h2>
          <Link href="/pengaturan" className="text-sm text-zinc-500 underline-offset-2 hover:underline">Atur watchlist &amp; default DCA</Link>
        </div>
        <WatchlistCards />
      </section>

      <WatchlistAny symbols={symbolsOf("crypto")}>
      <section className="mb-10 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-xl font-semibold">Harga kripto</h2>
        <Suspense fallback={<p className="text-sm text-zinc-500">Memuat harga…</p>}>
          <CryptoPrices />
        </Suspense>
      </section>
      </WatchlistAny>

      <WatchlistAny symbols={symbolsOf("us-stock")}>
      <section className="mb-10 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-xl font-semibold">Harga saham AS</h2>
        <Suspense fallback={<p className="text-sm text-zinc-500">Memuat harga…</p>}>
          <StockPrices assetClass="us-stock" label="saham AS" />
        </Suspense>
      </section>
      </WatchlistAny>

      <WatchlistAny symbols={symbolsOf("idx-stock")}>
      <section className="mb-10 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-xl font-semibold">Harga saham IDX</h2>
        <Suspense fallback={<p className="text-sm text-zinc-500">Memuat harga…</p>}>
          <StockPrices assetClass="idx-stock" label="saham IDX" />
        </Suspense>
      </section>
      </WatchlistAny>

      <section className="mb-10 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-xl font-semibold">Berita per aset</h2>
        <Suspense fallback={<p className="text-sm text-zinc-500">Memuat berita…</p>}>
          <AssetNews />
        </Suspense>
      </section>

      <section className="mb-10">
        <h2 className="mb-2 text-xl font-semibold">Alert</h2>
        <p className="text-sm">
          <Link href="/alert" className="underline underline-offset-2">Alert harga &amp; RSI</Link>: dapat pemberitahuan
          saat harga atau RSI melewati batas yang kamu pilih, selama aplikasi terbuka. Disimpan di browser ini saja.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="mb-2 text-xl font-semibold">Peringkat</h2>
        <p className="text-sm">
          <Link href="/peringkat" className="underline underline-offset-2">Peringkat aset</Link>: urutan watchlist
          berdasarkan Sharpe, Sortino, CAGR dan max drawdown setahun terakhir, plus peringkat strategi per aset. Hasil masa lalu tidak menjamin hasil di
          masa depan.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="mb-2 text-xl font-semibold">Simulasi</h2>
        <p className="text-sm">
          <Link href="/simulasi" className="underline underline-offset-2">Simulator DCA</Link>: coba beli rutin tiap bulan
          (default Rp1.000.000) di aset watchlist selama 1 tahun terakhir, dengan batas rugi yang bisa kamu atur. Backtest strategi dan Monte Carlo ada di halaman analisis tiap aset.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Roadmap</h2>
        <ol className="space-y-2 text-sm">
          {ROADMAP.map((r) => (
            <li key={r.step} className="flex gap-2">
              <span aria-hidden>{r.done ? "✅" : "⬜"}</span>
              <span>
                <strong>{r.step}.</strong> {r.title}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
