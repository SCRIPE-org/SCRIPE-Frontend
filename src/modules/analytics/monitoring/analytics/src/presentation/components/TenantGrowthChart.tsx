"use client";

import React, { useMemo } from "react";
import { TrendingUp } from "lucide-react";
import { Card, CardHeader, CardDescription, CardContent } from "@core/ui/card";
import { ChartCardSkeleton } from "@core/ui/skeleton-composites";
import { useI18n } from "@core/providers/i18n-provider";
import { ScripeComposedChart } from "@core/ui/chart";
import type { TenantGrowthPoint } from "../../domain/entities/AnalyticsEntities";

interface TenantGrowthChartProps {
  data: TenantGrowthPoint[];
  isLoading: boolean;
  timeRangeLabel: string;
}

/**
 * TenantGrowthChart
 */
export function TenantGrowthChart({ data, isLoading, timeRangeLabel }: TenantGrowthChartProps) {
  const { t } = useI18n();

  const formattedData = useMemo(() => {
    return data.map((d) => {
      const parsed = /^\d{4}-\d{2}-\d{2}/.test(d.date) ? new Date(d.date) : null;
      const shortDate =
        parsed && !Number.isNaN(parsed.getTime())
          ? parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" })
          : d.date;
      return {
        ...d,
        displayDate: shortDate,
      };
    });
  }, [data]);

  return (
    <Card className="flex h-full flex-col border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi">
      <CardHeader className="p-4 pb-2 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <h2 className="text-balance text-sm font-bold leading-none tracking-tight text-nx-ink">
                {t("tenantAnalytics.growth.title") || "Tenant Growth"}
              </h2>
            </div>
            <CardDescription className="text-xs text-nx-ink-3">
              {t("tenantAnalytics.growth.subtitle") ||
                `Total tenants and new tenants over time (${timeRangeLabel.toLowerCase()})`}
            </CardDescription>
          </div>

          {/* Legend indicator */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-nx-ink-3 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span>{t("tenantAnalytics.growth.totalTenants") || "Total Tenants"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-info" />
              <span>{t("tenantAnalytics.growth.newTenants") || "New Tenants"}</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex min-h-[220px] flex-1 flex-col justify-between p-4 pt-2 sm:p-5">
        {isLoading ? (
          <ChartCardSkeleton bare variant="bar" height={220} />
        ) : formattedData.length === 0 ? (
          <div className="flex h-[220px] flex-1 items-center justify-center text-xs text-nx-ink-3">
            {t("tenantAnalytics.growth.noData") || "No tenant growth data in this time range"}
          </div>
        ) : (
          <div className="h-[220px] w-full flex-1">
            <ScripeComposedChart
              ariaLabel={t("tenantAnalytics.growth.title") || "Tenant Growth"}
              data={formattedData}
              xKey="displayDate"
              height={220}
              allowDecimals={false}
              series={[
                {
                  key: "newTenants",
                  label: t("tenantAnalytics.growth.newTenants") || "New Tenants",
                  color: "hsl(var(--info))",
                  type: "bar",
                  barMaxWidth: 16,
                  barOpacity: 0.85,
                  barRadius: [3, 3, 0, 0],
                },
                {
                  key: "totalTenants",
                  label: t("tenantAnalytics.growth.totalTenants") || "Total Tenants",
                  color: "hsl(var(--primary))",
                  type: "area",
                  smooth: true,
                  lineWidth: 2.5,
                  showSymbol: true,
                  areaOpacity: 0.25,
                  areaEndOpacity: 0,
                },
              ]}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
