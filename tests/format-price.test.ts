import { describe, expect, it } from "vitest";
import { formatPrice } from "@/app/stock-prices";

describe("formatPrice", () => {
  it("uses Rupiah for IDR and the currency symbol otherwise", () => {
    expect(formatPrice(9875, "IDR")).toBe("Rp9.875");
    expect(formatPrice(123.4, "USD")).toBe("$123.40");
  });
});
