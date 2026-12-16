import { describe, expect, it } from "vitest";
import { DEFAULT_LOSS_TOLERANCE, DEFAULT_MONTHLY_IDR, parseDcaParams, simulateDca } from "@/lib/simulation/dca";

const dates = ["2026-01-02", "2026-01-15", "2026-02-02", "2026-02-20", "2026-03-02", "2026-03-31"];

describe("simulateDca", () => {
  it("buys once per month on the first trading day", () => {
    const r = simulateDca({ dates, closes: [100, 100, 50, 50, 100, 100], monthlyAmount: 1_000_000, lossTolerance: 0.2 })!;
    expect(r.buys.map((b) => b.date)).toEqual(["2026-01-02", "2026-02-02", "2026-03-02"]);
    expect(r.invested).toBe(3_000_000);
    // units: 10000 + 20000 + 10000 = 40000 at price 100 => 4,000,000
    expect(r.value).toBeCloseTo(4_000_000);
    expect(r.returnPct).toBeCloseTo(1 / 3);
  });
  it("flags when the paper loss goes past the loss tolerance", () => {
    const r = simulateDca({ dates, closes: [100, 100, 50, 50, 100, 100], monthlyAmount: 1_000_000, lossTolerance: 0.2 })!;
    // after the Feb buy: invested 2,000,000, value 30000*50 = 1,500,000 => -25%
    expect(r.worstReturn).toBeCloseTo(-0.25);
    expect(r.worstReturnDate).toBe("2026-02-02");
    expect(r.toleranceBreachedOn).toBe("2026-02-02");
    const loose = simulateDca({ dates, closes: [100, 100, 50, 50, 100, 100], monthlyAmount: 1_000_000, lossTolerance: 0.3 })!;
    expect(loose.toleranceBreachedOn).toBeNull();
  });
  it("converts USD prices to Rupiah with the FX rate", () => {
    const r = simulateDca({
      dates: ["2026-01-02", "2026-01-05"],
      closes: [10, 11],
      fxByDate: { "2026-01-02": 16000 },
      monthlyAmount: 1_600_000,
      lossTolerance: 0.2,
    })!;
    expect(r.buys[0].units).toBeCloseTo(10);
    expect(r.value).toBeCloseTo(10 * 11 * 16000); // FX carried forward
  });
  it("rejects bad input", () => {
    expect(simulateDca({ dates: ["a"], closes: [1], monthlyAmount: 1, lossTolerance: 0.2 })).toBeNull();
    expect(simulateDca({ dates, closes: [1, 2], monthlyAmount: 1, lossTolerance: 0.2 })).toBeNull();
  });
});

describe("parseDcaParams", () => {
  it("uses defaults for missing or bad values", () => {
    expect(parseDcaParams({})).toEqual({ monthlyAmount: DEFAULT_MONTHLY_IDR, lossTolerance: DEFAULT_LOSS_TOLERANCE });
    expect(parseDcaParams({ amount: "abc", tolerance: "500" })).toEqual({ monthlyAmount: DEFAULT_MONTHLY_IDR, lossTolerance: DEFAULT_LOSS_TOLERANCE });
  });
  it("reads Rupiah with dots and a percentage", () => {
    expect(parseDcaParams({ amount: "2.500.000", tolerance: "15" })).toEqual({ monthlyAmount: 2_500_000, lossTolerance: 0.15 });
  });
});
