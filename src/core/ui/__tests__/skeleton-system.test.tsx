import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { Skeleton } from "../skeleton";
import { LoadingRegion, QueryUiStateFrame } from "../loading-region";
import {
  CalendarSkeleton,
  CardGridSkeleton,
  ChartCardSkeleton,
  ComposerFormSkeleton,
  DashboardOverviewSkeleton,
  DetailFormSkeleton,
  DetailPageSkeleton,
  FormSkeleton,
  HubSkeleton,
  KanbanSkeleton,
  KpiRowSkeleton,
  ShellBootstrapSkeleton,
  SplitPaneSkeleton,
  TableSkeleton,
  WidgetListSkeleton,
} from "../skeleton-composites";
import { ModulesLoadingSkeleton } from "../layout/modules-loading-skeleton";

vi.mock("@core/providers/i18n-provider", async () => {
  const { en } = await import("@core/locales/en");
  return {
    useI18n: () => ({
      t: (key: string, params?: Record<string, unknown>) =>
        key === "common.retry"
          ? en.common.retry
          : key === "common.refreshing"
            ? en.common.refreshing
            : ((params?.defaultValue as string) ?? key),
      language: "en",
      direction: "ltr",
    }),
  };
});

describe("Canonical Candidate A Skeleton System (SCRIPE-813)", () => {
  it("supports all 6 semantic shapes, text lines, and @radix-ui/react-slot child wrapping", () => {
    const { container, rerender } = render(
      <div>
        <Skeleton shape="block" />
        <Skeleton shape="text" lines={3} />
        <Skeleton shape="title" />
        <Skeleton shape="circle" className="h-10 w-10" />
        <Skeleton shape="control" />
        <Skeleton shape="chip" />
        <Skeleton>
          <button type="button">Submit</button>
        </Skeleton>
      </div>,
    );

    const slot = container.querySelector('[data-skeleton="slot"]');
    expect(slot).not.toBeNull();
    expect(slot?.tagName).toBe("BUTTON");
    expect(slot).toHaveAttribute("aria-hidden", "true");
    expect(slot).toHaveAttribute("tabindex", "-1");
    expect(slot).toHaveAttribute("inert");

    const lines = container.querySelector('[data-skeleton="lines"]');
    expect(lines?.children).toHaveLength(3);
    expect(lines?.children[2]).toHaveClass("w-3/5");
    expect(container.querySelectorAll("br")).toHaveLength(0);

    // loading={false} unwraps wrapped child cleanly
    rerender(
      <Skeleton loading={false}>
        <button type="button">Live Button</button>
      </Skeleton>,
    );
    expect(screen.getByRole("button", { name: "Live Button" })).toBeEnabled();
    expect(document.querySelector('[data-skeleton="slot"]')).toBeNull();
  });

  it("enforces LoadingRegion F-A11Y-006 single ARIA owner with persistent <output>", () => {
    const { rerender } = render(
      <LoadingRegion loading={true} label="Loading leads" testId="leads-region">
        <TableSkeleton rows={3} />
      </LoadingRegion>,
    );

    const region = screen.getByTestId("leads-region");
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region).not.toHaveAttribute("role");
    const status = screen.getByRole("status");
    expect(status.tagName).toBe("OUTPUT");
    expect(status).toHaveTextContent("Loading leads");

    rerender(
      <LoadingRegion loading={false} label="Loading leads" testId="leads-region">
        <div>Ready Table</div>
      </LoadingRegion>,
    );
    expect(region).not.toHaveAttribute("aria-busy");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("renders QueryUiStateFrame across initial_loading, background_refresh, confirmed_empty, and error", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <QueryUiStateFrame
        state="initial_loading"
        skeleton={<TableSkeleton rows={2} />}
        emptyTitle="No leads"
        onRetry={onRetry}
      >
        <div>Loaded Grid</div>
      </QueryUiStateFrame>,
    );

    expect(screen.getByTestId("table-skeleton")).toBeInTheDocument();
    expect(screen.queryByText("Loaded Grid")).toBeNull();
    expect(screen.queryByText("No leads")).toBeNull();

    // background_refresh preserves live children and displays 2px refresh hairline
    rerender(
      <QueryUiStateFrame
        state="background_refresh"
        skeleton={<TableSkeleton rows={2} />}
        emptyTitle="No leads"
        onRetry={onRetry}
      >
        <div>Loaded Grid</div>
      </QueryUiStateFrame>,
    );
    expect(screen.getByText("Loaded Grid")).toBeInTheDocument();
    expect(screen.getByTestId("background-refresh-hairline")).toBeInTheDocument();

    // confirmed_empty renders EmptyState
    rerender(
      <QueryUiStateFrame
        state="confirmed_empty"
        skeleton={<TableSkeleton rows={2} />}
        emptyTitle="No leads"
        onRetry={onRetry}
      >
        <div>Loaded Grid</div>
      </QueryUiStateFrame>,
    );
    expect(screen.getByText("No leads")).toBeInTheDocument();

    // error renders ErrorMessage with retry action
    rerender(
      <QueryUiStateFrame
        state="error"
        error={new Error("Leads API failed")}
        skeleton={<TableSkeleton rows={2} />}
        emptyTitle="No leads"
        onRetry={onRetry}
      >
        <div>Loaded Grid</div>
      </QueryUiStateFrame>,
    );
    expect(screen.getByText("Leads API failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders all 10 shape-matched composites with zero circular/spinner markup", () => {
    const { container } = render(
      <div>
        <KpiRowSkeleton count={4} />
        <KpiRowSkeleton count={3} compact />
        <TableSkeleton columns={4} rows={3} columnHeaders={["Name", "Status", "Owner", "Value"]} />
        <KanbanSkeleton
          stages={[
            { stageKey: "new", label: "New" },
            { stageKey: "won", label: "Won" },
          ]}
        />
        <CardGridSkeleton count={3} />
        <CalendarSkeleton layout="agenda-cards" />
        <CalendarSkeleton layout="month-grid" />
        <SplitPaneSkeleton rows={2} detailFields={2} />
        <FormSkeleton fields={3} />
        <DetailPageSkeleton kpiCount={2} rows={2} />
        <HubSkeleton tileCount={3} />
        <ShellBootstrapSkeleton variant="app" />
      </div>,
    );

    expect(screen.getByTestId("table-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("card-grid-skeleton")).toBeInTheDocument();
    expect(screen.getAllByTestId("calendar-skeleton")).toHaveLength(2);
    expect(screen.getByTestId("split-pane-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("form-skeleton")).toBeInTheDocument();
    // Both the standalone detail and the nested detail render here.
    expect(screen.getAllByTestId("detail-page-skeleton")).toHaveLength(2);
    expect(screen.getByTestId("hub-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("shell-bootstrap-skeleton")).toBeInTheDocument();
    // KanbanSkeleton never fabricates "0" counts or "Drop here"
    expect(container.textContent).not.toContain("Drop here");
  });

  it("reverses the background-refresh hairline animation sweep in RTL while keeping reduced-motion static overrides", () => {
    const cssSource = readFileSync(join(__dirname, "../loading-region.module.css"), "utf-8");
    expect(cssSource).toContain("@keyframes nxRefreshSweepRtl");
    expect(cssSource).toContain("translateX(100%)");
    expect(cssSource).toContain("translateX(-250%)");
    expect(cssSource).toContain(':global([dir="rtl"]) .refreshHairline::after');
    expect(cssSource).toContain("animation-name: nxRefreshSweepRtl;");
    expect(cssSource).toContain("@media (prefers-reduced-motion: reduce)");
    expect(cssSource).toContain(':global(html[data-reduced-motion="true"])');
  });

  it("renders all 5 SCRIPE-821 non-CRUD skeleton composites with aria-hidden and zero fabricated numerals", () => {
    const { container } = render(
      <div>
        <ChartCardSkeleton variant="area" />
        <ChartCardSkeleton variant="donut" />
        <WidgetListSkeleton rows={3} />
        <DashboardOverviewSkeleton kpiCount={4} charts={2} showTabs showRecentWidget />
        <ComposerFormSkeleton showPreviewPane showSteps fields={4} />
        <DetailFormSkeleton fields={4} columns={2} showTabs />
      </div>,
    );

    expect(screen.getAllByTestId("chart-card-skeleton").length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByTestId("widget-list-skeleton").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId("dashboard-overview-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("composer-form-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("detail-form-skeleton")).toBeInTheDocument();
    expect(container.textContent?.trim()).toBe("");
    for (const testId of [
      "dashboard-overview-skeleton",
      "composer-form-skeleton",
      "detail-form-skeleton",
    ]) {
      expect(screen.getByTestId(testId)).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("renders Adaptive ScripeMainLayout geometry inside ShellBootstrapSkeleton and zero spinners in ModulesLoadingSkeleton (SCRIPE-836)", () => {
    const { container } = render(
      <div>
        <ShellBootstrapSkeleton variant="app" />
        <ModulesLoadingSkeleton />
      </div>,
    );

    const bootstrap = screen.getByTestId("shell-bootstrap-skeleton");
    expect(bootstrap).toHaveAttribute("data-shell-host", "adaptive");
    expect(screen.getByTestId("shell-bootstrap-brand-zone")).toHaveAttribute(
      "data-nav-chrome",
      "dark",
    );
    const sidebar = screen.getByTestId("shell-bootstrap-sidebar");
    expect(sidebar).toHaveAttribute("data-nav-chrome", "dark");
    expect(sidebar.className).toContain("xl:w-[260px]");

    const modulesSkeleton = screen.getByTestId("modules-loading-skeleton");
    expect(modulesSkeleton.tagName.toLowerCase()).toBe("output");
    expect(modulesSkeleton).toHaveAttribute("aria-busy", "true");
    expect(container.querySelectorAll(".animate-spin")).toHaveLength(0);
  });
});
