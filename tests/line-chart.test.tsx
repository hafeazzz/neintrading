import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LineChart } from "@/components/line-chart";

describe("LineChart", () => {
  it("renders an SVG path, skipping null gaps", () => {
    const html = renderToStaticMarkup(
      <LineChart title="T" dates={["2026-01-01", "2026-01-02", "2026-01-03"]} lines={[{ label: "A", values: [1, null, 3], color: "#000" }]} />,
    );
    expect(html).toContain("<svg");
    expect((html.match(/d="M/g) ?? []).length).toBe(1);
    expect(html).toContain("2026-01-03");
  });
  it("renders nothing without data", () => {
    expect(renderToStaticMarkup(<LineChart title="T" dates={[]} lines={[]} />)).toBe("");
  });
});
