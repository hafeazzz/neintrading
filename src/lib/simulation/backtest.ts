/**
 * Backtests of simple long-only strategies vs buy & hold on daily closes. Pure, no I/O.
 * Signals use only data up to day i and act on day i+1's return (no look-ahead).
 * What-if on past data only; never places orders.
 */
import { maxDrawdown, rsi, sma } from "@/lib/analysis/indicators";

export const DEFAULT_FEE = 0.0025; // 0.25% per side, a rough retail broker/exchange cost

export interface BacktestResult {
  id: string;
  name: string;
  description: string;
  totalReturn: number;
  cagr: number | null;
  maxDrawdown: number;
  trades: number; // completed round trips + an open position
  winRate: number | null; // share of round trips that made money
  exposure: number; // share of days invested
  equity: number[]; // growth of 1, aligned with closes
}

/** Positions: 1 = invested at the close of day i, 0 = in cash. */
type Positions = number[];

export function runBacktest(
  closes: number[],
  positions: Positions,
  meta: { id: string; name: string; description: string },
  periodsPerYear: number,
  fee = DEFAULT_FEE,
): BacktestResult {
  const equity: number[] = [1];
  let held = 0;
  let trades = 0;
  let wins = 0;
  let closedTrades = 0;
  let entryEquity = 1;
  let investedDays = 0;
  for (let i = 1; i < closes.length; i++) {
    const prevPos = i >= 2 ? positions[i - 2] ?? 0 : 0;
    const pos = positions[i - 1] ?? 0; // decided at close of i-1
    let e = equity[i - 1];
    if (pos !== prevPos) {
      e *= 1 - fee;
      if (pos === 1) {
        trades++;
        entryEquity = e;
      } else {
        closedTrades++;
        if (e > entryEquity) wins++;
      }
    }
    if (pos === 1) {
      e *= closes[i] / closes[i - 1];
      investedDays++;
    }
    held = pos;
    equity.push(e);
  }
  if (held === 1) {
    closedTrades++;
    if (equity[equity.length - 1] > entryEquity) wins++;
  }
  const total = equity[equity.length - 1] - 1;
  const years = (closes.length - 1) / periodsPerYear;
  return {
    ...meta,
    totalReturn: total,
    cagr: years >= 0.25 && equity[equity.length - 1] > 0 ? equity[equity.length - 1] ** (1 / years) - 1 : null,
    maxDrawdown: maxDrawdown(equity),
    trades,
    winRate: closedTrades ? wins / closedTrades : null,
    exposure: closes.length > 1 ? investedDays / (closes.length - 1) : 0,
    equity,
  };
}

export function buyAndHoldPositions(n: number): Positions {
  return new Array(n).fill(1);
}

export function smaCrossPositions(closes: number[], fast = 20, slow = 50): Positions {
  const f = sma(closes, fast);
  const s = sma(closes, slow);
  return closes.map((_, i) => (f[i] !== null && s[i] !== null && f[i]! > s[i]! ? 1 : 0));
}

/** Buy when RSI < low, sell when RSI > high, otherwise keep the previous position. */
export function rsiReversionPositions(closes: number[], low = 30, high = 55): Positions {
  const r = rsi(closes, 14);
  const out: Positions = [];
  let pos = 0;
  for (let i = 0; i < closes.length; i++) {
    const v = r[i];
    if (v !== null) {
      if (v < low) pos = 1;
      else if (v > high) pos = 0;
    }
    out.push(pos);
  }
  return out;
}

export function backtestAll(closes: number[], periodsPerYear: number, fee = DEFAULT_FEE): BacktestResult[] {
  if (closes.length < 2) return [];
  return [
    runBacktest(closes, buyAndHoldPositions(closes.length), {
      id: "buy-hold", name: "Beli & tahan", description: "Beli di awal, tahan sampai akhir.",
    }, periodsPerYear, fee),
    runBacktest(closes, smaCrossPositions(closes), {
      id: "sma-20-50", name: "SMA 20/50", description: "Pegang aset saat SMA20 di atas SMA50, kas saat di bawah.",
    }, periodsPerYear, fee),
    runBacktest(closes, rsiReversionPositions(closes), {
      id: "rsi-30-55", name: "RSI 30/55", description: "Beli saat RSI(14) di bawah 30, jual saat di atas 55.",
    }, periodsPerYear, fee),
  ];
}
