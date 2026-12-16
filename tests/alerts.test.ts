import { describe, expect, it } from "vitest";
import {
  ALERTS_KEY, describeAlert, evaluateAlerts, loadAlerts, newAlert, rearm, saveAlerts, validateAlerts, type Alert,
} from "@/lib/alerts/alerts";
import type { StorageLike } from "@/lib/settings/settings";

const now = new Date("2026-12-16T05:00:00Z");
const mk = (symbol: string, kind: Alert["kind"], threshold: number) => newAlert(symbol, kind, threshold, now, () => 0.5)!;
const snap = {
  BTC: { price: 100_000, currency: "USD", rsi: 75 },
  "BBCA.JK": { price: 9_000, currency: "IDR", rsi: 28 },
  ETH: { price: null, currency: "USD", rsi: null },
};

function memoryStorage(): StorageLike {
  const d: Record<string, string> = {};
  return { getItem: (k) => d[k] ?? null, setItem: (k, v) => void (d[k] = v), removeItem: (k) => void delete d[k] };
}

describe("newAlert / validateAlerts", () => {
  it("creates valid alerts and rejects bad ones", () => {
    expect(mk("BTC", "price-above", 95_000).symbol).toBe("BTC");
    expect(newAlert("DOGE", "price-above", 1, now)).toBeNull();
    expect(newAlert("BTC", "rsi-above", 150, now)).toBeNull();
    expect(newAlert("BTC", "price-below", -5, now)).toBeNull();
  });
  it("drops invalid, duplicate and injected entries", () => {
    const good = mk("BTC", "price-above", 1);
    expect(validateAlerts([good, good, { ...good, id: "<script>" }, { ...good, id: "x2", kind: "buy" }, "junk"])).toEqual([good]);
    expect(validateAlerts("nope")).toEqual([]);
  });
});

describe("evaluateAlerts", () => {
  it("fires price and RSI alerts once and records the value", () => {
    const list = [
      mk("BTC", "price-above", 95_000),
      mk("BTC", "price-below", 50_000),
      mk("BBCA.JK", "rsi-below", 30),
      mk("BTC", "rsi-above", 80),
    ].map((a, i) => ({ ...a, id: `a${i}` }));
    const r = evaluateAlerts(list, snap, now);
    expect(r.fired.map((a) => a.id)).toEqual(["a0", "a2"]);
    expect(r.alerts[0].triggeredValue).toBe(100_000);
    expect(r.alerts[2].triggeredAt).toBe(now.toISOString());
    expect(evaluateAlerts(r.alerts, snap, now).fired).toEqual([]); // doesn't repeat
    expect(evaluateAlerts(rearm(r.alerts, "a0"), snap, now).fired.map((a) => a.id)).toEqual(["a0"]);
  });
  it("never fires on missing data", () => {
    expect(evaluateAlerts([mk("ETH", "price-below", 1_000_000)], snap).fired).toEqual([]);
    expect(evaluateAlerts([mk("AAPL", "price-below", 1_000_000)], snap).fired).toEqual([]);
  });
});

describe("storage", () => {
  it("round-trips and survives corruption", () => {
    const st = memoryStorage();
    const a = mk("BTC", "price-above", 1);
    expect(saveAlerts(st, [a])).toBe(true);
    expect(loadAlerts(st)).toEqual([a]);
    st.setItem(ALERTS_KEY, "{bad");
    expect(loadAlerts(st)).toEqual([]);
    expect(saveAlerts(null, [a])).toBe(false);
  });
  it("describes alerts in Indonesian", () => {
    expect(describeAlert(mk("BBCA.JK", "rsi-below", 30))).toBe("BBCA.JK: RSI(14) di bawah 30");
  });
});

import { buildSnapshot } from "@/lib/alerts/snapshot";
import { DEFAULT_WATCHLIST } from "@/lib/assets";

describe("buildSnapshot", () => {
  it("prefers live quotes, falls back to last close, and computes RSI", () => {
    const btc = DEFAULT_WATCHLIST.find((a) => a.symbol === "BTC")!;
    const bbca = DEFAULT_WATCHLIST.find((a) => a.symbol === "BBCA.JK")!;
    const aapl = DEFAULT_WATCHLIST.find((a) => a.symbol === "AAPL")!;
    const rising = Array.from({ length: 30 }, (_, i) => 100 + i);
    const s = buildSnapshot(
      [btc, bbca, aapl],
      { quotes: [{ symbol: "BTC", priceUsd: 99_000, priceIdr: null, change24h: null }], source: "x", fetchedAt: "", error: null },
      [],
      [
        { symbol: "BTC", dates: [], closes: rising, currency: "USD", error: null },
        { symbol: "BBCA.JK", dates: [], closes: rising, currency: "IDR", error: null },
        null,
      ],
    );
    expect(s.BTC).toEqual({ price: 99_000, currency: "USD", rsi: 100 });
    expect(s["BBCA.JK"].price).toBe(129);
    expect(s.AAPL).toEqual({ price: null, currency: "USD", rsi: null });
  });
});
