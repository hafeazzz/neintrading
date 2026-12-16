import { formatPct, formatWIB } from "@/lib/format";
import { getUsStockPrices } from "@/lib/prices/cached";

export async function UsStockPrices() {
  const result = await getUsStockPrices();
  if (result.error || result.quotes.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Data harga saham AS tidak tersedia saat ini{result.error ? ` (${result.error})` : ""}. Coba lagi nanti.
      </p>
    );
  }
  return (
    <div>
      <table className="w-full text-sm">
        <thead className="text-left text-zinc-500">
          <tr>
            <th className="py-1 font-normal">Saham</th>
            <th className="py-1 text-right font-normal">Harga</th>
            <th className="py-1 text-right font-normal">vs penutupan sebelumnya</th>
          </tr>
        </thead>
        <tbody>
          {result.quotes.map((q) => (
            <tr key={q.symbol} className="border-t border-zinc-200 dark:border-zinc-800">
              <td className="py-1 font-mono">{q.symbol}</td>
              <td className="py-1 text-right tabular-nums">
                {new Intl.NumberFormat("en-US", { style: "currency", currency: q.currency }).format(q.price)}
              </td>
              <td
                className={`py-1 text-right tabular-nums ${
                  (q.changePct ?? 0) >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {q.changePct === null ? "–" : formatPct(q.changePct)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {result.failed.length > 0 && (
        <p className="mt-2 text-xs text-amber-700">Gagal dimuat: {result.failed.join(", ")}</p>
      )}
      <p className="mt-2 text-xs text-zinc-500">
        Sumber: {result.source} (data publik gratis, bisa tertunda) · diperbarui {formatWIB(new Date(result.fetchedAt))}
      </p>
    </div>
  );
}
