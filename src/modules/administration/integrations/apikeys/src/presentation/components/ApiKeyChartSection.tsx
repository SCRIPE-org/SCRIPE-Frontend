"use client";

import { ChartNoAxesCombined } from "lucide-react";
import type { ChartRange, ChartView } from "../viewmodels/useApiKeyDetailViewModel";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@core/ui/toggle-group";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart, ScripeBarChart, chartColor } from "@core/ui/chart";
import type { ApiKeyChartDataPoint } from "../../domain/entities/ApiKeyChartData";
import { useI18n } from "@core/providers/i18n-provider";
import { formatTimeUtc, formatDateUtc, resolveIntlLocale } from "@core/common/utils";

interface ApiKeyChartSectionProps {
  data: ApiKeyChartDataPoint[];
  isLoading: boolean;
  view: ChartView;
  onViewChange: (view: ChartView) => void;
  range: ChartRange;
  onRangeChange: (preset: ChartRange) => void;
}

const VIEWS: ChartView[] = ["volume", "errors", "response"];
const RANGES: ChartRange[] = ["24h", "7d", "30d"];
const CHART_HEIGHT = 200;

/**
 * Documentation for module export
 */
export function ApiKeyChartSection({
  data,
  isLoading,
  view,
  onViewChange,
  range,
  onRangeChange,
}: ApiKeyChartSectionProps) {
  const { t, language, direction } = useI18n();
  // Server-side hourly and daily buckets start in UTC, regardless of the display zone.
  const title = t("apikeys.chart.heading", {
    title: t("apikeys.chart.title"),
    zone: t("apikeys.utc"),
  });
  const chartLabel = t("apikeys.chart.description", {
    title,
    metric: t(`apikeys.chart.view.${view}`),
    range: t(`apikeys.chart.range.${range}`),
  });
  const number = new Intl.NumberFormat(resolveIntlLocale(language));
  const percent = new Intl.NumberFormat(resolveIntlLocale(language), {
    style: "percent",
    maximumSignificantDigits: 4,
  });
  const formatRate = (value: number) => percent.format(value / 100);
  const formatLatency = (value: number) =>
    t("apikeys.chart.latency", { value: number.format(value) });

  const handleRangeChange = (r: string) => {
    const preset = RANGES.find((value) => value === r);
    if (preset) onRangeChange(preset);
  };

  const formatted = data.map((d) => ({
    ...d,
    label: d.period
      ? range === "24h"
        ? formatTimeUtc(d.period)
        : formatDateUtc(d.period, language)
      : "",
    errorRate: d.totalHits > 0 ? (d.failureHits / d.totalHits) * 100 : 0,
  }));

  // Colour follows the ENTITY, never the view — success/failure keep the same
  // slots every time this app pairs them (LoginActivityChart uses the same
  // chart-2/chart-5 pairing for the same reason).
  const volumeSeries = [
    {
      key: "successHits",
      label: t("apikeys.chart.series.success"),
      color: chartColor(2),
      areaOpacity: 0.2,
      areaEndOpacity: 0,
      lineWidth: 2,
    },
    {
      key: "failureHits",
      label: t("apikeys.chart.series.failures"),
      color: chartColor(5),
      areaOpacity: 0.2,
      areaEndOpacity: 0,
      lineWidth: 2,
    },
  ];
  const errorsSeries = [
    {
      key: "errorRate",
      label: t("apikeys.chart.series.errorRate"),
      color: chartColor(3),
      barRadius: [3, 3, 0, 0] as [number, number, number, number],
    },
  ];
  const responseSeries = [
    {
      key: "avgResponseTimeMs",
      label: t("apikeys.chart.series.avgResponse"),
      color: chartColor(1),
      areaOpacity: 0.2,
      areaEndOpacity: 0,
      lineWidth: 2,
    },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader className="border-b border-nx-line px-4 py-3 md:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
            <ChartNoAxesCombined
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {title}
          </CardTitle>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <ToggleGroup
              type="single"
              preset="segmented"
              dir={direction}
              className="w-full sm:w-auto"
              size="sm"
              value={view}
              onValueChange={(value) => {
                const metric = VIEWS.find((item) => item === value);
                if (metric) onViewChange(metric);
              }}
              aria-label={t("apikeys.chart.viewGroup")}
            >
              {VIEWS.map((v) => (
                <ToggleGroupItem
                  key={v}
                  value={v}
                  className="h-auto min-h-11 flex-1 whitespace-normal px-1.5 py-1 text-xs md:min-h-9 md:flex-auto md:px-2.5"
                >
                  {t(`apikeys.chart.view.${v}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <ToggleGroup
              type="single"
              preset="segmented"
              dir={direction}
              className="w-full sm:w-auto"
              size="sm"
              value={range}
              onValueChange={handleRangeChange}
              aria-label={t("apikeys.chart.rangeGroup")}
            >
              {RANGES.map((r) => (
                <ToggleGroupItem
                  key={r}
                  value={r}
                  className="h-auto min-h-11 flex-1 whitespace-normal px-1.5 py-1 text-xs md:min-h-9 md:flex-auto md:px-2.5"
                >
                  {t(`apikeys.chart.range.${r}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-3 pb-4 md:px-6">
        <SectionState
          isLoading={isLoading}
          isEmpty={formatted.length === 0}
          emptyMessage={t("apikeys.chart.noData")}
          height={CHART_HEIGHT}
          skeletonType="chart"
        >
          {view === "volume" ? (
            <ScripeAreaChart
              ariaLabel={chartLabel}
              data={formatted}
              xKey="label"
              height={CHART_HEIGHT}
              allowDecimals={false}
              showLegend
              valueFormatter={number.format}
              yTickFormatter={number.format}
              series={volumeSeries}
            />
          ) : view === "errors" ? (
            <ScripeBarChart
              ariaLabel={chartLabel}
              data={formatted}
              xKey="label"
              height={CHART_HEIGHT}
              allowDecimals
              valueFormatter={formatRate}
              yTickFormatter={formatRate}
              series={errorsSeries}
            />
          ) : (
            <ScripeAreaChart
              ariaLabel={chartLabel}
              data={formatted}
              xKey="label"
              height={CHART_HEIGHT}
              valueFormatter={formatLatency}
              yTickFormatter={formatLatency}
              series={responseSeries}
            />
          )}
        </SectionState>
      </CardContent>
    </Card>
  );
}
