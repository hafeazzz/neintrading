import { describe, expect, it } from "vitest";
import { backtestAll, buyAndHoldPositions, rsiReversionPositions, runBacktest, smaCrossPositions } from "@/lib/simulation/backtest";

const meta = { id: "t", name: "t", description: "" };

describe("runBacktest", () => {
  it("buy & hold without fees matches the price change", () => {
    const closes = [100, 110, 99, 121];
    const r = runBacktest(closes, buyAndHoldPositions(4), meta, 252, 0);
    expect(r.totalReturn).toBeCloseTo(0.21);
    expect(r.equity).toHaveLength(4);
    expect(r.maxDrawdown).toBeCloseTo(-0.1);
    expect(r.trades).toBe(1);
    expect(r.exposure).toBe(1);
  });
  it("charges the fee on entry and exit", () => {
    const r = runBacktest([100, 100, 100], [1, 0, 0], meta, 252, 0.01);
    expect(r.totalReturn).toBeCloseTo(0.99 * 0.99 - 1);
    expect(r.winRate).toBe(0);
  });
  it("acts on the next day (no look-ahead)", () => {
    // Signal on day 1 (the jump day) must not capture the jump itself.
    const r = runBacktest([100, 200, 200], [0, 1, 1], meta, 252, 0);
    expect(r.totalReturn).toBe(0);
  });
  it("stays flat in cash", () => {
    const r = runBacktest([100, 50, 200], [0, 0, 0], meta, 252, 0.01);
    expect(r.totalReturn).toBe(0);
    expect(r.trades).toBe(0);
    expect(r.winRate).toBeNull();
  });
  it("computes CAGR over a full year", () => {
    const closes = Array.from({ length: 253 }, (_, i) => 100 * 1.2 ** (i / 252));
    expect(runBacktest(closes, buyAndHoldPositions(253), meta, 252, 0).cagr).toBeCloseTo(0.2);
  });
});

describe("strategy signals", () => {
  it("SMA cross is invested in an uptrend after warm-up", () => {
    const up = Array.from({ length: 80 }, (_, i) => 100 + i);
    const p = smaCrossPositions(up);
    expect(p[48]).toBe(0);
    expect(p[79]).toBe(1);
  });
  it("RSI reversion buys after a sharp fall", () => {
    const down = Array.from({ length: 40 }, (_, i) => 100 - i);
    expect(rsiReversionPositions(down).at(-1)).toBe(1);
  });
  it("backtestAll returns the three strategies", () => {
    const closes = Array.from({ length: 120 }, (_, i) => 100 + Math.sin(i / 5) * 10 + i * 0.2);
    expect(backtestAll(closes, 252).map((r) => r.id)).toEqual(["buy-hold", "sma-20-50", "rsi-30-55"]);
    expect(backtestAll([1], 252)).toEqual([]);
  });
});
