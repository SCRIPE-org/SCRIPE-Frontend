/**
 * CommissionChart
 * Line chart showing daily commission amount over a configurable period.
 * Governed Apache ECharts Canvas via @core/ui/chart — colour comes from the
 * fixed chart-token slots, never a raw hex/hsl literal.
 */
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { SectionState } from "@core/ui/section-state";
import { ScripeLineChart, chartColor } from "@core/ui/chart";
import type { CommissionTrendPoint } from "../../domain/entities/ConnectAccount";
import type { TrendPeriod } from "../viewmodels/useCommissionDashboardViewModel";
import { formatDateUtc } from "@core/common/utils";

interface CommissionChartProps {
  trends: CommissionTrendPoint[];
  isLoading: boolean;
  trendDays: TrendPeriod;
  onChangePeriod: (days: TrendPeriod) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const PERIODS: readonly TrendPeriod[] = [30, 90, 365];

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);

/**
 * Presentation UI component rendering the commission chart.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function CommissionChart({
  trends,
  isLoading,
  trendDays,
  onChangePeriod,
  t,
}: CommissionChartProps) {
  const series = [
    {
      key: "amount",
      label: t("entitlements.commissions.trendAmount"),
      color: chartColor(1),
      lineWidth: 2,
      showSymbol: false,
    },
    {
      key: "count",
      label: t("entitlements.commissions.trendCount"),
      color: chartColor(4),
      lineWidth: 1.5,
      dashed: true,
      showSymbol: false,
    },
  ];

  const chartData = trends.map((point) => ({
    date: formatDateUtc(point.date),
    amount: point.amount,
    count: point.count,
  }));

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">{t("entitlements.commissions.trendTitle")}</CardTitle>
            <CardDescription>{t("entitlements.commissions.trendDesc")}</CardDescription>
          </div>
          {/* Period selector */}
          <fieldset className="flex gap-1 border-0 p-0">
            <legend className="sr-only">{t("entitlements.commissions.filterDays")}</legend>
            {PERIODS.map((value) => (
              <Button
                key={value}
                id={`trend-period-${value}`}
                variant={trendDays === value ? "default" : "outline"}
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => onChangePeriod(value)}
                aria-pressed={trendDays === value}
              >
                {t("entitlements.commissions.trendPeriodDays", { days: value })}
              </Button>
            ))}
          </fieldset>
        </div>
      </CardHeader>

      <CardContent>
        <SectionState
          isLoading={isLoading}
          isEmpty={chartData.length === 0}
          emptyMessage={t("entitlements.commissions.noData")}
          height={220}
        >
          <ScripeLineChart
            ariaLabel={t("entitlements.commissions.trendTitle")}
            data={chartData}
            xKey="date"
            height={220}
            yTickFormatter={fmt}
            valueFormatter={fmt}
            showLegend
            series={series}
          />
        </SectionState>
      </CardContent>
    </Card>
  );
}
