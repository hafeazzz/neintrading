import { describe, expect, it, vi } from "vitest";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { fetchHistory, parseHistory, yahooSymbol } from "@/lib/prices/history";

const btc = DEFAULT_WATCHLIST.find((a) => a.symbol === "BTC")!;
const bbca = DEFAULT_WATCHLIST.find((a) => a.symbol === "BBCA.JK")!;
const body = {
  chart: {
    result: [
      {
        meta: { currency: "IDR" },
        timestamp: [1765756800, 1765843200, 1765929600],
        indicators: { quote: [{ close: [9800, null, 9875] }] },
      },
    ],
  },
};

describe("history", () => {
  it("maps crypto to Yahoo -USD symbols", () => {
    expect(yahooSymbol(btc)).toBe("BTC-USD");
    expect(yahooSymbol(bbca)).toBe("BBCA.JK");
  });
  it("parses closes and skips nulls", () => {
    expect(parseHistory(body)).toEqual({ dates: ["2025-12-15", "2025-12-17"], closes: [9800, 9875], currency: "IDR" });
    expect(parseHistory({ chart: { result: [{}] } })).toBeNull();
    expect(parseHistory("nope")).toBeNull();
  });
  it("fetches with a mock and fails gracefully", async () => {
    const ok = await fetchHistory(bbca, vi.fn().mockResolvedValue(new Response(JSON.stringify(body))));
    expect(ok.error).toBeNull();
    expect(ok.closes).toEqual([9800, 9875]);
    const bad = await fetchHistory(bbca, vi.fn().mockRejectedValue(new Error("offline")));
    expect(bad.closes).toEqual([]);
    expect(bad.error).toContain("offline");
  });
});

import { fetchUsdIdrHistory } from "@/lib/prices/history";

describe("USD/IDR history", () => {
  it("requests the IDR=X symbol", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body)));
    const r = await fetchUsdIdrHistory(fetchMock);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/IDR%3DX?");
    expect(r.symbol).toBe("USDIDR");
  });
});
