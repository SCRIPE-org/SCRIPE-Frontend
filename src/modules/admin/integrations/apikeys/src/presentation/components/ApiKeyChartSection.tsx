"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@core/ui/toggle-group";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart, ScripeBarChart, chartColor } from "@core/ui/chart";
import type { ApiKeyChartDataPoint } from "../../domain/entities/ApiKeyChartData";
import { useI18n } from "@core/providers/i18n-provider";
import { formatTimeUtc, formatDateUtc } from "@core/common/utils";

type ChartView = "volume" | "errors" | "response";
type RangePreset = "24h" | "7d" | "30d";

interface ApiKeyChartSectionProps {
  data: ApiKeyChartDataPoint[];
  isLoading: boolean;
  onRangeChange: (preset: RangePreset) => void;
}

const VIEWS: ChartView[] = ["volume", "errors", "response"];
const RANGES: RangePreset[] = ["24h", "7d", "30d"];
const CHART_HEIGHT = 200;

/**
 * Documentation for module export
 */
export function ApiKeyChartSection({ data, isLoading, onRangeChange }: ApiKeyChartSectionProps) {
  const { t } = useI18n();
  const [view, setView] = useState<ChartView>("volume");
  const [range, setRange] = useState<RangePreset>("24h");

  const handleRangeChange = (r: string) => {
    if (!r) return;
    const preset = r as RangePreset;
    setRange(preset);
    onRangeChange(preset);
  };

  const formatted = data.map((d) => ({
    ...d,
    label: d.period ? (range === "24h" ? formatTimeUtc(d.period) : formatDateUtc(d.period)) : "",
    errorRate: d.totalHits > 0 ? Math.round((d.failureHits / d.totalHits) * 100) : 0,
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
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-sm font-semibold">{t("apikeys.chart.title")}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <ToggleGroup
              type="single"
              preset="segmented"
              size="sm"
              value={view}
              onValueChange={(v) => v && setView(v as ChartView)}
              aria-label={t("apikeys.chart.viewGroup")}
            >
              {VIEWS.map((v) => (
                <ToggleGroupItem key={v} value={v} className="text-xs">
                  {t(`apikeys.chart.view.${v}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <ToggleGroup
              type="single"
              preset="segmented"
              size="sm"
              value={range}
              onValueChange={handleRangeChange}
              aria-label={t("apikeys.chart.rangeGroup")}
            >
              {RANGES.map((r) => (
                <ToggleGroupItem key={r} value={r} className="text-xs">
                  {t(`apikeys.chart.range.${r}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <SectionState
          isLoading={isLoading}
          isEmpty={formatted.length === 0}
          emptyMessage={t("apikeys.chart.noData")}
          height={CHART_HEIGHT}
          skeletonType="chart"
        >
          {view === "volume" ? (
            <ScripeAreaChart
              ariaLabel={t("apikeys.chart.title")}
              data={formatted}
              xKey="label"
              height={CHART_HEIGHT}
              allowDecimals={false}
              showLegend
              series={volumeSeries}
            />
          ) : view === "errors" ? (
            <ScripeBarChart
              ariaLabel={t("apikeys.chart.title")}
              data={formatted}
              xKey="label"
              height={CHART_HEIGHT}
              allowDecimals={false}
              valueFormatter={(v) => `${v}%`}
              yTickFormatter={(v) => `${v}%`}
              series={errorsSeries}
            />
          ) : (
            <ScripeAreaChart
              ariaLabel={t("apikeys.chart.title")}
              data={formatted}
              xKey="label"
              height={CHART_HEIGHT}
              valueFormatter={(v) => `${v}ms`}
              yTickFormatter={(v) => `${v}ms`}
              series={responseSeries}
            />
          )}
        </SectionState>
      </CardContent>
    </Card>
  );
}
