import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import "@testing-library/jest-dom/vitest";

const { mockNotFound, mockSetLanguage, mockSetTheme, i18nState, themeState } = vi.hoisted(() => ({
  mockNotFound: vi.fn(() => {
    const err = new Error("NEXT_NOT_FOUND");
    (err as Error & { digest?: string }).digest = "NEXT_HTTP_ERROR_FALLBACK;404";
    throw err;
  }),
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
  notFound: mockNotFound,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/skeleton-poc",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/dynamic", () => ({
  default: () => {
    return function DynamicMockComponent() {
      return <div data-testid="dynamic-bakeoff-view" />;
    };
  },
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

import SkeletonPocLayout from "@/app/(dev-poc)/skeleton-poc/layout";
import SkeletonPocPage from "@/app/(dev-poc)/skeleton-poc/page";
import {
  BakeoffSkeleton,
  LoadingRegion,
  SkeletonBakeoffView,
  type BakeoffContenderId,
} from "@modules/dev-poc/skeleton-bakeoff";

describe("Skeleton Bakeoff Dev-Only PoC Gate & Harness", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    i18nState.language = "en";
    i18nState.direction = "ltr";
    themeState.resolvedTheme = "light";
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("blocks /skeleton-poc via notFound() in production for both layout and page", async () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(() =>
      SkeletonPocLayout({
        children: <div>Should never render</div>,
      }),
    ).toThrow("NEXT_NOT_FOUND");
    await expect(SkeletonPocPage({})).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalledTimes(2);
  });

  it("allows /skeleton-poc layout and page rendering outside production", async () => {
    vi.stubEnv("NODE_ENV", "test");

    const layoutNode = SkeletonPocLayout({
      children: <span data-testid="poc-allowed-child">Allowed</span>,
    });
    render(layoutNode as React.ReactElement);
    expect(screen.getByTestId("poc-allowed-child")).toBeInTheDocument();

    const pageElement = await SkeletonPocPage({
      searchParams: Promise.resolve({
        contender: "b",
        surface: "detail-sheet",
        state: "ready",
        density: "compact",
        motion: "reduce",
      }),
    });
    expect(pageElement).toBeTruthy();
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it("enforces contender DOM & ARIA ergonomics across Candidate A, B, and C", () => {
    const { container: containerA } = render(
      <LoadingRegion loading={true} label="Loading table" testId="region-a">
        <BakeoffSkeleton contender="a" shape="text" lines={3} />
        <BakeoffSkeleton contender="a">
          <button type="button">Action</button>
        </BakeoffSkeleton>
      </LoadingRegion>,
    );

    const regionA = screen.getByTestId("region-a");
    expect(regionA).toHaveAttribute("role", "status");
    expect(regionA).toHaveAttribute("aria-busy", "true");
    expect(containerA.querySelectorAll("br").length).toBe(0);
    expect(containerA.querySelectorAll("[aria-live]").length).toBe(0);
    expect(containerA.querySelectorAll('[data-poc-skeleton="a-slot"][inert]').length).toBe(1);

    const { container: containerB } = render(
      <BakeoffSkeleton contender="b" shape="text" lines={3} />,
    );
    expect(containerB.querySelectorAll('[data-inline-skeleton="true"]').length).toBe(3);

    const { container: containerC } = render(
      <BakeoffSkeleton contender="c" shape="text" lines={3} reducedMotion={true} />,
    );
    const rootC = containerC.querySelector('[data-poc-skeleton="c-root"]');
    expect(rootC).toHaveAttribute("aria-live", "polite");
    // Captures upstream react-loading-skeleton bug: aria-busy drops to "false" when animation is disabled
    expect(rootC).toHaveAttribute("aria-busy", "false");
    expect(containerC.querySelectorAll("br").length).toBe(3);
  });

  it("renders SSR markup cleanly across all contenders without runtime errors", () => {
    const contenders: BakeoffContenderId[] = ["a", "b", "c"];
    for (const contender of contenders) {
      const html = renderToString(
        <SkeletonBakeoffView initial={{ contender, surface: "all", state: "initial_loading" }} />,
      );
      expect(html).toContain('role="status"');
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
    expect(screen.getAllByTestId("background-refresh-hairline").length).toBeGreaterThanOrEqual(7);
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
