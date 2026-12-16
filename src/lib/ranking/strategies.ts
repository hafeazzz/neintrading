/**
 * Rank strategy backtests (buy & hold, SMA 20/50, RSI 30/55) across assets with the same
 * risk-adjusted score as assets. Describes past backtests only; not a recommendation.
 */
import { performance } from "@/lib/analysis/metrics";
import { backtestAll, DEFAULT_FEE } from "@/lib/simulation/backtest";
import { rankAssets, type RankedAsset } from "./rank";

export interface StrategyAssetInput {
  symbol: string;
  closes: number[];
  periodsPerYear: number;
}

export interface RankedStrategy extends RankedAsset {
  assetSymbol: string;
  strategyId: string;
  strategyName: string;
  trades: number;
  exposure: number;
}

export function rankStrategies(assets: StrategyAssetInput[], fee = DEFAULT_FEE): RankedStrategy[] {
  const meta = new Map<string, { assetSymbol: string; strategyId: string; strategyName: string; trades: number; exposure: number }>();
  const inputs = assets.flatMap((a) =>
    backtestAll(a.closes, a.periodsPerYear, fee).flatMap((bt) => {
      const metrics = performance(bt.equity, a.periodsPerYear);
      if (!metrics) return [];
      const key = `${a.symbol}|${bt.id}`;
      meta.set(key, { assetSymbol: a.symbol, strategyId: bt.id, strategyName: bt.name, trades: bt.trades, exposure: bt.exposure });
      return [{ symbol: key, name: `${a.symbol} · ${bt.name}`, metrics }];
    }),
  );
  return rankAssets(inputs).map((r) => ({ ...r, ...meta.get(r.symbol)! }));
}

/** Best-ranked strategy for each asset, in overall rank order. */
export function bestStrategyPerAsset(ranked: RankedStrategy[]): RankedStrategy[] {
  const seen = new Set<string>();
  return ranked.filter((r) => (seen.has(r.assetSymbol) ? false : (seen.add(r.assetSymbol), true)));
}
