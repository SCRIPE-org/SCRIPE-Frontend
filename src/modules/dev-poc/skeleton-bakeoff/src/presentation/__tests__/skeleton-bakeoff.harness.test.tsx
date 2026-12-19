import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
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

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/skeleton-poc",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/providers/theme-provider", () => ({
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

  afterEach(() => {
    vi.useRealTimers();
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

    // Live DetailSheet portal opens during loading, isolates reduced motion, and skeletonizes all tabs
    const openDrawerBtn = screen.getByTestId("open-detail-sheet-btn");
    fireEvent.click(openDrawerBtn);
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("dir", "ltr");
    expect(dialog.querySelector('[data-poc-reduced-motion="true"]')).toBeInTheDocument();

    const drawerCustomTab = within(dialog).getByRole("tab", { name: "Custom Fields" });
    fireEvent.mouseDown(drawerCustomTab);
    fireEvent.click(drawerCustomTab);
    expect(drawerCustomTab).toHaveAttribute("aria-selected", "true");
    const customPanel = within(dialog).getByRole("tabpanel", { name: "Custom Fields" });
    expect(customPanel.textContent).not.toContain("SA-FED-2026-884");
    expect(customPanel.querySelectorAll("[data-poc-skeleton]").length).toBeGreaterThan(0);

    const drawerTimelineTab = within(dialog).getByRole("tab", { name: "Activity Timeline" });
    fireEvent.mouseDown(drawerTimelineTab);
    fireEvent.click(drawerTimelineTab);
    expect(drawerTimelineTab).toHaveAttribute("aria-selected", "true");
    const timelinePanel = within(dialog).getByRole("tabpanel", { name: "Activity Timeline" });
    expect(timelinePanel.textContent).not.toContain("Enterprise SLA verified");
    expect(timelinePanel.querySelectorAll("[data-poc-skeleton]").length).toBeGreaterThan(0);

    // Closing the live drawer returns focus to the external opener button
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(openDrawerBtn).toHaveFocus();

    // Switching theme and direction stays isolated inside PoC state & portals without mutating global providers
    fireEvent.click(screen.getByTestId("toggle-theme-btn"));
    fireEvent.click(screen.getByTestId("toggle-dir-btn"));
    rerender(
      <SkeletonBakeoffView
        initial={{ contender: "a", surface: "all", state: "initial_loading", reducedMotion: true }}
      />,
    );
    const updatedHarness = container.querySelector("#skeleton-bakeoff-harness");
    expect(updatedHarness).toHaveAttribute("dir", "rtl");
    expect(updatedHarness).toHaveAttribute("data-poc-theme", "dark");
    expect(screen.getByTestId("surface-fls-table").textContent).toContain("جدول العقود");
    expect(mockSetTheme).not.toHaveBeenCalled();
    expect(mockSetLanguage).not.toHaveBeenCalled();

    // Portaled SelectContent inherits preview dark override while opened
    const surfaceSelect = screen.getByTestId("surface-select");
    fireEvent.keyDown(surfaceSelect, { key: "ArrowDown" });
    const listbox = await screen.findByRole("listbox");
    expect(listbox.closest(".dark")).toBeInTheDocument();
    fireEvent.keyDown(listbox, { key: "Escape" });

    // Portaled SheetContent follows preview RTL direction (side="end" resolves to left-0)
    fireEvent.click(screen.getByTestId("open-detail-sheet-btn"));
    const rtlDialog = await screen.findByRole("dialog");
    expect(rtlDialog).toHaveAttribute("dir", "rtl");
    expect(rtlDialog.className).toContain("left-0");
    expect(rtlDialog.className).not.toContain("right-0");
    fireEvent.click(within(rtlDialog).getByRole("button", { name: "إغلاق" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("exposes accessible labels, propagates drawer empty/error states, cancels pending simulation, and counts nested DOM telemetry", async () => {
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    const cancelRafSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    try {
      const { unmount } = render(
        <SkeletonBakeoffView initial={{ contender: "a", surface: "all", state: "ready" }} />,
      );
      expect(screen.getByRole("combobox", { name: "Surface" })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "UI State" })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Density" })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Package Tier" })).toBeInTheDocument();
      unmount();

      // DOM node count includes element descendants (e.g. Candidate C spans and <br> elements)
      const cRender = render(
        <SkeletonBakeoffView
          initial={{ contender: "c", surface: "detail-sheet", state: "initial_loading" }}
        />,
      );
      const skeletonRootCount = cRender.container.querySelectorAll("[data-poc-skeleton]").length;
      const domTelemetryText = screen.getByTestId("telemetry-dom").textContent ?? "";
      const domCountMatch = domTelemetryText.match(/(\d+)/);
      expect(domCountMatch).toBeTruthy();
      expect(Number(domCountMatch?.[1])).toBeGreaterThan(skeletonRootCount);
      cRender.unmount();

      // Live DetailSheet renders confirmed_empty and error states instead of ready content
      const emptyDrawer = render(
        <SkeletonBakeoffView
          initial={{ contender: "a", surface: "detail-sheet", state: "confirmed_empty" }}
        />,
      );
      fireEvent.click(screen.getByTestId("open-detail-sheet-btn"));
      await waitFor(() => {
        expect(screen.getByRole("dialog").textContent).toContain("Record details unavailable");
      });
      expect(screen.getByRole("dialog").textContent).not.toContain("CTR-2026-101");
      emptyDrawer.unmount();

      const errorDrawer = render(
        <SkeletonBakeoffView
          initial={{ contender: "a", surface: "detail-sheet", state: "error" }}
        />,
      );
      fireEvent.click(screen.getByTestId("open-detail-sheet-btn"));
      await waitFor(() => {
        expect(screen.getByRole("dialog").textContent).toContain("Failed to load detail drawer");
      });
      errorDrawer.unmount();

      // Error retry label follows preview-local Arabic toggle instead of global i18n
      const arErrorRender = render(
        <SkeletonBakeoffView initial={{ contender: "a", surface: "fls-table", state: "error" }} />,
      );
      fireEvent.click(screen.getByTestId("toggle-dir-btn"));
      expect(screen.getByRole("button", { name: "إعادة المحاولة" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
      arErrorRender.unmount();

      // Switching inline detail tabs recounts skeleton DOM nodes via stage observer
      const tabTelemetryRender = render(
        <SkeletonBakeoffView
          initial={{ contender: "a", surface: "detail-sheet", state: "initial_loading" }}
        />,
      );
      expect(screen.getByTestId("telemetry-dom").textContent).toContain("10");
      const inlineCustomTab = screen.getByRole("tab", { name: "Custom Fields" });
      fireEvent.mouseDown(inlineCustomTab);
      fireEvent.click(inlineCustomTab);
      await waitFor(() => {
        expect(screen.getByTestId("telemetry-dom").textContent).toContain("6");
      });
      tabTelemetryRender.unmount();
    } finally {
      rafSpy.mockRestore();
      cancelRafSpy.mockRestore();
    }

    // Manual lifecycle selection cancels a pending 600ms load simulation timer
    vi.useFakeTimers();
    try {
      const simRender = render(
        <SkeletonBakeoffView initial={{ contender: "a", surface: "fls-table", state: "ready" }} />,
      );
      fireEvent.click(screen.getByTestId("simulate-load-btn"));
      expect(screen.getByTestId("fls-table-region")).toHaveAttribute("aria-busy", "true");

      const stateSelect = screen.getByTestId("state-select");
      fireEvent.keyDown(stateSelect, { key: "ArrowDown" });
      const errorOption = screen.getByRole("option", { name: "Error State" });
      fireEvent.click(errorOption);

      expect(screen.getByTestId("surface-fls-table").textContent).toContain(
        "Unable to load contracts",
      );

      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.getByTestId("surface-fls-table").textContent).toContain(
        "Unable to load contracts",
      );
      expect(simRender.container.querySelectorAll("[data-poc-skeleton]").length).toBe(0);
      simRender.unmount();
    } finally {
      vi.useRealTimers();
    }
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
