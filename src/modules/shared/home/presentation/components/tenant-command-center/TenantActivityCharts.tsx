"use client";

import React, { useMemo } from "react";
import { TrendingUp, BarChart3, ChevronRight } from "lucide-react";
import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { Card } from "@core/ui/card";
import { EmptyState } from "@core/ui/empty-state";
import { ScripeAreaChart, ScripeBarChart, ScripeLineChart, chartColor } from "@core/ui/chart";
import type { TenantLoginActivityItem } from "./tenantTypes";

interface TenantActivityChartsProps {
  loginActivity?: TenantLoginActivityItem[];
  isPresentationMode?: boolean;
  chartType?: "area" | "bar" | "line";
}

export function TenantActivityCharts({
  loginActivity,
  isPresentationMode = false,
  chartType = "bar",
}: TenantActivityChartsProps) {
  const { t } = useI18n();

  const livePoints = useMemo(() => {
    if (isPresentationMode || !loginActivity || loginActivity.length === 0) {
      return [];
    }
    return loginActivity.slice(-10).map((pt) => ({
      date: pt.date,
      count: (pt.successCount ?? pt.count ?? 0) + (pt.failedCount || 0),
    }));
  }, [isPresentationMode, loginActivity]);

  const loginSeries = useMemo(
    () => [
      {
        key: "count",
        label: t("tenantCommandCenter.charts.loginsSeries"),
        color: chartColor(2),
        areaOpacity: 0.22,
        areaEndOpacity: 0.02,
        lineWidth: 2.2,
        showSymbol: true,
        barMaxWidth: 22,
        barRadius: [4, 4, 0, 0] as [number, number, number, number],
      },
    ],
    [t],
  );

  const loginTitle = t("tenantCommandCenter.charts.loginTitle");
  const dateLabel = t("tenantCommandCenter.charts.dateLabel");

  return (
    <div className="charts-container-grid">
      {/* 1. Organization Growth — honest empty state until live telemetry is connected */}
      <Card className="min-w-0 overflow-hidden border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi sm:p-5">
        <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-nx-md bg-info/10 text-info">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-nx-ink">
                {t("tenantCommandCenter.charts.growthTitle")}
              </h3>
              <p className="truncate text-xs text-nx-ink-3">
                {t("tenantCommandCenter.charts.growthSubtitle")}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs font-medium text-nx-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-info" aria-hidden="true" />
              {t("tenantCommandCenter.charts.members")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              {t("tenantCommandCenter.charts.bookings")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-nx-accent-fill" aria-hidden="true" />
              {t("tenantCommandCenter.charts.staff")}
            </span>
          </div>
        </div>

        <div className="flex h-44 w-full items-center justify-center">
          <EmptyState
            bare
            size="sm"
            icon={TrendingUp}
            title={t("tenantCommandCenter.charts.growthUnavailableTitle")}
            description={t("tenantCommandCenter.charts.growthUnavailableDesc")}
          />
        </div>
      </Card>

      {/* 2. Login Activity — governed ECharts Canvas honoring widget chartType */}
      <Card className="min-w-0 overflow-hidden border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi sm:p-5">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-nx-md bg-success/10 text-success">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-nx-ink">{loginTitle}</h3>
              <p className="text-xs text-nx-ink-3">
                {t("tenantCommandCenter.charts.loginSubtitle")}
              </p>
            </div>
          </div>

          <Link
            href="/audit"
            className="flex items-center gap-1 text-xs font-semibold text-nx-accent hover:underline"
          >
            <span>{t("tenantCommandCenter.charts.viewAll")}</span>
            <ChevronRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        <div className="h-44 w-full pt-1" data-chart-type={chartType}>
          {livePoints.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                bare
                size="sm"
                icon={BarChart3}
                title={t("tenantCommandCenter.charts.loginEmptyTitle")}
                description={
                  isPresentationMode
                    ? t("tenantCommandCenter.charts.loginUnavailablePresentation")
                    : t("tenantCommandCenter.charts.loginEmptyDesc")
                }
              />
            </div>
          ) : chartType === "area" ? (
            <ScripeAreaChart
              ariaLabel={loginTitle}
              data={livePoints}
              xKey="date"
              xColumnLabel={dateLabel}
              height={172}
              allowDecimals={false}
              series={loginSeries}
            />
          ) : chartType === "line" ? (
            <ScripeLineChart
              ariaLabel={loginTitle}
              data={livePoints}
              xKey="date"
              xColumnLabel={dateLabel}
              height={172}
              allowDecimals={false}
              series={loginSeries}
            />
          ) : (
            <ScripeBarChart
              ariaLabel={loginTitle}
              data={livePoints}
              xKey="date"
              xColumnLabel={dateLabel}
              height={172}
              allowDecimals={false}
              series={loginSeries}
            />
          )}
        </div>
      </Card>
    </div>
  );
}
