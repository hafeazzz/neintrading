import { describe, expect, it } from "vitest";
import { monteCarlo, mulberry32, quantile } from "@/lib/simulation/monte-carlo";

const zigzag = Array.from({ length: 200 }, (_, i) => 100 * (1 + 0.001 * i) * (i % 2 ? 1.02 : 0.99));

describe("helpers", () => {
  it("mulberry32 is deterministic and in [0, 1)", () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
  it("quantile interpolates", () => {
    expect(quantile([0, 10], 0.5)).toBe(5);
    expect(quantile([1, 2, 3], 0)).toBe(1);
  });
});

describe("monteCarlo", () => {
  it("orders percentiles and fan bands sensibly", () => {
    const r = monteCarlo(zigzag, 30, { simulations: 500 })!;
    expect(r.p5).toBeLessThanOrEqual(r.median);
    expect(r.median).toBeLessThanOrEqual(r.p95);
    expect(r.probLoss).toBeGreaterThanOrEqual(0);
    expect(r.probLoss).toBeLessThanOrEqual(1);
    expect(r.fan.p50).toHaveLength(31);
    expect(r.fan.p5[0]).toBe(1);
    expect(r.fan.p5[30]).toBeLessThanOrEqual(r.fan.p95[30]);
  });
  it("is reproducible with the same seed", () => {
    expect(monteCarlo(zigzag, 10, { simulations: 200, seed: 1 })!.p5).toBe(monteCarlo(zigzag, 10, { simulations: 200, seed: 1 })!.p5);
  });
  it("never loses on a steadily rising series", () => {
    const up = Array.from({ length: 100 }, (_, i) => 100 * 1.001 ** i);
    const r = monteCarlo(up, 20, { simulations: 200 })!;
    expect(r.probLoss).toBe(0);
    expect(r.median).toBeCloseTo(1.001 ** 20 - 1);
  });
  it("returns null with too little data", () => {
    expect(monteCarlo([1, 2, 3], 10)).toBeNull();
  });
});
