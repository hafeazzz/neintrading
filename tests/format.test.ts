import { describe, expect, it } from "vitest";
import { formatIDR, formatPct, formatWIB } from "@/lib/format";

describe("formatIDR", () => {
  it("formats rupiah with dot thousands separators", () => {
    expect(formatIDR(1_000_000)).toBe("Rp1.000.000");
    expect(formatIDR(0)).toBe("Rp0");
    expect(formatIDR(-2500.6)).toBe("-Rp2.501");
  });
  it("handles non-finite values", () => {
    expect(formatIDR(Number.NaN)).toBe("–");
  });
});

describe("formatPct", () => {
  it("signs and uses a decimal comma", () => {
    expect(formatPct(0.1234)).toBe("+12,34%");
    expect(formatPct(-0.05, 1)).toBe("-5,0%");
    expect(formatPct(0)).toBe("0,00%");
  });
});

describe("formatWIB", () => {
  it("converts UTC to Asia/Jakarta (UTC+7)", () => {
    expect(formatWIB(new Date("2026-12-13T17:30:00Z"))).toBe("2026-12-14 00:30 WIB");
  });
});
