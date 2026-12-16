import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS, SETTINGS_KEY, dcaQuery, loadSettings, resetSettings, saveSettings, validateSettings, type StorageLike,
} from "@/lib/settings/settings";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => void (data[k] = v),
    removeItem: (k) => void delete data[k],
  };
}

describe("validateSettings", () => {
  it("keeps valid values and drops unknown symbols, in watchlist order", () => {
    expect(validateSettings({ monthlyAmount: 2_500_000, lossTolerance: 0.1, watchlist: ["TLKM.JK", "BTC", "DOGE"] })).toEqual({
      monthlyAmount: 2_500_000, lossTolerance: 0.1, watchlist: ["BTC", "TLKM.JK"],
    });
  });
  it("falls back to defaults field by field", () => {
    expect(validateSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(validateSettings({ monthlyAmount: 5, lossTolerance: 2, watchlist: [] })).toEqual(DEFAULT_SETTINGS);
    expect(validateSettings({ monthlyAmount: "1000000", watchlist: "BTC" })).toEqual(DEFAULT_SETTINGS);
  });
});

describe("load / save / reset", () => {
  it("round-trips through storage", () => {
    const st = memoryStorage();
    const saved = saveSettings(st, { monthlyAmount: 750_000, lossTolerance: 0.3, watchlist: ["ETH"] });
    expect(saved).toEqual({ monthlyAmount: 750_000, lossTolerance: 0.3, watchlist: ["ETH"] });
    expect(loadSettings(st)).toEqual(saved);
    resetSettings(st);
    expect(loadSettings(st)).toEqual(DEFAULT_SETTINGS);
  });
  it("survives corrupted JSON, missing storage and storage errors", () => {
    expect(loadSettings(memoryStorage({ [SETTINGS_KEY]: "{oops" }))).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
    const broken: StorageLike = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("full"); }, removeItem: () => {} };
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(saveSettings(broken, DEFAULT_SETTINGS)).toBeNull();
  });
});

describe("dcaQuery", () => {
  it("builds the simulator query string", () => {
    expect(dcaQuery({ ...DEFAULT_SETTINGS, monthlyAmount: 2_000_000, lossTolerance: 0.15 }, "BBCA.JK")).toBe(
      "amount=2000000&tolerance=15&symbol=BBCA.JK",
    );
  });
});
