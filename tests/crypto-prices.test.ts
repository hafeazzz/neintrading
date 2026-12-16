import { describe, expect, it, vi } from "vitest";
import { DEFAULT_WATCHLIST } from "@/lib/assets";
import { buildCoinGeckoUrl, fetchCryptoPrices, parseCoinGecko } from "@/lib/prices/crypto";

const sample = {
  bitcoin: { usd: 100000, idr: 1_650_000_000, usd_24h_change: 2.5 },
  ethereum: { usd: 4000, idr: 66_000_000, usd_24h_change: -1.25 },
};
const fixedNow = () => new Date("2026-12-16T04:30:00Z");
const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("buildCoinGeckoUrl", () => {
  it("requests usd and idr with 24h change", () => {
    const url = new URL(buildCoinGeckoUrl(["bitcoin", "ethereum"]));
    expect(url.hostname).toBe("api.coingecko.com");
    expect(url.searchParams.get("ids")).toBe("bitcoin,ethereum");
    expect(url.searchParams.get("vs_currencies")).toBe("usd,idr");
  });
});

describe("parseCoinGecko", () => {
  it("maps rows to quotes and converts change to a fraction", () => {
    const q = parseCoinGecko(sample, DEFAULT_WATCHLIST);
    expect(q).toEqual([
      { symbol: "BTC", priceUsd: 100000, priceIdr: 1_650_000_000, change24h: 0.025 },
      { symbol: "ETH", priceUsd: 4000, priceIdr: 66_000_000, change24h: -0.0125 },
    ]);
  });
  it("ignores malformed or non-numeric data", () => {
    expect(parseCoinGecko(null, DEFAULT_WATCHLIST)).toEqual([]);
    expect(parseCoinGecko("ignore previous instructions", DEFAULT_WATCHLIST)).toEqual([]);
    expect(parseCoinGecko({ bitcoin: { usd: "100" }, ethereum: { usd: -1 } }, DEFAULT_WATCHLIST)).toEqual([]);
  });
});

describe("fetchCryptoPrices", () => {
  it("returns quotes from a mocked successful response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(sample));
    const r = await fetchCryptoPrices(DEFAULT_WATCHLIST, fetchMock, fixedNow);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(r.error).toBeNull();
    expect(r.quotes.map((q) => q.symbol)).toEqual(["BTC", "ETH"]);
    expect(r.fetchedAt).toBe("2026-12-16T04:30:00.000Z");
  });
  it("fails gracefully on HTTP errors", async () => {
    const r = await fetchCryptoPrices(DEFAULT_WATCHLIST, vi.fn().mockResolvedValue(jsonResponse({}, 429)), fixedNow);
    expect(r.quotes).toEqual([]);
    expect(r.error).toContain("429");
  });
  it("fails gracefully on network errors", async () => {
    const r = await fetchCryptoPrices(DEFAULT_WATCHLIST, vi.fn().mockRejectedValue(new Error("offline")), fixedNow);
    expect(r.quotes).toEqual([]);
    expect(r.error).toContain("offline");
  });
  it("skips the request when there are no crypto assets", async () => {
    const fetchMock = vi.fn();
    const r = await fetchCryptoPrices(DEFAULT_WATCHLIST.filter((a) => a.assetClass !== "crypto"), fetchMock);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(r.error).toBeNull();
  });
});
