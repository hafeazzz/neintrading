"use client";

import Link from "next/link";
import { useSettings } from "@/components/use-settings";
import { ASSET_CLASS_LABEL, DEFAULT_WATCHLIST, assetsByClass, type AssetClass } from "@/lib/assets";

/** Watchlist cards filtered by the browser's saved settings (all assets before settings load). */
export function WatchlistCards() {
  const { settings } = useSettings();
  const groups = assetsByClass(DEFAULT_WATCHLIST.filter((a) => settings.watchlist.includes(a.symbol)));
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {(Object.keys(groups) as AssetClass[]).filter((cls) => groups[cls].length > 0).map((cls) => (
        <div key={cls} className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-2 font-medium">{ASSET_CLASS_LABEL[cls]}</h3>
          <ul className="space-y-1 text-sm">
            {groups[cls].map((a) => (
              <li key={a.symbol}>
                <Link href={`/analisis/${encodeURIComponent(a.symbol)}`} className="font-mono underline-offset-2 hover:underline">
                  {a.symbol}
                </Link>{" "}
                <span className="text-zinc-500">{a.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
