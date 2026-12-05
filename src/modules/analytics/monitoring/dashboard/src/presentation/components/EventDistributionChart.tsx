"use client";

/**
 * Event Distribution Chart
 *
 * Pie/donut chart showing event type breakdown.
 */
import { useMemo, memo } from "react";
import type { EventTypeCount } from "../../domain/entities/DashboardEntities";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { SectionState } from "@core/ui/section-state";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  chartColor,
  type ChartConfig,
} from "@core/ui/chart";
import { Pie, PieChart, Cell } from "recharts";
import { PieChartIcon } from "lucide-react";

interface Props {
  data: EventTypeCount[];
  isLoading: boolean;
  error?: Error | null;
  onRetry?: () => void;
  chartPalette?: string[];
}

// The eight fixed --chart-* slots — slots 6-8 used to be raw hsl() literals
// outside the ladder (never checked for CVD-safety); reading them through
// chartColor() keeps every slot on the validated, theme-aware palette.
const COLORS = [1, 2, 3, 4, 5, 6, 7, 8].map((slot) => chartColor(slot));

/**
 * Exported constant defining parameters and fields for event distribution chart configurations.
 */
export const EventDistributionChart = memo(function EventDistributionChart({
  data,
  isLoading,
  error,
  onRetry,
  chartPalette,
}: Props) {
  const { t } = useI18n();

  // Use theme palette if provided, otherwise default COLORS
  const colors = chartPalette && chartPalette.length >= 5 ? chartPalette : COLORS;

  const chartConfig = useMemo<ChartConfig>(() => {
    const config: ChartConfig = {};
    data.forEach((item, index) => {
      config[item.eventType] = {
        label: item.eventType,
        color: colors[index % colors.length],
      };
    });
    return config;
  }, [data, colors]);

  const chartData = useMemo(
    () =>
      data.map((item, index) => ({
        name: item.eventType,
        value: item.count,
        fill: colors[index % colors.length],
      })),
    [data, colors],
  );

  const totalEvents = useMemo(() => data.reduce((sum, item) => sum + item.count, 0), [data]);

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <PieChartIcon className="h-5 w-5 text-nx-ink-2" aria-hidden="true" />
          <div>
            <CardTitle>{t("dashboard.eventDistribution.title")}</CardTitle>
            <CardDescription>{t("dashboard.eventDistribution.description")}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <SectionState
          isLoading={isLoading}
          error={error}
          onRetry={onRetry}
          isEmpty={data.length === 0}
          height={300}
        >
          <div className="space-y-4">
            <ChartContainer config={chartConfig} className="h-[200px]">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ChartContainer>
            <div className="space-y-1.5">
              {data.slice(0, 5).map((item, index) => {
                const percentage =
                  totalEvents > 0 ? ((item.count / totalEvents) * 100).toFixed(1) : "0";
                return (
                  <div key={item.eventType} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: colors[index % colors.length] }}
                      />
                      <span className="truncate text-nx-ink-2">{item.eventType}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-nx-ink-3">{percentage}%</span>
                      <span className="font-medium tabular-nums text-nx-ink">
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
              {data.length > 5 && (
                <p className="text-center text-[10px] text-nx-ink-3">
                  {t("dashboard.eventDistribution.moreCount", { count: data.length - 5 })}
                </p>
              )}
            </div>
          </div>
        </SectionState>
      </CardContent>
    </Card>
  );
});
