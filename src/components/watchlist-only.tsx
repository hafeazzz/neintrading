"use client";

import type { ReactNode } from "react";
import { useSettings } from "@/components/use-settings";
import { splitByWatchlist } from "@/lib/settings/settings";

/** Renders children only if `symbol` is in the saved watchlist (all shown before settings load). */
export function WatchlistOnly({ symbol, children }: { symbol: string; children: ReactNode }) {
  const { settings } = useSettings();
  return settings.watchlist.includes(symbol) ? <>{children}</> : null;
}

/** Renders children only if at least one of `symbols` is in the saved watchlist. */
export function WatchlistAny({ symbols, children }: { symbols: string[]; children: ReactNode }) {
  const { settings } = useSettings();
  return splitByWatchlist(settings.watchlist, symbols).shown.length > 0 ? <>{children}</> : null;
}

/** Small note saying how many of `symbols` the watchlist hides. */
export function HiddenNote({ symbols }: { symbols: string[] }) {
  const { settings } = useSettings();
  const { hidden } = splitByWatchlist(settings.watchlist, symbols);
  if (hidden.length === 0) return null;
  return (
    <p className="mt-2 text-xs text-zinc-500">
      Disembunyikan sesuai watchlist: {hidden.join(", ")}.
    </p>
  );
}
