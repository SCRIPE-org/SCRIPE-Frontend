import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import "@testing-library/jest-dom/vitest";

const { mockSetLanguage, mockSetTheme, i18nState, themeState } = vi.hoisted(() => ({
  mockSetLanguage: vi.fn(),
  mockSetTheme: vi.fn(),
  i18nState: {
    language: "en" as "en" | "ar",
    direction: "ltr" as "ltr" | "rtl",
  },
  themeState: {
    resolvedTheme: "light" as "light" | "dark",
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/skeleton-poc",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    resolvedTheme: themeState.resolvedTheme,
    setTheme: (next: string) => {
      themeState.resolvedTheme = next === "dark" ? "dark" : "light";
      mockSetTheme(next);
    },
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: i18nState.language,
    direction: i18nState.direction,
    setLanguage: (next: "en" | "ar") => {
      i18nState.language = next;
      i18nState.direction = next === "ar" ? "rtl" : "ltr";
      mockSetLanguage(next);
    },
    t: (key: string) => key,
    registerBothLanguages: vi.fn(),
    markModuleLoaded: vi.fn(),
    isModuleLoaded: () => true,
  }),
}));

vi.mock("@core/ui/chart", () => ({
  CHART_TOKEN_PALETTE: ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))"],
  chartColor: (slot: number) => `hsl(var(--chart-${slot}))`,
  chartPalette: (count: number) =>
    Array.from({ length: count }, (_, i) => `hsl(var(--chart-${i + 1}))`),
  ChartContainer: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div data-testid="mock-chart-container" className={className}>
      {children}
    </div>
  ),
  ChartTooltip: () => null,
  ChartTooltipContent: () => null,
}));

vi.mock("recharts", () => ({
  Area: () => null,
  AreaChart: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="mock-area-chart">{children}</div>
  ),
  Bar: () => null,
  BarChart: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="mock-bar-chart">{children}</div>
  ),
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

import { SkeletonBakeoffView, type BakeoffContenderId } from "@modules/dev-poc/skeleton-bakeoff";

describe("Skeleton Bakeoff 7-Surface Harness", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    i18nState.language = "en";
    i18nState.direction = "ltr";
    themeState.resolvedTheme = "light";
  });

  it("renders SSR markup cleanly across all contenders without runtime errors", () => {
    const contenders: BakeoffContenderId[] = ["a", "b", "c"];
    for (const contender of contenders) {
      const html = renderToString(
        <SkeletonBakeoffView initial={{ contender, surface: "all", state: "initial_loading" }} />,
      );
      expect(html).toContain('<output class="sr-only">');
      expect(html).toContain('aria-busy="true"');
      expect(html).not.toContain("0–0 of 0");
      expect(html).not.toMatch(/data-testid="crm-kanban-region"[^>]*>[^]*?SAR 0/);
      expect(html).not.toContain("skeletonBakeoff.");
    }
  });

  it("mounts all 7 SCRIPE operational surfaces without fake 0 metrics and preserves Radix Tabs in DetailSheet", async () => {
    const { container, rerender } = render(
      <SkeletonBakeoffView
        initial={{ contender: "a", surface: "all", state: "initial_loading", reducedMotion: true }}
      />,
    );

    const harness = container.querySelector("#skeleton-bakeoff-harness");
    expect(harness).toHaveAttribute("dir", "ltr");
    expect(harness).toHaveAttribute("data-poc-reduced-motion", "true");

    const surfaceIds = [
      "surface-fls-table",
      "surface-crm-kanban",
      "surface-venue-calendar",
      "surface-dashboard-charts",
      "surface-custom-field-form",
      "surface-detail-sheet",
      "surface-shell-cold-load",
    ];
    for (const id of surfaceIds) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }

    // 7 CRM Kanban stages preserved with zero fabricated "SAR 0" column sums
    const kanban = screen.getByTestId("surface-crm-kanban");
    expect(kanban.querySelectorAll('[data-testid^="kanban-stage-"]').length).toBe(7);
    expect(screen.getByTestId("crm-kanban-region").textContent).not.toContain("SAR 0");

    // 8 visible table columns preserved cleanly without fake pagination counts
    const flsTable = screen.getByTestId("surface-fls-table");
    expect(flsTable.textContent).not.toContain("0–0 of 0");

    // Surface 6 keeps Radix <Tabs> interactive even while initial_loading is active
    const customTab = screen.getByRole("tab", { name: "Custom Fields" });
    fireEvent.mouseDown(customTab);
    fireEvent.click(customTab);
    expect(customTab).toHaveAttribute("aria-selected", "true");

    // Live DetailSheet portal opens during loading without crashing context
    fireEvent.click(screen.getByTestId("open-detail-sheet-btn"));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(screen.getByRole("dialog")).toHaveAttribute("dir", "ltr");

    // Switching to Arabic updates RTL direction and localized chrome without raw keys
    fireEvent.click(screen.getByTestId("toggle-dir-btn"));
    rerender(
      <SkeletonBakeoffView
        initial={{ contender: "a", surface: "all", state: "initial_loading", reducedMotion: true }}
      />,
    );
    expect(container.querySelector("#skeleton-bakeoff-harness")).toHaveAttribute("dir", "rtl");
    expect(screen.getByTestId("surface-fls-table").textContent).toContain("جدول العقود");
  });

  it("handles ready, background_refresh, confirmed_empty, and error lifecycle states distinctly", () => {
    const readyRender = render(
      <SkeletonBakeoffView initial={{ contender: "a", surface: "all", state: "ready" }} />,
    );
    expect(readyRender.container.querySelectorAll("[data-poc-skeleton]").length).toBe(0);
    expect(screen.getByTestId("surface-fls-table").textContent).toContain("1–6 of 48");
    expect(screen.getByTestId("surface-crm-kanban").textContent).toContain("SAR 185,000");
    readyRender.unmount();

    const refreshRender = render(
      <SkeletonBakeoffView
        initial={{ contender: "a", surface: "all", state: "background_refresh" }}
      />,
    );
    const refreshHairlines = screen.getAllByTestId("background-refresh-hairline");
    expect(refreshHairlines.length).toBeGreaterThanOrEqual(7);
    expect(refreshHairlines[0]?.querySelector("div")).toBeNull();
    expect(refreshHairlines[0]?.querySelector("p")).toBeNull();
    expect(screen.getByTestId("surface-fls-table").textContent).toContain("1–6 of 48");
    refreshRender.unmount();

    const emptyRender = render(
      <SkeletonBakeoffView
        initial={{ contender: "a", surface: "all", state: "confirmed_empty" }}
      />,
    );
    expect(emptyRender.container.querySelectorAll("[data-poc-skeleton]").length).toBe(0);
    expect(screen.getByTestId("surface-fls-table").textContent).toContain(
      "No contracts match current filters",
    );
    emptyRender.unmount();

    const errorRender = render(
      <SkeletonBakeoffView initial={{ contender: "a", surface: "all", state: "error" }} />,
    );
    expect(screen.getByTestId("surface-fls-table").textContent).toContain(
      "Unable to load contracts",
    );
    errorRender.unmount();
  });
});
