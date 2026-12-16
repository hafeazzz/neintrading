/**
 * Monte Carlo by bootstrapping historical daily returns. Pure and deterministic (seeded RNG).
 * Shows a range of possible outcomes from past behaviour; it is not a forecast.
 */
import { returns } from "@/lib/analysis/indicators";

/** Small fast seeded PRNG (mulberry32), returns [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export interface MonteCarloResult {
  horizonDays: number;
  simulations: number;
  expectedReturn: number;
  median: number;
  p5: number;
  p95: number;
  probLoss: number;
  /** Probability the end result is a loss worse than `lossThreshold`. */
  probBigLoss: number;
  lossThreshold: number;
  /** Per-day percentiles of growth of 1 (index 0 = today = 1). */
  fan: { p5: number[]; p25: number[]; p50: number[]; p75: number[]; p95: number[] };
}

export function monteCarlo(
  closes: number[],
  horizonDays: number,
  { simulations = 2000, seed = 42, lossThreshold = 0.2, lookback = 504 } = {},
): MonteCarloResult | null {
  const r = returns(closes.slice(-lookback - 1)).filter((x) => Number.isFinite(x));
  if (r.length < 20 || horizonDays < 1 || simulations < 1) return null;
  const rand = mulberry32(seed);
  const paths: Float64Array[] = [];
  for (let s = 0; s < simulations; s++) {
    const path = new Float64Array(horizonDays + 1);
    path[0] = 1;
    for (let d = 1; d <= horizonDays; d++) path[d] = path[d - 1] * (1 + r[Math.floor(rand() * r.length)]);
    paths.push(path);
  }
  const finals = paths.map((p) => p[horizonDays] - 1).sort((a, b) => a - b);
  const fan = { p5: [] as number[], p25: [] as number[], p50: [] as number[], p75: [] as number[], p95: [] as number[] };
  const col = new Array<number>(simulations);
  for (let d = 0; d <= horizonDays; d++) {
    for (let s = 0; s < simulations; s++) col[s] = paths[s][d];
    col.sort((a, b) => a - b);
    fan.p5.push(quantile(col, 0.05));
    fan.p25.push(quantile(col, 0.25));
    fan.p50.push(quantile(col, 0.5));
    fan.p75.push(quantile(col, 0.75));
    fan.p95.push(quantile(col, 0.95));
  }
  return {
    horizonDays,
    simulations,
    expectedReturn: finals.reduce((a, b) => a + b, 0) / finals.length,
    median: quantile(finals, 0.5),
    p5: quantile(finals, 0.05),
    p95: quantile(finals, 0.95),
    probLoss: finals.filter((x) => x < 0).length / finals.length,
    probBigLoss: finals.filter((x) => x < -lossThreshold).length / finals.length,
    lossThreshold,
    fan,
  };
}
