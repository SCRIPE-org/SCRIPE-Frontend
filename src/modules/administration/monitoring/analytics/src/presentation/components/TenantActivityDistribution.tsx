/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import React, { useMemo } from "react";
import { Zap } from "lucide-react";
import { Card, CardHeader, CardDescription, CardContent } from "@core/ui/card";
import { ChartCardSkeleton } from "@core/ui/skeleton-composites";
import { useI18n } from "@core/providers/i18n-provider";
import { ScripePieChart } from "@core/ui/chart";
import type { ActivityDistributionItem } from "../../domain/entities/AnalyticsEntities";

interface TenantActivityDistributionProps {
  data: ActivityDistributionItem[];
  isLoading: boolean;
  totalTenants: number;
}

/**
 * TenantActivityDistribution
 */
export function TenantActivityDistribution({
  data,
  isLoading,
  totalTenants,
}: TenantActivityDistributionProps) {
  const { t } = useI18n();

  const getActivityLabel = (level: string, defaultLabel: string) => {
    switch (level.toLowerCase()) {
      case "highly_active":
      case "high":
        return t("tenantAnalytics.activity.highlyActive") || defaultLabel;
      case "moderately_active":
      case "moderate":
        return t("tenantAnalytics.activity.moderatelyActive") || defaultLabel;
      case "low_activity":
      case "low":
        return t("tenantAnalytics.activity.lowActivity") || defaultLabel;
      case "inactive":
        return t("tenantAnalytics.activity.inactive") || defaultLabel;
      default:
        return defaultLabel;
    }
  };

  const chartData = useMemo(() => {
    return data.map((d) => ({
      name: getActivityLabel(d.level, d.label),
      value: d.count,
      color: d.fill,
    }));
  }, [data, t]);

  return (
    <Card className="flex h-full flex-col border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi">
      <CardHeader className="p-4 pb-2 sm:p-5">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-primary" />
          <h2 className="text-balance text-sm font-bold leading-none tracking-tight text-nx-ink">
            {t("tenantAnalytics.activity.title") || "Tenant Activity Distribution"}
          </h2>
        </div>
        <CardDescription className="text-xs text-nx-ink-3">
          {t("tenantAnalytics.activity.subtitle") ||
            "Engagement level based on authentication frequency and active seats"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex min-h-[220px] flex-1 flex-col justify-center p-4 pt-2 sm:p-5">
        {isLoading ? (
          <ChartCardSkeleton bare variant="donut" height={126} />
        ) : chartData.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-xs text-nx-ink-3">
            {t("tenantAnalytics.activity.noData") || "No activity data available"}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            {/* Donut chart with center text */}
            <div className="relative h-[126px] w-[126px] shrink-0">
              <ScripePieChart
                ariaLabel={t("tenantAnalytics.activity.title") || "Tenant Activity Distribution"}
                data={chartData}
                height={126}
                innerRadius={38}
                outerRadius={54}
                padAngle={3}
                centerOverlay={
                  <>
                    <span className="text-lg font-black tabular-nums text-nx-ink">
                      {totalTenants}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-nx-ink-3">
                      {t("tenantAnalytics.activity.tenants") || "Tenants"}
                    </span>
                  </>
                }
              />
            </div>

            {/* Legend list */}
            <div className="w-full min-w-0 flex-1 space-y-2">
              {data.map((item) => (
                <div key={item.level} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.fill }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-[11px] font-medium text-nx-ink sm:text-xs">
                      {getActivityLabel(item.level, item.label)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums text-nx-ink-3">
                    <span className="font-bold text-nx-ink">{item.count}</span>
                    <bdi dir="ltr" className="text-[11px] text-nx-ink-3">
                      ({item.percentage}%)
                    </bdi>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
