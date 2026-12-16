/** Risk-adjusted performance metrics on daily closes (risk-free rate assumed 0 unless given). */
import { maxDrawdown, returns } from "./indicators";

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** Annualized Sharpe ratio: mean excess daily return / stdev × sqrt(periodsPerYear). */
export function sharpe(closes: number[], periodsPerYear: number, riskFreeAnnual = 0): number | null {
  const r = returns(closes);
  if (r.length < 2) return null;
  const rf = riskFreeAnnual / periodsPerYear;
  const ex = r.map((x) => x - rf);
  const m = mean(ex);
  const sd = Math.sqrt(ex.reduce((a, b) => a + (b - m) ** 2, 0) / (ex.length - 1));
  return sd > 0 ? (m / sd) * Math.sqrt(periodsPerYear) : null;
}

/** Annualized Sortino ratio: like Sharpe but only penalizes downside (target 0). */
export function sortino(closes: number[], periodsPerYear: number, riskFreeAnnual = 0): number | null {
  const r = returns(closes);
  if (r.length < 2) return null;
  const rf = riskFreeAnnual / periodsPerYear;
  const ex = r.map((x) => x - rf);
  const downside = Math.sqrt(ex.reduce((a, b) => a + Math.min(b, 0) ** 2, 0) / ex.length);
  return downside > 0 ? (mean(ex) / downside) * Math.sqrt(periodsPerYear) : null;
}

/** Compound annual growth rate; null for periods shorter than ~3 months. */
export function cagr(closes: number[], periodsPerYear: number): number | null {
  if (closes.length < 2 || closes[0] <= 0) return null;
  const years = (closes.length - 1) / periodsPerYear;
  if (years < 0.25) return null;
  return (closes[closes.length - 1] / closes[0]) ** (1 / years) - 1;
}

export interface PerformanceMetrics {
  totalReturn: number;
  cagr: number | null;
  sharpe: number | null;
  sortino: number | null;
  maxDrawdown: number;
}

export function performance(closes: number[], periodsPerYear: number): PerformanceMetrics | null {
  if (closes.length < 30) return null;
  return {
    totalReturn: closes[closes.length - 1] / closes[0] - 1,
    cagr: cagr(closes, periodsPerYear),
    sharpe: sharpe(closes, periodsPerYear),
    sortino: sortino(closes, periodsPerYear),
    maxDrawdown: maxDrawdown(closes),
  };
}
