/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import React, { useMemo } from "react";
import { Activity } from "lucide-react";
import { Card, CardHeader, CardDescription, CardContent } from "@core/ui/card";
import { ChartCardSkeleton } from "@core/ui/skeleton-composites";
import { useI18n } from "@core/providers/i18n-provider";
import { ScripePieChart } from "@core/ui/chart";

interface StatusItem {
  status: string;
  count: number;
  percentage: number;
  fill: string;
}

interface TenantStatusDistributionProps {
  data: StatusItem[];
  isLoading: boolean;
  totalTenants: number;
}

/**
 * TenantStatusDistribution
 */
export function TenantStatusDistribution({
  data,
  isLoading,
  totalTenants,
}: TenantStatusDistributionProps) {
  const { t } = useI18n();

  const getStatusLabel = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
        return t("tenantAnalytics.status.active") || status;
      case "trial":
        return t("tenantAnalytics.status.trial") || status;
      case "suspended":
        return t("tenantAnalytics.status.suspended") || status;
      case "deactivated":
        return t("tenantAnalytics.status.deactivated") || status;
      default:
        return status;
    }
  };

  const chartData = useMemo(() => {
    return data.map((d) => ({
      name: getStatusLabel(d.status),
      value: d.count,
      color: d.fill,
    }));
  }, [data, t]);

  return (
    <Card className="flex h-full flex-col border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi">
      <CardHeader className="p-4 pb-2 sm:p-5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h2 className="text-balance text-sm font-bold leading-none tracking-tight text-nx-ink">
            {t("tenantAnalytics.status.title") || "Tenant Status"}
          </h2>
        </div>
        <CardDescription className="text-xs text-nx-ink-3">
          {t("tenantAnalytics.status.subtitle") ||
            "Operational and lifecycle distribution across all tenant workspaces"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex min-h-[240px] flex-1 flex-col justify-center p-4 pt-2 sm:p-5">
        {isLoading ? (
          <ChartCardSkeleton bare variant="donut" height={126} />
        ) : chartData.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-xs text-nx-ink-3">
            {t("tenantAnalytics.status.noData") || "No status data available"}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            {/* Donut chart */}
            <div className="relative h-[126px] w-[126px] shrink-0">
              <ScripePieChart
                ariaLabel={t("tenantAnalytics.status.title") || "Tenant Status"}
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
                      {t("tenantAnalytics.status.tenants") || "Tenants"}
                    </span>
                  </>
                }
              />
            </div>

            {/* Legend list */}
            <div className="w-full min-w-0 flex-1 space-y-2">
              {data.map((item) => (
                <div key={item.status} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.fill }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-[11px] font-medium text-nx-ink sm:text-xs">
                      {getStatusLabel(item.status)}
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
