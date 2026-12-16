import { describe, expect, it } from "vitest";
import { bestStrategyPerAsset, rankStrategies } from "@/lib/ranking/strategies";

const trendUp = Array.from({ length: 253 }, (_, i) => 100 * 1.3 ** (i / 252) * (1 + 0.01 * Math.sin(i / 3)));
const choppy = Array.from({ length: 253 }, (_, i) => 100 * (1 + 0.15 * Math.sin(i / 8)));

describe("rankStrategies", () => {
  it("ranks every asset × strategy combination with metadata", () => {
    const r = rankStrategies([
      { symbol: "UP", closes: trendUp, periodsPerYear: 252 },
      { symbol: "CHOP", closes: choppy, periodsPerYear: 252 },
    ]);
    expect(r).toHaveLength(6);
    expect(r.map((x) => x.rank)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new Set(r.map((x) => x.strategyId))).toEqual(new Set(["buy-hold", "sma-20-50", "rsi-30-55"]));
    expect(r[0].score).toBeGreaterThanOrEqual(r[5].score);
    expect(r[0].name).toContain(" · ");
  });
  it("puts a steady uptrend's buy & hold above the choppy asset's buy & hold", () => {
    const r = rankStrategies([
      { symbol: "UP", closes: trendUp, periodsPerYear: 252 },
      { symbol: "CHOP", closes: choppy, periodsPerYear: 252 },
    ]);
    const rankOf = (a: string, s: string) => r.find((x) => x.assetSymbol === a && x.strategyId === s)!.rank;
    expect(rankOf("UP", "buy-hold")).toBeLessThan(rankOf("CHOP", "buy-hold"));
  });
  it("picks one best strategy per asset", () => {
    const best = bestStrategyPerAsset(rankStrategies([
      { symbol: "UP", closes: trendUp, periodsPerYear: 252 },
      { symbol: "CHOP", closes: choppy, periodsPerYear: 252 },
    ]));
    expect(best.map((b) => b.assetSymbol).sort()).toEqual(["CHOP", "UP"]);
  });
  it("skips assets with too little data", () => {
    expect(rankStrategies([{ symbol: "X", closes: [1, 2, 3], periodsPerYear: 252 }])).toEqual([]);
  });
});
