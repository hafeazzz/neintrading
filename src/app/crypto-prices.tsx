import { HiddenNote, WatchlistOnly } from "@/components/watchlist-only";
import { formatIDR, formatPct, formatWIB } from "@/lib/format";
import { getCryptoPrices } from "@/lib/prices/cached";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export async function CryptoPrices() {
  const result = await getCryptoPrices();
  if (result.error || result.quotes.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Data harga kripto tidak tersedia saat ini{result.error ? ` (${result.error})` : ""}. Coba lagi nanti.
      </p>
    );
  }
  return (
    <div>
      <div className="overflow-x-auto"><table className="w-full min-w-[22rem] text-sm">
        <thead className="text-left text-zinc-500">
          <tr>
            <th className="py-1 font-normal">Aset</th>
            <th className="py-1 text-right font-normal">USD</th>
            <th className="py-1 text-right font-normal">IDR</th>
            <th className="py-1 text-right font-normal">24 jam</th>
          </tr>
        </thead>
        <tbody>
          {result.quotes.map((q) => (
            <WatchlistOnly key={q.symbol} symbol={q.symbol}><tr className="border-t border-zinc-200 dark:border-zinc-800">
              <td className="py-1 font-mono">{q.symbol}</td>
              <td className="py-1 text-right tabular-nums">{usd.format(q.priceUsd)}</td>
              <td className="py-1 text-right tabular-nums">{q.priceIdr === null ? "–" : formatIDR(q.priceIdr)}</td>
              <td
                className={`py-1 text-right tabular-nums ${
                  (q.change24h ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {q.change24h === null ? "–" : formatPct(q.change24h)}
              </td>
            </tr></WatchlistOnly>
          ))}
        </tbody>
      </table></div>
      <HiddenNote symbols={result.quotes.map((q) => q.symbol)} />
      <p className="mt-2 text-xs text-zinc-500">
        Sumber: {result.source} (data publik gratis) · diperbarui {formatWIB(new Date(result.fetchedAt))}
      </p>
    </div>
  );
}
