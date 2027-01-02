import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

const { initMock, setOptionMock, resizeMock, disposeMock, registeredCalls, encodeHtml } =
  vi.hoisted(() => ({
    initMock: vi.fn(),
    setOptionMock: vi.fn(),
    resizeMock: vi.fn(),
    disposeMock: vi.fn(),
    registeredCalls: [] as unknown[][],
    encodeHtml: (raw: string) =>
      raw
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;"),
  }));

vi.mock("echarts/core", () => ({
  use: (...args: unknown[]) => {
    registeredCalls.push(args);
  },
  init: (...args: unknown[]) => initMock(...args),
  format: {
    encodeHTML: encodeHtml,
  },
}));

vi.mock("echarts/charts", () => ({
  BarChart: "BarChart",
  GaugeChart: "GaugeChart",
  LineChart: "LineChart",
  PieChart: "PieChart",
}));

vi.mock("echarts/components", () => ({
  GridComponent: "GridComponent",
  LegendComponent: "LegendComponent",
  TooltipComponent: "TooltipComponent",
}));

vi.mock("echarts/renderers", () => ({
  CanvasRenderer: "CanvasRenderer",
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: vi.fn(),
  }),
}));

vi.mock("@core/hooks/use-effective-reduced-motion", () => ({
  useEffectiveReducedMotion: () => false,
}));

import {
  ScripeBarChart,
  ScripeChartSurface,
  ScripeComposedChart,
  ScripeLineChart,
  ScripePieChart,
  ScripeRadialGauge,
  ScripeRankedBarList,
  ScripeSparkline,
  escapeTooltipHtml,
  observeChartThemeChanges,
  resolveCanvasColor,
  toFiniteOrNull,
  withAlpha,
} from "../index";

describe("css-color-resolver and runtime guards", () => {
  const originalGetComputedStyle = window.getComputedStyle;
  const mockVars: Record<string, string> = {};

  beforeEach(() => {
    Object.keys(mockVars).forEach((k) => delete mockVars[k]);
    window.getComputedStyle = vi.fn(() => ({
      fontFamily: "Inter, sans-serif",
      getPropertyValue: (name: string) => mockVars[name] ?? "",
    })) as unknown as typeof window.getComputedStyle;
  });

  afterEach(() => {
    window.getComputedStyle = originalGetComputedStyle;
  });

  it("resolves hex, keywords, CSS vars, fallbacks, slash alpha, and bare HSL channels", () => {
    mockVars["--chart-1"] = "213 68% 50%";
    mockVars["--chart-hex"] = "#0e7490";
    mockVars["--nested-hsl"] = "hsl(142, 69%, 58%)";
    mockVars["--poison"] = "url(https://evil.example/a.png)";

    expect(resolveCanvasColor("#0e7490")).toBe("#0e7490");
    expect(resolveCanvasColor("transparent")).toBe("transparent");
    expect(resolveCanvasColor("var(--chart-hex)")).toBe("#0e7490");
    expect(resolveCanvasColor("var(--missing, #123456)")).toBe("#123456");
    expect(resolveCanvasColor("hsl(var(--chart-1))")).toBe("hsl(213, 68%, 50%)");
    expect(resolveCanvasColor("hsl(var(--success, 142 76% 36%))")).toBe("hsl(142, 76%, 36%)");
    expect(resolveCanvasColor("hsl(var(--chart-1) / 0.5)")).toBe("hsla(213, 68%, 50%, 0.5)");
    expect(resolveCanvasColor("hsl(var(--nested-hsl))")).toBe("hsl(142, 69%, 58%)");
    expect(resolveCanvasColor("142 76% 36%")).toBe("hsl(142, 76%, 36%)");
    expect(resolveCanvasColor("var(--unresolved)", null, "#abcdef")).toBe("#abcdef");
    expect(resolveCanvasColor("var(--poison)", null, "#abcdef")).toBe("#abcdef");
    expect(resolveCanvasColor("expression(alert(1))", null, "#abcdef")).toBe("#abcdef");
    // Simple sRGB color-mix evaluation so Canvas 2D never silently falls back to #000000
    expect(resolveCanvasColor("color-mix(in srgb, #c6ff00 72%, #4c6200)")).toBe("rgb(164, 211, 0)");
    expect(resolveCanvasColor("color-mix(in srgb, #ffffff 50%, #000000)")).toBe(
      "rgb(128, 128, 128)",
    );
  });

  it("applies clamped alpha to hex, rgb, and hsl color strings", () => {
    expect(withAlpha("#fff", 0.25)).toBe("rgba(255, 255, 255, 0.25)");
    expect(withAlpha("#0e7490", 2)).toBe("rgba(14, 116, 144, 1)");
    expect(withAlpha("rgb(10, 20, 30)", -1)).toBe("rgba(10, 20, 30, 0)");
    expect(withAlpha("hsl(142, 76%, 36%)", 0.4)).toBe("hsla(142, 76%, 36%, 0.4)");
  });

  it("normalizes numbers strictly and escapes tooltip HTML payloads", () => {
    expect(toFiniteOrNull(0)).toBe(0);
    expect(toFiniteOrNull(-42.5)).toBe(-42.5);
    expect(toFiniteOrNull("12.5")).toBe(12.5);
    expect(toFiniteOrNull(null)).toBeNull();
    expect(toFiniteOrNull(undefined)).toBeNull();
    expect(toFiniteOrNull("")).toBeNull();
    expect(toFiniteOrNull(Number.NaN)).toBeNull();
    expect(toFiniteOrNull(Number.POSITIVE_INFINITY)).toBeNull();
    expect(escapeTooltipHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
  });

  it("observes html theme/direction attribute mutations and disconnects cleanly", async () => {
    const onChange = vi.fn();
    const stop = observeChartThemeChanges(onChange);

    document.documentElement.classList.add("dark");
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(1);

    stop();
    document.documentElement.classList.remove("dark");
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("ScripeChartSurface and ECharts Canvas primitives", () => {
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  const originalResizeObserver = globalThis.ResizeObserver;
  let resizeCallback: (() => void) | null = null;
  let widthValue = 400;
  let heightValue = 240;

  beforeEach(() => {
    initMock.mockReset();
    setOptionMock.mockReset();
    resizeMock.mockReset();
    disposeMock.mockReset();
    initMock.mockReturnValue({
      setOption: setOptionMock,
      resize: resizeMock,
      dispose: disposeMock,
    });
    resizeCallback = null;
    widthValue = 400;
    heightValue = 240;

    HTMLCanvasElement.prototype.getContext = vi.fn(
      () => ({}),
    ) as unknown as typeof originalGetContext;

    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => widthValue,
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get: () => heightValue,
    });

    class MockResizeObserver {
      constructor(cb: () => void) {
        resizeCallback = cb;
      }
      observe() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    globalThis.ResizeObserver = originalResizeObserver;
    document.documentElement.classList.remove("dark");
  });

  it("registers CanvasRenderer and skips init when container has zero dimensions", () => {
    expect(registeredCalls).toEqual([
      [
        [
          "CanvasRenderer",
          "LineChart",
          "BarChart",
          "PieChart",
          "GaugeChart",
          "GridComponent",
          "TooltipComponent",
          "LegendComponent",
        ],
      ],
    ]);

    widthValue = 0;
    heightValue = 0;
    render(
      <ScripeLineChart
        ariaLabel="Revenue trend"
        xKey="month"
        data={[{ month: "Jan", revenue: 100 }]}
        series={[{ key: "revenue", label: "Revenue", color: "#0e7490" }]}
      />,
    );

    expect(initMock).not.toHaveBeenCalled();

    widthValue = 320;
    heightValue = 200;
    act(() => {
      resizeCallback?.();
    });

    expect(initMock).toHaveBeenCalledTimes(1);
    expect(initMock).toHaveBeenCalledWith(expect.any(HTMLDivElement), undefined, {
      renderer: "canvas",
    });
    expect(resizeMock).toHaveBeenCalledWith({ width: 320, height: 200 });
  });

  it("updates options on prop/theme changes without recreating canvas and disposes on unmount", async () => {
    const { rerender, unmount } = render(
      <ScripeBarChart
        ariaLabel="Monthly sales"
        xKey="month"
        data={[{ month: "Jan", sales: 0 }]}
        series={[{ key: "sales", label: "Sales", color: "var(--chart-1)" }]}
      />,
    );

    expect(initMock).toHaveBeenCalledTimes(1);
    expect(setOptionMock).toHaveBeenCalledTimes(1);

    rerender(
      <ScripeBarChart
        ariaLabel="Monthly sales"
        xKey="month"
        data={[
          { month: "Jan", sales: 0 },
          { month: "Feb", sales: -15 },
          { month: "Mar", sales: null },
        ]}
        series={[{ key: "sales", label: "Sales", color: "var(--chart-1)" }]}
      />,
    );

    expect(initMock).toHaveBeenCalledTimes(1);
    expect(disposeMock).not.toHaveBeenCalled();
    expect(setOptionMock).toHaveBeenCalledTimes(2);
    const latestOption = setOptionMock.mock.calls[1][0] as {
      series: Array<{ data: Array<number | null> }>;
    };
    expect(latestOption.series[0].data).toEqual([0, -15, null]);

    await act(async () => {
      document.documentElement.classList.add("dark");
      await Promise.resolve();
    });
    expect(initMock).toHaveBeenCalledTimes(1);
    expect(setOptionMock).toHaveBeenCalledTimes(3);

    unmount();
    expect(disposeMock).toHaveBeenCalledTimes(1);
  });

  it("enforces RTL yAxis, reduced motion, escaped BiDi tooltips, and accessible table", () => {
    render(
      <ScripeComposedChart
        ariaLabel="Tenant growth"
        direction="rtl"
        reducedMotion={true}
        xKey="date"
        xColumnLabel="Date"
        data={[{ date: "<img src=x onerror=alert(1)>", total: 120, added: 5 }]}
        series={[
          { key: "added", label: "Added", color: "#2a78d6", type: "bar" },
          { key: "total", label: "Total", color: "#0e7490", type: "area", dashed: true },
        ]}
      />,
    );

    const img = screen.getByRole("img", { name: "Tenant growth" });
    expect(img).toHaveAttribute("data-chart-renderer", "canvas");
    // Canvas host stays LTR so Chromium does not inherit ctx.direction = "rtl"
    expect(img).toHaveAttribute("dir", "ltr");
    expect(img.parentElement?.parentElement).toHaveAttribute("dir", "rtl");

    const option = setOptionMock.mock.calls[0][0] as {
      animation: boolean;
      animationDuration: number;
      grid: {
        containLabel?: boolean;
        outerBoundsMode?: string;
        outerBoundsContain?: string;
      };
      yAxis: { position: string };
      tooltip: {
        renderMode: string;
        confine: boolean;
        transitionDuration: number;
        formatter: (params: unknown) => string;
      };
    };

    expect(option.animation).toBe(false);
    expect(option.animationDuration).toBe(0);
    expect(option.grid.containLabel).toBeUndefined();
    expect(option.grid.outerBoundsMode).toBe("same");
    expect(option.grid.outerBoundsContain).toBe("axisLabel");
    expect(option.yAxis.position).toBe("right");
    expect(option.tooltip.renderMode).toBe("html");
    expect(option.tooltip.confine).toBe(true);
    expect(option.tooltip.transitionDuration).toBe(0);

    const html = option.tooltip.formatter([{ dataIndex: 0, seriesIndex: 0, value: 5 }]);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain('<bdi dir="ltr"');
    expect(html).toContain("\u200E5");

    const table = screen.getByRole("table", { name: "Tenant growth" });
    expect(table).toHaveClass("sr-only");
    expect(screen.getByRole("columnheader", { name: "Date" })).toBeInTheDocument();
  });

  it("localizes ScripePieChart accessible headers and renders centerOverlay", () => {
    render(
      <ScripePieChart
        ariaLabel="Status breakdown"
        data={[
          { name: "Active", value: 8, color: "#0e7490" },
          { name: "Paused", value: 2, color: "#f59e0b" },
        ]}
        centerOverlay={<span data-testid="donut-total">10</span>}
      />,
    );

    expect(screen.getByTestId("donut-total")).toHaveTextContent("10");
    expect(
      screen.getByRole("columnheader", { name: "charts.common.category" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "charts.common.value" })).toBeInTheDocument();
  });

  it("handles loading, empty, error retry, denied, and stale frame states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <ScripeChartSurface ariaLabel="Lifecycle chart" state="loading" buildOption={() => ({})} />,
    );
    expect(screen.queryByRole("img", { name: "Lifecycle chart" })).not.toBeInTheDocument();
    expect(initMock).not.toHaveBeenCalled();

    rerender(
      <ScripeChartSurface
        ariaLabel="Lifecycle chart"
        state="empty"
        emptyTitle="Nothing yet"
        buildOption={() => ({})}
      />,
    );
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();

    rerender(
      <ScripeChartSurface
        ariaLabel="Lifecycle chart"
        state="error"
        errorTitle="Load failed"
        onRetry={onRetry}
        buildOption={() => ({})}
      />,
    );
    expect(screen.getByText("Load failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <ScripeChartSurface ariaLabel="Lifecycle chart" state="denied" buildOption={() => ({})} />,
    );
    expect(screen.queryByRole("img", { name: "Lifecycle chart" })).not.toBeInTheDocument();

    rerender(
      <ScripeChartSurface ariaLabel="Lifecycle chart" state="stale" buildOption={() => ({})} />,
    );
    expect(screen.getByTestId("chart-stale-badge")).toHaveTextContent("common.stale");
    expect(screen.getByRole("img", { name: "Lifecycle chart" })).toBeInTheDocument();
  });

  it("mirrors horizontal RTL bars, scrolls legends, isolates BiDi labels, and centers stale overlays cleanly", () => {
    render(
      <ScripeBarChart
        ariaLabel="Edition revenue"
        direction="rtl"
        orientation="horizontal"
        showLegend
        xKey="edition"
        valueFormatter={(v) => `$${v.toLocaleString("en-US")}`}
        data={[
          { edition: "Pro 2026-12-01+01:00", revenue: 1200 },
          { edition: "العرض الأساسي", revenue: 800 },
        ]}
        series={[{ key: "revenue", label: "Revenue", color: "#0e7490" }]}
      />,
    );

    const barOption = setOptionMock.mock.calls[0][0] as {
      xAxis: { inverse: boolean };
      yAxis: { position: string; axisLabel: { formatter: (v: string) => string } };
      legend: { type: string };
      tooltip: { formatter: (params: unknown) => string };
      series: Array<{ itemStyle: { borderRadius: number[] } }>;
    };
    expect(barOption.xAxis.inverse).toBe(true);
    expect(barOption.yAxis.position).toBe("right");
    expect(barOption.series[0].itemStyle.borderRadius).toEqual([4, 0, 0, 4]);
    expect(barOption.legend.type).toBe("scroll");
    expect(barOption.yAxis.axisLabel.formatter("Q1 2026")).toBe("\u2066Q1 2026\u2069");
    expect(barOption.yAxis.axisLabel.formatter("العرض الأساسي")).toBe("العرض الأساسي");
    expect(barOption.tooltip.formatter([{ dataIndex: 0, seriesIndex: 0, value: 1200 }])).toContain(
      "<bdi>Pro 2026-12-01+01:00</bdi>",
    );

    const timestampCell = screen.getByText("Pro 2026-12-01+01:00");
    expect(timestampCell.tagName).toBe("BDI");
    expect(timestampCell).toHaveAttribute("dir", "ltr");
    const arabicCell = screen.getByText("العرض الأساسي");
    expect(arabicCell.tagName).toBe("BDI");
    expect(arabicCell).toHaveAttribute("dir", "auto");
    expect(screen.getByText("$1,200")).toBeInTheDocument();

    setOptionMock.mockReset();
    render(
      <ScripePieChart
        ariaLabel="Device mix"
        state="stale"
        showLegend
        data={[{ name: "Desktop", value: 10, color: "#0e7490" }]}
        centerOverlay={<span data-testid="stale-donut-center">10</span>}
      />,
    );

    const pieOption = setOptionMock.mock.calls[0][0] as {
      legend: { type: string };
      series: Array<{ center: string[] }>;
    };
    expect(pieOption.legend.type).toBe("scroll");
    expect(pieOption.series[0].center).toEqual(["50%", "44%"]);

    const badge = screen.getByTestId("chart-stale-badge");
    const overlay = screen.getByTestId("stale-donut-center").parentElement;
    const innerHost = screen.getByRole("img", { name: "Device mix" }).parentElement;
    expect(innerHost).toHaveClass("relative");
    expect(overlay?.parentElement).toBe(innerHost);
    expect(badge.parentElement).not.toBe(innerHost);
  });

  it("renders compact ScripeSparkline without axes, keeps height-matched skeleton, and draws empty baseline", () => {
    const { rerender } = render(
      <ScripeSparkline
        ariaLabel="30d request trend"
        values={[10, null, 25, 40]}
        labels={["D1", "D2", "D3", "D4"]}
        periodColumnLabel="اليوم"
        valueColumnLabel="الطلبات"
        variant="area"
        tone="accent"
        height={36}
        testId="kpi-spark"
      />,
    );

    expect(screen.getByRole("columnheader", { name: "اليوم" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "الطلبات" })).toBeInTheDocument();

    const opt = setOptionMock.mock.calls[0][0] as {
      xAxis: { show: boolean };
      yAxis: { show: boolean };
      series: Array<{ type: string; data: Array<number | null>; areaStyle?: unknown }>;
    };
    expect(opt.xAxis.show).toBe(false);
    expect(opt.yAxis.show).toBe(false);
    expect(opt.series[0].type).toBe("line");
    expect(opt.series[0].data).toEqual([10, null, 25, 40]);
    expect(opt.series[0].areaStyle).toBeDefined();

    rerender(
      <ScripeSparkline ariaLabel="30d request trend" values={[]} height={36} testId="kpi-spark" />,
    );
    expect(screen.getByTestId("kpi-spark")).toHaveStyle({ height: "36px" });

    rerender(
      <ScripeSparkline
        ariaLabel="30d request trend"
        values={[10, 20]}
        isLoading
        height={40}
        testId="kpi-spark"
      />,
    );
    expect(screen.getByTestId("kpi-spark-skeleton")).toHaveStyle({ height: "40px" });
  });

  it("renders ScripeRadialGauge with GaugeChart Canvas arc and DOM center overlay", () => {
    render(
      <ScripeRadialGauge
        ariaLabel="Security posture score"
        value={85}
        max={100}
        tone="success"
        centerValue="85"
        centerLabel="Strong"
        valueColumnLabel="Posture"
      />,
    );

    const opt = setOptionMock.mock.calls[0][0] as {
      series: Array<{ type: string; data: Array<{ value: number }>; progress: { show: boolean } }>;
    };
    expect(opt.series[0].type).toBe("gauge");
    expect(opt.series[0].data[0].value).toBe(85);
    expect(opt.series[0].progress.show).toBe(true);
    expect(screen.getByText("85")).toBeInTheDocument();
    expect(screen.getByText("Strong")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Posture" })).toBeInTheDocument();
  });

  it("renders ScripeRankedBarList with safe links, RTL scaleX bars, loading and empty states", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <ScripeRankedBarList
        ariaLabel="Top API keys"
        showRank
        items={[
          {
            id: "1",
            label: "Production Mobile",
            subtitle: "mobile_app",
            value: 500,
            formattedValue: "500",
            shareLabel: "50%",
            onClick,
          },
          {
            id: "2",
            label: "Safe Link Key",
            value: 250,
            href: "/integrations/apikeys/2",
          },
          {
            id: "3",
            label: "Blocked Link Key",
            value: 100,
            href: ["java", "script:alert(1)"].join(""),
          },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Production Mobile/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: /Safe Link Key/ })).toHaveAttribute(
      "href",
      "/integrations/apikeys/2",
    );
    expect(screen.queryByRole("link", { name: /Blocked Link Key/ })).not.toBeInTheDocument();

    rerender(<ScripeRankedBarList items={[]} emptyMessage="No usage yet" testId="ranked" />);
    expect(screen.getByTestId("ranked-empty")).toHaveTextContent("No usage yet");

    rerender(<ScripeRankedBarList items={[]} isLoading skeletonRows={3} testId="ranked" />);
    expect(screen.getByTestId("ranked-loading")).toBeInTheDocument();
  });
});
