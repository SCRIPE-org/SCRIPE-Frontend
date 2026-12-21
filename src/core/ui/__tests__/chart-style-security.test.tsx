import React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartStyle, isSafeChartColorValue } from "../chart";

describe("ChartStyle CSS injection hardening", () => {
  it("accepts safe CSS colors, design tokens, and modern color functions", () => {
    const safeValues = [
      "#22c55e",
      "#fff",
      "#0f172acc",
      "var(--nx-accent)",
      "hsl(var(--chart-1))",
      "hsl(var(--chart-2) / 0.5)",
      "rgb(10, 20, 30)",
      "rgba(10, 20, 30, 0.5)",
      "oklch(0.65 0.19 145)",
      "color-mix(in oklch, var(--info) 12%, transparent)",
      "transparent",
      "currentColor",
    ];

    for (const val of safeValues) {
      expect(isSafeChartColorValue(val)).toBe(true);
    }

    const { container } = render(
      <ChartStyle
        id="chart-safe_01"
        config={{
          revenue: { color: "hsl(var(--chart-1))" },
          cost: { theme: { light: "#111827", dark: "oklch(0.9 0.02 240)" } },
        }}
      />,
    );
    const styleEl = container.querySelector("style");
    expect(styleEl).not.toBeNull();
    expect(styleEl?.textContent).toContain('[data-chart="chart-safe_01"]');
    expect(styleEl?.textContent).toContain("--color-revenue: hsl(var(--chart-1));");
    expect(styleEl?.textContent).toContain('.dark [data-chart="chart-safe_01"]');
  });

  it("blocks invalid identifiers and CSS/HTML breakout payloads", () => {
    const maliciousColors = [
      "</style><script>alert(1)</script>",
      "red; } body { display: none",
      "url(https://evil.example/track.png)",
      "@import url('https://evil.example/x.css')",
      "expression(alert(1))",
      ["java", "script:alert(1)"].join(""),
      "\\6aavascript:alert(1)",
      "var(--ok);background:red",
    ];

    for (const val of maliciousColors) {
      expect(isSafeChartColorValue(val)).toBe(false);
    }

    const { container: badId } = render(
      <ChartStyle
        id="a] { } </style><script>alert(1)</script>"
        config={{ a: { color: "#fff" } }}
      />,
    );
    expect(badId.querySelector("style")).toBeNull();

    const { container: badKeyAndColor } = render(
      <ChartStyle
        id="chart-valid"
        config={{
          "evil;color:red": { color: "#fff" },
          validKey: { color: "red; } </style><script>alert(1)</script>" },
        }}
      />,
    );
    expect(badKeyAndColor.querySelector("style")).toBeNull();
  });
});
