"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader } from "@core/ui/card";
import { EmptyState } from "@core/ui/empty-state";
import { ScripeAreaChart, chartColor } from "@core/ui/chart";
import { useI18n } from "@core/providers/i18n-provider";
import { TrendingUp, BarChart3 } from "lucide-react";

/** A single data point for the revenue chart. */
export interface RevenueDataPoint {
  /** Display label for the X-axis (e.g. "Jan", "Feb", "2024-01"). */
  label: string;
  /** Revenue amount in the primary currency. */
  revenue: number;
  /** Optional: number of purchases in this period. */
  purchases?: number;
}

interface RevenueChartProps {
  /** The revenue time-series data to plot. */
  data: RevenueDataPoint[];
  /** Currency symbol for tooltip (default: "$"). */
  currencySymbol?: string;
  /** Chart title. Defaults to the localized "Revenue Over Time". */
  title?: string;
  /** Total revenue figure to display in the header. */
  totalRevenue?: number;
  /** Optional CSS class. */
  className?: string;
}

/**
 * RevenueChart
 *
 * Area chart for developer/marketplace revenue over time, composed from the
 * governed Apache ECharts Canvas foundation (@core/ui/chart).
 *
 * Pure presentational — data is provided by the parent ViewModel.
 * No direct data fetching inside this component.
 */
export function RevenueChart({
  data,
  currencySymbol = "$",
  title,
  totalRevenue,
  className = "",
}: RevenueChartProps) {
  const { t } = useI18n();
  const chartTitle = title ?? t("marketplace.financialsRevenueChartTitle");

  // Compute trend: positive = success tone, flat/negative = destructive tone
  const trend = useMemo(() => {
    if (data.length < 2) return 0;
    const first = data[0].revenue;
    const last = data[data.length - 1].revenue;
    return last - first;
  }, [data]);

  const trendColor = trend >= 0 ? "text-success" : "text-destructive";

  const series = [
    {
      key: "revenue",
      label: t("marketplace.financialsRevenueLabel"),
      color: chartColor(2),
      areaOpacity: 0.3,
      areaEndOpacity: 0,
      lineWidth: 2,
      showSymbol: false,
    },
  ];

  if (data.length === 0) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <h3 className="text-base font-semibold text-nx-ink">{chartTitle}</h3>
        </CardHeader>
        <CardContent>
          <EmptyState
            size="sm"
            bare
            icon={BarChart3}
            title={t("marketplace.financialsNoRevenueData")}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-nx-ink">{chartTitle}</h3>
          {totalRevenue !== undefined && (
            <div className="text-end">
              <p className="text-2xl font-bold tabular-nums tracking-tight text-nx-ink">
                {currencySymbol}
                {totalRevenue.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              {trend !== 0 && (
                <p className={`flex items-center justify-end gap-0.5 text-xs ${trendColor}`}>
                  <TrendingUp className="size-3" aria-hidden="true" />
                  {trend > 0 ? "+" : ""}
                  {currencySymbol}
                  {Math.abs(trend).toLocaleString(undefined, { maximumFractionDigits: 0 })}{" "}
                  {t("marketplace.financialsVsStart")}
                </p>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <ScripeAreaChart
          ariaLabel={chartTitle}
          data={data.map((point) => ({ ...point }))}
          xKey="label"
          height={220}
          yTickFormatter={(v) => `${currencySymbol}${v.toLocaleString()}`}
          valueFormatter={(v) =>
            `${currencySymbol}${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
          }
          series={series}
        />
      </CardContent>
    </Card>
  );
}
