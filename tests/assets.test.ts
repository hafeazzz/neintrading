import { describe, expect, it } from "vitest";
import { DEFAULT_WATCHLIST, assetsByClass } from "@/lib/assets";

describe("watchlist", () => {
  it("covers crypto, US and IDX stocks with unique symbols", () => {
    const groups = assetsByClass();
    expect(groups.crypto.length).toBeGreaterThan(0);
    expect(groups["us-stock"].length).toBeGreaterThan(0);
    expect(groups["idx-stock"].length).toBeGreaterThan(0);
    const symbols = DEFAULT_WATCHLIST.map((a) => a.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
  });
  it("IDX stocks are priced in IDR with a .JK suffix", () => {
    for (const a of assetsByClass()["idx-stock"]) {
      expect(a.symbol.endsWith(".JK")).toBe(true);
      expect(a.currency).toBe("IDR");
    }
  });
});
