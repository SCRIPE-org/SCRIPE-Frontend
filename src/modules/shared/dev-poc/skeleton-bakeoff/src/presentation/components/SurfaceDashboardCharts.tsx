"use client";

import type { Language } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { ScripeAreaChart, ScripeBarChart, chartColor } from "@core/ui/chart";
import {
  DASHBOARD_KPI_FIXTURES,
  REVENUE_CHART_DATA,
  UTILIZATION_CHART_DATA,
  pickFixtureText,
} from "../fixtures/deterministic-fixtures";
import { BakeoffSkeleton, BakeoffStateFrame, LoadingRegion } from "./BakeoffSkeletonAdapters";
import type { BakeoffContenderId, BakeoffLifecycleState } from "../types/bakeoff-types";

/** Props for Surface 4 (Dashboard KPIs & Charts). */
export interface SurfaceDashboardChartsProps {
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  onRetry: () => void;
  tb: (key: string) => string;
}

const CHART_BAR_HEIGHTS = ["42%", "64%", "54%", "78%", "86%", "94%"] as const;

const REVENUE_SERIES = [{ key: "revenue", label: "Revenue", color: chartColor(1), barRadius: 4 }];

const UTIL_SERIES = [
  {
    key: "padel",
    label: "Padel",
    color: chartColor(2),
    areaOpacity: 0.2,
    areaEndOpacity: 0.04,
  },
  {
    key: "turf",
    label: "Turf",
    color: chartColor(3),
    areaOpacity: 0.15,
    areaEndOpacity: 0.04,
  },
];

/**
 * Surface 4: 4 KPI cards (zero fabricated `0` values) + 2 fixed-height ECharts Canvas panels
 * swapping `<ScripeBarChart>`/`<ScripeAreaChart>` for a sibling skeleton box to guarantee 0 zero-size warnings.
 */
export function SurfaceDashboardCharts({
  contender,
  state,
  direction,
  language,
  reducedMotion,
  onRetry,
  tb,
}: SurfaceDashboardChartsProps) {
  const isLoading = state === "initial_loading";

  const localizedRevenueData = REVENUE_CHART_DATA.map((d) => ({
    month: pickFixtureText(d.monthEn, d.monthAr, language),
    revenue: d.revenue,
  }));

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="surface-dashboard-charts">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          {tb("skeletonBakeoff.surfaces.dashboardCharts.title")}
        </CardTitle>
        <p className="text-xs text-nx-ink-3">
          {tb("skeletonBakeoff.surfaces.dashboardCharts.subtitle")}
        </p>
      </CardHeader>

      <CardContent>
        <BakeoffStateFrame
          state={state}
          emptyTitle={tb("skeletonBakeoff.surfaces.dashboardCharts.emptyTitle")}
          errorTitle={tb("skeletonBakeoff.surfaces.dashboardCharts.errorTitle")}
          retryLabel={tb("skeletonBakeoff.surfaces.dashboardCharts.retry")}
          refreshingLabel={tb("skeletonBakeoff.surfaces.flsTable.refreshingPill")}
          onRetry={onRetry}
        >
          <LoadingRegion
            loading={isLoading}
            label={tb("skeletonBakeoff.surfaces.dashboardCharts.loadingLabel")}
            testId="dashboard-charts-region"
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {DASHBOARD_KPI_FIXTURES.map((kpi) => (
                <div
                  key={kpi.id}
                  data-testid={`kpi-card-${kpi.id}`}
                  className="rounded-nx-lg border border-nx-line bg-nx-raised p-4"
                >
                  <p className="truncate text-xs font-medium text-nx-ink-2">
                    {pickFixtureText(kpi.labelEn, kpi.labelAr, language)}
                  </p>
                  <div className="mt-2 h-8 flex items-center">
                    {isLoading ? (
                      <BakeoffSkeleton
                        contender={contender}
                        shape="block"
                        direction={direction}
                        reducedMotion={reducedMotion}
                        className="h-7 w-28"
                      />
                    ) : (
                      <bdi dir="ltr" className="text-2xl font-semibold tabular-nums text-nx-ink">
                        {kpi.value}
                      </bdi>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-4">
                <h3 className="mb-3 text-sm font-semibold text-nx-ink">
                  {tb("skeletonBakeoff.surfaces.dashboardCharts.chartRevenueTitle")}
                </h3>
                <div className="h-[220px] w-full">
                  {isLoading ? (
                    <div className="flex h-full w-full items-end gap-3 rounded-nx-md border border-nx-line bg-nx-surface p-4">
                      {CHART_BAR_HEIGHTS.map((height, idx) => (
                        <div key={idx} className="flex h-full flex-1 items-end">
                          <div style={{ height }} className="w-full">
                            <BakeoffSkeleton
                              contender={contender}
                              shape="block"
                              direction={direction}
                              reducedMotion={reducedMotion}
                              className="h-full w-full rounded-t-nx-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <ScripeBarChart
                      ariaLabel={tb("skeletonBakeoff.surfaces.dashboardCharts.chartRevenueTitle")}
                      data={localizedRevenueData}
                      xKey="month"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      height={220}
                      series={REVENUE_SERIES}
                    />
                  )}
                </div>
              </div>

              <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-4">
                <h3 className="mb-3 text-sm font-semibold text-nx-ink">
                  {tb("skeletonBakeoff.surfaces.dashboardCharts.chartUtilizationTitle")}
                </h3>
                <div className="h-[220px] w-full">
                  {isLoading ? (
                    <div className="flex h-full w-full flex-col justify-between rounded-nx-md border border-nx-line bg-nx-surface p-4">
                      <BakeoffSkeleton
                        contender={contender}
                        shape="text"
                        direction={direction}
                        reducedMotion={reducedMotion}
                        className="w-2/3"
                      />
                      <BakeoffSkeleton
                        contender={contender}
                        shape="block"
                        direction={direction}
                        reducedMotion={reducedMotion}
                        className="h-28 w-full"
                      />
                      <BakeoffSkeleton
                        contender={contender}
                        shape="text"
                        direction={direction}
                        reducedMotion={reducedMotion}
                        className="w-1/2"
                      />
                    </div>
                  ) : (
                    <ScripeAreaChart
                      ariaLabel={tb(
                        "skeletonBakeoff.surfaces.dashboardCharts.chartUtilizationTitle",
                      )}
                      data={[...UTILIZATION_CHART_DATA]}
                      xKey="slot"
                      direction={direction}
                      reducedMotion={reducedMotion}
                      height={220}
                      series={UTIL_SERIES}
                    />
                  )}
                </div>
              </div>
            </div>
          </LoadingRegion>
        </BakeoffStateFrame>
      </CardContent>
    </Card>
  );
}
