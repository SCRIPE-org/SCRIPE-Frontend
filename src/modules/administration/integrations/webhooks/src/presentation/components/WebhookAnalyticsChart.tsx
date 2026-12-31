/**
 * WebhookAnalyticsChart
 *
 * Daily delivery stats chart with area visualization.
 * Shows delivered vs failed deliveries and latency summaries over the last 30 days.
 * Uses the governed Apache ECharts Canvas chart primitive with Nexus theme tokens.
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { SectionState } from "@core/ui/section-state";
import { Skeleton } from "@core/ui/skeleton";
import { ScripeAreaChart } from "@core/ui/chart";
import { cn, formatUtc, resolveIntlLocale } from "@core/common/utils";
import type { WebhookAnalytics } from "../../domain/entities/Webhook";
import { formatCompactCount } from "../webhookVisualMeta";
import { AlertOctagon, BarChart3, Clock, RefreshCw, TrendingUp } from "lucide-react";

interface WebhookAnalyticsChartProps {
  analytics: WebhookAnalytics | null;
  isLoading: boolean;
}

/**
 * Presentation UI component rendering the flat-matte webhook analytics summary and 30d trend.
 */
export function WebhookAnalyticsChart({ analytics, isLoading }: WebhookAnalyticsChartProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));

  const series = [
    {
      key: "delivered",
      label: t("webhooks.analytics.successfulDeliveries"),
      color: "var(--nx-accent-fill-border)",
      stack: "1",
      areaOpacity: 0.34,
      areaEndOpacity: 0.02,
      lineWidth: 2,
    },
    {
      key: "failed",
      label: t("webhooks.analytics.failedDeliveries"),
      color: "var(--nx-danger)",
      stack: "1",
      areaOpacity: 0.16,
      areaEndOpacity: 0.01,
      lineWidth: 2,
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-nx-lg" />
          ))}
        </div>
        <Skeleton className="h-[300px] rounded-nx-lg" />
      </div>
    );
  }

  if (!analytics) return null;

  const chartData = analytics.dailyStats.map((d) => ({
    date: d.date,
    delivered: d.delivered,
    failed: d.failed,
    total: d.total,
    avgLatencyMs: d.avgLatencyMs,
  }));

  const rateClass =
    analytics.totalEvents === 0
      ? "text-nx-ink"
      : analytics.successRate >= 95
        ? "text-success"
        : analytics.successRate >= 80
          ? "text-warning"
          : "text-destructive";

  const msUnit = t("webhooks.flagship.kpi.msUnit");

  const summaryCards = [
    {
      label: t("webhooks.analytics.successRate"),
      value:
        analytics.totalEvents > 0 ? <bdi dir="ltr">{analytics.successRate.toFixed(1)}%</bdi> : "—",
      icon: TrendingUp,
      valueClass: rateClass,
    },
    {
      label: t("webhooks.analytics.avgLatency"),
      value:
        analytics.avgLatencyMs > 0 ? (
          <>
            <bdi dir="ltr">{numbers.format(Math.round(analytics.avgLatencyMs))}</bdi>{" "}
            <span className="text-sm font-medium text-nx-ink-3">{msUnit}</span>
          </>
        ) : (
          "—"
        ),
      icon: Clock,
      valueClass: "text-nx-ink",
    },
    {
      label: t("webhooks.analytics.p95Latency"),
      value:
        analytics.p95LatencyMs > 0 ? (
          <>
            <bdi dir="ltr">{numbers.format(Math.round(analytics.p95LatencyMs))}</bdi>{" "}
            <span className="text-sm font-medium text-nx-ink-3">{msUnit}</span>
          </>
        ) : (
          "—"
        ),
      icon: BarChart3,
      valueClass: "text-nx-ink",
    },
    {
      label: t("webhooks.analytics.deadLettered"),
      value: numbers.format(analytics.deadLetteredCount),
      sub:
        analytics.retryingCount > 0
          ? t("webhooks.analytics.retryingCount", { count: analytics.retryingCount })
          : undefined,
      icon: analytics.deadLetteredCount > 0 ? AlertOctagon : RefreshCw,
      valueClass: analytics.deadLetteredCount > 0 ? "text-destructive" : "text-nx-ink",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Flat-matte summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex flex-col justify-between gap-2.5 rounded-nx-lg border border-nx-line bg-nx-surface p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-nx-ink-2">{card.label}</span>
                <Icon
                  className="size-4 shrink-0 text-nx-ink-3"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <p
                  className={cn(
                    "text-2xl font-semibold leading-tight tabular-nums",
                    card.valueClass,
                  )}
                >
                  {card.value}
                </p>
                {card.sub && <p className="text-xs tabular-nums text-nx-ink-3">{card.sub}</p>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("webhooks.analytics.deliveryTrend")}</CardTitle>
          <CardDescription>{t("webhooks.analytics.last30days")}</CardDescription>
        </CardHeader>
        <CardContent>
          <SectionState
            isLoading={false}
            isEmpty={chartData.length === 0}
            emptyMessage={t("webhooks.analytics.noData")}
            emptyDescription={t("webhooks.analytics.noDataDesc")}
            height={250}
            skeletonType="chart"
          >
            <ScripeAreaChart
              ariaLabel={t("webhooks.analytics.deliveryTrend")}
              data={chartData}
              xKey="date"
              height={250}
              showLegend
              showLatestMarker
              yTickFormatter={(value) => formatCompactCount(value, language)}
              xTickFormatter={(value) => {
                try {
                  return formatUtc(value, "MMM d");
                } catch {
                  return value;
                }
              }}
              tooltipLabelFormatter={(value) => {
                try {
                  return formatUtc(value, "MMM d, yyyy");
                } catch {
                  return value;
                }
              }}
              series={series}
            />
          </SectionState>
        </CardContent>
      </Card>
    </div>
  );
}
