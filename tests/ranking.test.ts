import { describe, expect, it } from "vitest";
import { cagr, performance, sharpe, sortino } from "@/lib/analysis/metrics";
import { percentiles, rankAssets, type RankInput } from "@/lib/ranking/rank";

const steady = Array.from({ length: 253 }, (_, i) => 100 * 1.1 ** (i / 252) * (i % 2 ? 1.001 : 0.999));
const wild = Array.from({ length: 253 }, (_, i) => 100 * 1.1 ** (i / 252) * (i % 2 ? 1.05 : 0.95));

describe("metrics", () => {
  it("CAGR of +20% over one year", () => {
    expect(cagr([100, ...new Array(251).fill(110), 120], 252)).toBeCloseTo(0.2);
    expect(cagr([100, 110], 252)).toBeNull();
  });
  it("Sharpe and Sortino prefer the steadier series with the same trend", () => {
    expect(sharpe(steady, 252)!).toBeGreaterThan(sharpe(wild, 252)!);
    expect(sortino(steady, 252)!).toBeGreaterThan(sortino(wild, 252)!);
  });
  it("Sharpe is null when there is no variation", () => {
    expect(sharpe([100, 100, 100], 252)).toBeNull();
    expect(sortino([100, 101, 102], 252)).toBeNull(); // no downside
  });
  it("performance needs at least 30 points", () => {
    expect(performance([1, 2, 3], 252)).toBeNull();
    expect(performance(steady, 252)!.totalReturn).toBeGreaterThan(0);
  });
});

describe("ranking", () => {
  it("computes percentiles with ties and nulls", () => {
    expect(percentiles([1, 2, 3])).toEqual([0, 0.5, 1]);
    expect(percentiles([5, 5])).toEqual([0.5, 0.5]);
    expect(percentiles([null, 1])).toEqual([0, 1]);
  });
  it("ranks the steadier asset first", () => {
    const inputs: RankInput[] = [
      { symbol: "WILD", name: "Wild", metrics: performance(wild, 252)! },
      { symbol: "STEADY", name: "Steady", metrics: performance(steady, 252)! },
    ];
    const ranked = rankAssets(inputs);
    expect(ranked.map((r) => r.symbol)).toEqual(["STEADY", "WILD"]);
    expect(ranked[0].rank).toBe(1);
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });
  it("handles an empty list", () => {
    expect(rankAssets([])).toEqual([]);
  });
});
