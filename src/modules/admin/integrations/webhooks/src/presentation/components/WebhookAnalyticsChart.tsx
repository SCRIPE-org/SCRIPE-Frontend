/**
 * WebhookAnalyticsChart
 *
 * Daily delivery stats chart with area/bar visualization.
 * Shows delivered vs failed deliveries and average latency over time.
 * Uses the governed Apache ECharts Canvas chart primitive.
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { EmptyState } from "@core/ui/empty-state";
import { ScripeAreaChart } from "@core/ui/chart";
import type { WebhookAnalytics } from "../../domain/entities/Webhook";
import { BarChart3, TrendingUp, Clock, Skull, RefreshCw } from "lucide-react";
import { formatUtc } from "@core/common/utils";

interface WebhookAnalyticsChartProps {
  analytics: WebhookAnalytics | null;
  isLoading: boolean;
}

/**
 * Presentation UI component rendering the webhook analytics chart.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function WebhookAnalyticsChart({ analytics, isLoading }: WebhookAnalyticsChartProps) {
  const { t } = useI18n();

  // Colour follows what the series actually represents: delivered is the
  // measured success token, failed is the measured destructive token — not a
  // categorical chart-N slot, since these two series ARE a status pair.
  const series = [
    {
      key: "delivered",
      label: t("webhooks.analytics.successfulDeliveries"),
      color: "hsl(var(--success))",
      stack: "1",
      areaOpacity: 0.3,
      areaEndOpacity: 0.02,
      lineWidth: 2,
    },
    {
      key: "failed",
      label: t("webhooks.analytics.failedDeliveries"),
      color: "hsl(var(--destructive))",
      stack: "1",
      areaOpacity: 0.3,
      areaEndOpacity: 0.02,
      lineWidth: 2,
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-nx-lg" />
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

  const summaryCards = [
    {
      label: t("webhooks.analytics.successRate"),
      value: analytics.totalEvents > 0 ? `${analytics.successRate.toFixed(1)}%` : "—",
      icon: TrendingUp,
      color:
        analytics.successRate >= 95
          ? "text-success"
          : analytics.successRate >= 80
            ? "text-warning"
            : "text-destructive",
      bg:
        analytics.successRate >= 95
          ? "bg-success/10"
          : analytics.successRate >= 80
            ? "bg-warning/10"
            : "bg-destructive/10",
    },
    {
      label: t("webhooks.analytics.avgLatency"),
      value: analytics.avgLatencyMs > 0 ? `${analytics.avgLatencyMs.toFixed(0)}ms` : "—",
      icon: Clock,
      color: "text-info",
      bg: "bg-info/10",
    },
    {
      label: t("webhooks.analytics.p95Latency"),
      value: analytics.p95LatencyMs > 0 ? `${analytics.p95LatencyMs.toFixed(0)}ms` : "—",
      icon: BarChart3,
      color: "text-nx-accent",
      bg: "bg-nx-accent-wash",
    },
    {
      label: t("webhooks.analytics.deadLettered"),
      value: analytics.deadLetteredCount.toLocaleString(),
      sub: analytics.retryingCount > 0 ? `${analytics.retryingCount} retrying` : undefined,
      icon: analytics.deadLetteredCount > 0 ? Skull : RefreshCw,
      color: analytics.deadLetteredCount > 0 ? "text-destructive" : "text-nx-ink-3",
      bg: analytics.deadLetteredCount > 0 ? "bg-destructive/10" : "bg-nx-raised",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <Card key={card.label}>
            <CardContent className="p-3.5">
              <div className="flex items-center gap-3">
                <div className={`rounded-nx-md p-2 ${card.bg} shrink-0`}>
                  <card.icon className={`h-4 w-4 ${card.color}`} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-bold tabular-nums leading-none tracking-tight">
                    {card.value}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-nx-ink-3">{card.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("webhooks.analytics.deliveryTrend")}</CardTitle>
          <CardDescription>{t("webhooks.analytics.last30days")}</CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex h-[250px] items-center justify-center">
              <EmptyState
                bare
                size="sm"
                icon={BarChart3}
                title={t("webhooks.analytics.noData")}
                description={t("webhooks.analytics.noDataDesc")}
              />
            </div>
          ) : (
            <ScripeAreaChart
              ariaLabel={t("webhooks.analytics.deliveryTrend")}
              data={chartData}
              xKey="date"
              height={250}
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
