import { describe, expect, it } from "vitest";
import { annualizedVolatility, drawdownSeries, ema, last, macd, maxDrawdown, returns, rsi, sma } from "@/lib/analysis/indicators";

describe("sma / ema", () => {
  it("computes a simple moving average", () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
  it("seeds EMA with the SMA and follows the k-weight", () => {
    const e = ema([1, 2, 3, 4], 3);
    expect(e.slice(0, 2)).toEqual([null, null]);
    expect(e[2]).toBe(2);
    expect(e[3]).toBeCloseTo(4 * 0.5 + 2 * 0.5);
  });
  it("returns all nulls when there is not enough data", () => {
    expect(ema([1, 2], 5)).toEqual([null, null]);
  });
});

describe("rsi", () => {
  it("is 100 for a steadily rising series and 0 for a falling one", () => {
    const up = Array.from({ length: 30 }, (_, i) => 100 + i);
    expect(last(rsi(up))).toBe(100);
    expect(last(rsi([...up].reverse()))).toBe(0);
  });
  it("stays in 0..100", () => {
    const zig = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i) * 5);
    for (const v of rsi(zig)) {
      if (v === null) continue;
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
});

describe("macd", () => {
  it("is ~0 on a flat series and positive on an uptrend", () => {
    const flat = new Array(60).fill(50);
    expect(last(macd(flat).macd)).toBeCloseTo(0);
    const up = Array.from({ length: 60 }, (_, i) => 50 + i);
    const m = macd(up);
    expect(last(m.macd)!).toBeGreaterThan(0);
    expect(last(m.histogram)).not.toBeNull();
  });
});

describe("risk measures", () => {
  it("computes returns and zero volatility on a constant series", () => {
    expect(returns([100, 110, 99])).toEqual([0.10000000000000009, -0.09999999999999998]);
    expect(annualizedVolatility([5, 5, 5, 5], 252)).toBe(0);
    expect(annualizedVolatility([5], 252)).toBeNull();
  });
  it("finds the worst drawdown", () => {
    expect(drawdownSeries([100, 120, 90, 130])).toEqual([0, 0, -0.25, 0]);
    expect(maxDrawdown([100, 120, 90, 130, 65])).toBe(-0.5);
    expect(maxDrawdown([])).toBe(0);
  });
});

import { analysisSnapshot } from "@/lib/analysis/summary";

describe("analysisSnapshot", () => {
  it("describes an uptrend", () => {
    const up = Array.from({ length: 120 }, (_, i) => 100 + i + Math.sin(i) * 2);
    const s = analysisSnapshot(up, 252)!;
    expect(s.lastClose).toBe(up[up.length - 1]);
    expect(s.sma20!).toBeGreaterThan(s.sma50!);
    expect(s.notes[0]).toContain("naik");
    expect(s.volatility!).toBeGreaterThan(0);
  });
  it("returns null with too little data", () => {
    expect(analysisSnapshot([100], 252)).toBeNull();
  });
});
