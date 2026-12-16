import { HiddenNote, WatchlistOnly } from "@/components/watchlist-only";
import type { AssetClass } from "@/lib/assets";
import { formatIDR, formatPct, formatWIB } from "@/lib/format";
import { getIdxStockPrices, getUsStockPrices } from "@/lib/prices/cached";

/** Format a price in its own currency: Rupiah for IDX, otherwise the currency code. */
export function formatPrice(price: number, currency: string): string {
  if (currency === "IDR") return formatIDR(price);
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(price);
}

const LOADERS: Partial<Record<AssetClass, () => ReturnType<typeof getUsStockPrices>>> = {
  "us-stock": getUsStockPrices,
  "idx-stock": getIdxStockPrices,
};

export async function StockPrices({ assetClass, label }: { assetClass: "us-stock" | "idx-stock"; label: string }) {
  const result = await LOADERS[assetClass]!();
  if (result.error || result.quotes.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Data harga {label} tidak tersedia saat ini{result.error ? ` (${result.error})` : ""}. Coba lagi nanti.
      </p>
    );
  }
  return (
    <div>
      <div className="overflow-x-auto"><table className="w-full min-w-[22rem] text-sm">
        <thead className="text-left text-zinc-500">
          <tr>
            <th className="py-1 font-normal">Saham</th>
            <th className="py-1 text-right font-normal">Harga</th>
            <th className="py-1 text-right font-normal">vs penutupan sebelumnya</th>
          </tr>
        </thead>
        <tbody>
          {result.quotes.map((q) => (
            <WatchlistOnly key={q.symbol} symbol={q.symbol}><tr className="border-t border-zinc-200 dark:border-zinc-800">
              <td className="py-1 font-mono">{q.symbol}</td>
              <td className="py-1 text-right tabular-nums">{formatPrice(q.price, q.currency)}</td>
              <td
                className={`py-1 text-right tabular-nums ${
                  (q.changePct ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {q.changePct === null ? "–" : formatPct(q.changePct)}
              </td>
            </tr></WatchlistOnly>
          ))}
        </tbody>
      </table></div>
      <HiddenNote symbols={result.quotes.map((q) => q.symbol)} />
      {result.failed.length > 0 && (
        <p className="mt-2 text-xs text-amber-700">Gagal dimuat: {result.failed.join(", ")}</p>
      )}
      <p className="mt-2 text-xs text-zinc-500">
        Sumber: {result.source} (data publik gratis, bisa tertunda) · diperbarui {formatWIB(new Date(result.fetchedAt))}
      </p>
    </div>
  );
}
