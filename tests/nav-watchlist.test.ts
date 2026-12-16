import { describe, expect, it } from "vitest";
import { NAV_LINKS, isActive } from "@/lib/nav";
import { splitByWatchlist } from "@/lib/settings/settings";

describe("isActive", () => {
  it("matches home only on /", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/peringkat", "/")).toBe(false);
  });
  it("matches a section and its subpaths, not lookalikes", () => {
    expect(isActive("/alert", "/alert")).toBe(true);
    expect(isActive("/alert/x", "/alert")).toBe(true);
    expect(isActive("/alerts", "/alert")).toBe(false);
    expect(isActive(null, "/alert")).toBe(false);
  });
  it("has the five menu entries", () => {
    expect(NAV_LINKS.map((l) => l.label)).toEqual(["Beranda", "Peringkat", "Simulasi", "Alert", "Pengaturan"]);
  });
});

describe("splitByWatchlist", () => {
  it("keeps order and lists hidden symbols", () => {
    expect(splitByWatchlist(["BTC", "BBCA.JK"], ["BTC", "ETH", "BBCA.JK", "TLKM.JK"])).toEqual({
      shown: ["BTC", "BBCA.JK"],
      hidden: ["ETH", "TLKM.JK"],
    });
  });
  it("hides everything when nothing matches", () => {
    expect(splitByWatchlist(["BTC"], ["AAPL"])).toEqual({ shown: [], hidden: ["AAPL"] });
  });
});
