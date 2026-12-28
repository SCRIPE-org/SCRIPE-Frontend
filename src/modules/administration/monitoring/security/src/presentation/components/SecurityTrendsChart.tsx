"use client";

import React, { useMemo, memo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart } from "@core/ui/chart";
import { Activity } from "lucide-react";
import { formatDateUtc } from "@core/common/utils";
import type { LoginActivityPoint } from "../../domain/entities/SecurityEntities";

interface SecurityTrendsChartProps {
  data: LoginActivityPoint[];
  isLoading: boolean;
  onRetry?: () => void;
  cardClasses?: string;
}

/**
 * SecurityTrendsChart
 */
export const SecurityTrendsChart = memo(function SecurityTrendsChart({
  data,
  isLoading,
  onRetry,
  cardClasses,
}: SecurityTrendsChartProps) {
  const { t } = useI18n();

  const series = useMemo(
    () => [
      {
        key: "success",
        label: t("security.trends.successLogins") || "Successful Logins",
        color: "hsl(var(--primary))",
        areaOpacity: 0.25,
        areaEndOpacity: 0,
        lineWidth: 2,
      },
      {
        key: "failed",
        label: t("security.trends.failedLogins") || "Failed Logins",
        color: "hsl(var(--destructive))",
        areaOpacity: 0.35,
        areaEndOpacity: 0,
        lineWidth: 2,
      },
    ],
    [t],
  );

  const chartData = useMemo(() => {
    return data.map((d) => ({
      date: formatDateUtc(d.date),
      failed: d.failedCount,
      success: d.successCount,
      total: d.successCount + d.failedCount,
    }));
  }, [data]);

  return (
    <Card
      className={`flex h-full flex-col border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi ${cardClasses || ""}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                {t("security.trends.title") || "Security Trends"}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("security.trends.description") ||
                  "Daily authentication volume and failure trends across platform endpoints"}
              </CardDescription>
            </div>
          </div>

          {/* Quick legend pills */}
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-nx-ink-3">
              <span className="h-2 w-2 rounded-full bg-destructive" />
              <span>{t("security.trends.failed") || "Failed"}</span>
            </span>
            <span className="flex items-center gap-1.5 text-nx-ink-3">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span>{t("security.trends.success") || "Successful"}</span>
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-4">
        <SectionState
          isLoading={isLoading}
          onRetry={onRetry}
          isEmpty={chartData.length === 0}
          emptyMessage={
            t("security.trends.noData") || "No authentication activity recorded for this period."
          }
          height={260}
        >
          <ScripeAreaChart
            ariaLabel={t("security.trends.title") || "Security Trends"}
            data={chartData}
            xKey="date"
            height={260}
            allowDecimals={false}
            series={series}
          />
        </SectionState>
      </CardContent>
    </Card>
  );
});
