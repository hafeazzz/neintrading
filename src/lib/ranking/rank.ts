/**
 * Rank assets by risk-adjusted return. Score = average percentile of Sharpe, Sortino, CAGR and
 * max drawdown (smaller drop is better), so no single metric dominates. 0 = worst, 100 = best.
 * Describes the past only; it is not a recommendation.
 */
import type { PerformanceMetrics } from "@/lib/analysis/metrics";

export interface RankInput {
  symbol: string;
  name: string;
  metrics: PerformanceMetrics;
}

export interface RankedAsset extends RankInput {
  rank: number;
  score: number; // 0..100
}

/** Percentile (0..1) of each value among the group; null values get 0. Ties share the average. */
export function percentiles(values: (number | null)[]): number[] {
  const n = values.length;
  if (n <= 1) return values.map((v) => (v === null ? 0 : 1));
  return values.map((v) => {
    if (v === null) return 0;
    let below = 0;
    let equal = 0;
    for (const w of values) {
      if (w === null || w < v) below++;
      else if (w === v) equal++;
    }
    return (below + (equal - 1) / 2) / (n - 1);
  });
}

export function rankAssets(inputs: RankInput[]): RankedAsset[] {
  const parts = [
    percentiles(inputs.map((i) => i.metrics.sharpe)),
    percentiles(inputs.map((i) => i.metrics.sortino)),
    percentiles(inputs.map((i) => i.metrics.cagr)),
    percentiles(inputs.map((i) => i.metrics.maxDrawdown)), // less negative = higher = better
  ];
  return inputs
    .map((input, idx) => ({ ...input, score: (parts.reduce((s, p) => s + p[idx], 0) / parts.length) * 100 }))
    .sort((a, b) => b.score - a.score || (b.metrics.sharpe ?? -Infinity) - (a.metrics.sharpe ?? -Infinity))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}
