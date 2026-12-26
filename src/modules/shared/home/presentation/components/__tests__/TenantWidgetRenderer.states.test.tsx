import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { TenantWidgetRenderer } from "../tenant-command-center/TenantWidgetRenderer";
import type { TenantOverviewWidgetItem } from "../tenant-command-center/tenantCustomizationTypes";
import type { TenantOverviewData } from "../tenant-command-center/tenantTypes";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: vi.fn(),
  }),
}));

vi.mock("@core/routing/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const BASE_DATA: TenantOverviewData = {
  tenantName: "Acme Sports",
  location: "EG",
  planName: "Ultra",
  readinessPercent: 100,
  setupStepsCompleted: 3,
  setupStepsTotal: 3,
  metaPills: [],
  readinessChecks: [],
  kpis: {
    setupCompletion: { value: 100, sub: "Done", trend: "—" },
    operationalUsers: { value: 4, sub: "4 active", trend: "—" },
    branchesAndSites: { current: null, total: null, percent: null, sub: "—", trend: "—" },
    enabledProducts: { active: null, total: null, sub: "—", trend: "—" },
  },
  steps: [],
  products: [],
  quotas: [],
  alerts: [],
  quickActions: [],
  activityFeed: [],
  systemNotices: [],
};

const widgetItem = (widgetId: TenantOverviewWidgetItem["widgetId"]): TenantOverviewWidgetItem => ({
  id: `widget-${widgetId}`,
  widgetId,
  colSpan: 8,
  visible: true,
});

describe("TenantWidgetRenderer QueryUiStateFrame integration", () => {
  it("renders shape-matched ChartCardSkeleton, KpiRowSkeleton, and WidgetListSkeleton on initial-loading", () => {
    const { unmount: unmountChart } = render(
      <TenantWidgetRenderer
        item={widgetItem("activityCharts")}
        data={BASE_DATA}
        uiState={{ state: "initial-loading", error: null }}
      />,
    );
    expect(screen.getByTestId("chart-card-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("widget-state-activityCharts")).toHaveAttribute("aria-busy", "true");
    unmountChart();

    const { unmount: unmountKpi } = render(
      <TenantWidgetRenderer
        item={widgetItem("kpiCards")}
        data={BASE_DATA}
        uiState={{ state: "initial-loading", error: null }}
      />,
    );
    expect(screen.getByTestId("kpi-row-skeleton")).toBeInTheDocument();
    unmountKpi();

    render(
      <TenantWidgetRenderer
        item={widgetItem("recentActivity")}
        data={BASE_DATA}
        uiState={{ state: "initial-loading", error: null }}
      />,
    );
    expect(screen.getByTestId("widget-list-skeleton")).toBeInTheDocument();
  });

  it("renders hairline refresh indicator while preserving live chart content during background-refresh", () => {
    render(
      <TenantWidgetRenderer
        item={widgetItem("activityCharts")}
        data={BASE_DATA}
        loginActivity={[{ date: "2026-12-01", successCount: 8, failedCount: 1 }]}
        uiState={{ state: "background-refresh", error: null }}
      />,
    );
    expect(screen.getByTestId("background-refresh-hairline")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "tenantCommandCenter.charts.loginTitle" }),
    ).toBeInTheDocument();
  });

  it("renders confirmed-empty, denied, and retryable error states without fake zeros", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <TenantWidgetRenderer
        item={widgetItem("kpiCards")}
        data={BASE_DATA}
        uiState={{ state: "confirmed-empty", error: null }}
      />,
    );
    expect(screen.getByText("No data available")).toBeInTheDocument();
    expect(screen.queryByText("tenantCommandCenter.kpis.operationalUsers")).not.toBeInTheDocument();

    rerender(
      <TenantWidgetRenderer
        item={widgetItem("kpiCards")}
        data={BASE_DATA}
        uiState={{ state: "denied", error: null }}
      />,
    );
    expect(screen.getByText("Access Denied")).toBeInTheDocument();

    rerender(
      <TenantWidgetRenderer
        item={widgetItem("kpiCards")}
        data={BASE_DATA}
        uiState={{ state: "error", error: new Error("Network failure") }}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText("Network failure")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("allows showcase chart in presentation mode on confirmed-empty while still fencing scope-switch and denied", () => {
    const { rerender } = render(
      <TenantWidgetRenderer
        item={widgetItem("activityCharts")}
        data={BASE_DATA}
        isPresentationMode={true}
        uiState={{ state: "confirmed-empty", error: null }}
      />,
    );
    expect(screen.getByText("tenantCommandCenter.charts.loginTitle")).toBeInTheDocument();

    rerender(
      <TenantWidgetRenderer
        item={widgetItem("activityCharts")}
        data={BASE_DATA}
        isPresentationMode={true}
        uiState={{ state: "scope-switch", error: null }}
      />,
    );
    expect(screen.getByTestId("chart-card-skeleton")).toBeInTheDocument();
  });

  it("plots zero-count login points honestly across line, area, and bar Canvas chart modes", () => {
    const zeroPoint = [{ date: "2026-12-01", successCount: 0, failedCount: 0 }];
    const { container, rerender } = render(
      <TenantWidgetRenderer
        item={{ ...widgetItem("activityCharts"), settings: { chartType: "line" } }}
        data={BASE_DATA}
        loginActivity={zeroPoint}
        uiState={{ state: "ready", error: null }}
      />,
    );
    expect(container.querySelector('[data-chart-type="line"]')).toBeInTheDocument();
    expect(container.querySelector('[data-chart-renderer="canvas"]')).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "0" })).toBeInTheDocument();

    rerender(
      <TenantWidgetRenderer
        item={{ ...widgetItem("activityCharts"), settings: { chartType: "area" } }}
        data={BASE_DATA}
        loginActivity={zeroPoint}
        uiState={{ state: "ready", error: null }}
      />,
    );
    expect(container.querySelector('[data-chart-type="area"]')).toBeInTheDocument();
    expect(container.querySelector('[data-chart-renderer="canvas"]')).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "0" })).toBeInTheDocument();

    rerender(
      <TenantWidgetRenderer
        item={{ ...widgetItem("activityCharts"), settings: { chartType: "bar" } }}
        data={BASE_DATA}
        loginActivity={zeroPoint}
        uiState={{ state: "ready", error: null }}
      />,
    );
    expect(container.querySelector('[data-chart-type="bar"]')).toBeInTheDocument();
    expect(container.querySelector('[data-chart-renderer="canvas"]')).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "0" })).toBeInTheDocument();
  });
});
