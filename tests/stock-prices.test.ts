import { describe, expect, it, vi } from "vitest";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { buildYahooChartUrl, fetchStockPrices, parseYahooChart } from "@/lib/prices/stocks";

const chart = (price: unknown, prev: unknown, currency: unknown = "USD") => ({
  chart: { result: [{ meta: { regularMarketPrice: price, chartPreviousClose: prev, currency } }] },
});
const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const fixedNow = () => new Date("2026-12-16T04:40:00Z");

describe("buildYahooChartUrl", () => {
  it("encodes the symbol and asks for daily data", () => {
    const url = new URL(buildYahooChartUrl("BBCA.JK"));
    expect(url.hostname).toBe("query1.finance.yahoo.com");
    expect(url.pathname.endsWith("/BBCA.JK")).toBe(true);
    expect(url.searchParams.get("interval")).toBe("1d");
  });
});

describe("parseYahooChart", () => {
  it("reads price, currency and change vs previous close", () => {
    const q = parseYahooChart(chart(110, 100), "AAPL");
    expect(q?.price).toBe(110);
    expect(q?.currency).toBe("USD");
    expect(q?.changePct).toBeCloseTo(0.1);
  });
  it("rejects malformed data", () => {
    expect(parseYahooChart(null, "AAPL")).toBeNull();
    expect(parseYahooChart({ chart: { result: [] } }, "AAPL")).toBeNull();
    expect(parseYahooChart(chart("110", 100), "AAPL")).toBeNull();
    expect(parseYahooChart(chart(0, 100), "AAPL")).toBeNull();
  });
  it("handles a missing previous close and odd currency values", () => {
    const q = parseYahooChart(chart(50, null, "<script>"), "MSFT");
    expect(q?.changePct).toBeNull();
    expect(q?.currency).toBe("USD");
  });
});

describe("fetchStockPrices", () => {
  it("loads every US stock in the watchlist", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(chart(200, 190)));
    const r = await fetchStockPrices(DEFAULT_WATCHLIST, "us-stock", fetchMock, fixedNow);
    expect(r.quotes.map((q) => q.symbol)).toEqual(["AAPL", "MSFT", "NVDA"]);
    expect(r.failed).toEqual([]);
    expect(r.error).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
  it("keeps the good quotes when some symbols fail", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("MSFT")) return jsonResponse({}, 404);
      if (url.includes("NVDA")) throw new Error("timeout");
      return jsonResponse(chart(200, 190));
    });
    const r = await fetchStockPrices(DEFAULT_WATCHLIST, "us-stock", fetchMock, fixedNow);
    expect(r.quotes.map((q) => q.symbol)).toEqual(["AAPL"]);
    expect(r.failed).toEqual(["MSFT", "NVDA"]);
    expect(r.error).toBeNull();
  });
  it("reports an error when everything fails", async () => {
    const r = await fetchStockPrices(DEFAULT_WATCHLIST, "us-stock", vi.fn().mockRejectedValue(new Error("offline")));
    expect(r.quotes).toEqual([]);
    expect(r.error).not.toBeNull();
  });
});

describe("IDX stocks", () => {
  it("loads IDX stocks with their Rupiah prices", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(chart(9875, 9800, "IDR")));
    const r = await fetchStockPrices(DEFAULT_WATCHLIST, "idx-stock", fetchMock, fixedNow);
    expect(r.quotes.map((q) => q.symbol)).toEqual(["BBCA.JK", "BBRI.JK", "TLKM.JK"]);
    expect(r.quotes.every((q) => q.currency === "IDR" && q.price === 9875)).toBe(true);
    for (const [url] of fetchMock.mock.calls) expect(String(url)).toMatch(/\.JK\?/);
  });
});
