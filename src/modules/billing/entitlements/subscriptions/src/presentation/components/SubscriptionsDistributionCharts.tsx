"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { ScripeBarChart, ScripePieChart, chartColor } from "@core/ui/chart";
import { Users, CreditCard, BarChart3 } from "lucide-react";

interface DistItem {
  status?: string;
  type?: string;
  count: number;
  percentage: number;
  color: string;
}

interface EditionRevenueItem {
  edition: string;
  revenue: number;
  percentage: number;
  color: string;
}

interface SubscriptionsDistributionChartsProps {
  statusDistribution: DistItem[];
  typeDistribution: DistItem[];
  revenueByEdition: EditionRevenueItem[];
  totalCount: number;
  formatDisplay: (amount: number, currency: string) => string;
  t: (key: string) => string;
}

// Fixed entity → categorical-slot assignments, so a status/type keeps the
// same colour no matter where it currently ranks in the sorted list (the
// slot order itself is the CVD-safety mechanism — see @core/ui/chart).
const STATUS_SLOT: Record<string, number> = {
  Active: 2,
  Trialing: 1,
  Suspended: 3,
  Canceled: 5,
  Expired: 6,
  GracePeriod: 4,
};

const TYPE_SLOT: Record<string, number> = {
  Monthly: 1,
  Yearly: 4,
  Lifetime: 7,
  Trial: 8,
  AddOn: 6,
};

/**
 * Presentation UI component rendering the subscriptions distribution charts.
 * Status/type donuts plus a revenue-by-edition horizontal bar through governed
 * Apache ECharts Canvas primitives so chrome is token-driven and RTL-safe.
 */
export function SubscriptionsDistributionCharts({
  statusDistribution,
  typeDistribution,
  revenueByEdition,
  totalCount,
  formatDisplay,
  t,
}: SubscriptionsDistributionChartsProps) {
  const statusPieData = statusDistribution.map((item) => ({
    status: item.status,
    name: t(`tenant.statusLabel.${item.status?.toLowerCase()}`) || item.status || "",
    value: item.count,
    percentage: item.percentage,
    color: chartColor(item.status ? (STATUS_SLOT[item.status] ?? 8) : 8),
  }));

  const typePieData = typeDistribution.map((item) => ({
    type: item.type,
    name: t(`tenant.typeLabel.${item.type?.toLowerCase()}`) || item.type || "",
    value: item.count,
    percentage: item.percentage,
    color: chartColor(item.type ? (TYPE_SLOT[item.type] ?? 8) : 8),
  }));

  const revenueBars = revenueByEdition.slice(0, 5).map((item) => ({
    edition: item.edition,
    revenue: item.revenue,
    percentage: item.percentage,
  }));

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {/* Status Distribution */}
      <Card>
        <CardHeader className="border-b border-nx-line pb-3">
          <CardTitle className="flex items-center gap-2 text-sm tracking-tight">
            <Users className="h-4 w-4 text-nx-ink-3" aria-hidden="true" />
            {t("dashboard.chart.statusDist")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-[120px] w-[120px] shrink-0">
              <ScripePieChart
                ariaLabel={t("dashboard.chart.statusDist")}
                data={statusPieData}
                height={120}
                innerRadius={36}
                outerRadius={56}
                padAngle={3}
                centerOverlay={
                  <>
                    <span className="text-lg font-semibold tabular-nums tracking-tight text-nx-ink">
                      {totalCount}
                    </span>
                    <span className="text-[11px] font-semibold uppercase text-nx-ink-3">
                      {t("common.total")}
                    </span>
                  </>
                }
              />
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {statusPieData.map((item) => (
                <div
                  key={item.status}
                  className="flex items-center justify-between text-xs font-medium"
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-nx-ink-2">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-nx-ink">{item.value}</span>
                    <span className="w-12 text-end text-[11px] text-nx-ink-3">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Type Distribution */}
      <Card>
        <CardHeader className="border-b border-nx-line pb-3">
          <CardTitle className="flex items-center gap-2 text-sm tracking-tight">
            <CreditCard className="h-4 w-4 text-nx-ink-3" aria-hidden="true" />
            {t("dashboard.chart.typeDist")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-[120px] w-[120px] shrink-0">
              <ScripePieChart
                ariaLabel={t("dashboard.chart.typeDist")}
                data={typePieData}
                height={120}
                innerRadius={36}
                outerRadius={56}
                padAngle={3}
                centerOverlay={
                  <>
                    <span className="text-lg font-semibold tabular-nums tracking-tight text-nx-ink">
                      {totalCount}
                    </span>
                    <span className="text-[11px] font-semibold uppercase text-nx-ink-3">
                      {t("common.total")}
                    </span>
                  </>
                }
              />
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {typePieData.map((item) => (
                <div
                  key={item.type}
                  className="flex items-center justify-between text-xs font-medium"
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-nx-ink-2">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-nx-ink">{item.value}</span>
                    <span className="w-12 text-end text-[11px] text-nx-ink-3">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Revenue by Edition */}
      <Card>
        <CardHeader className="border-b border-nx-line pb-3">
          <CardTitle className="flex items-center gap-2 text-sm tracking-tight">
            <BarChart3 className="h-4 w-4 text-nx-ink-3" aria-hidden="true" />
            {t("dashboard.chart.revenueByEdition")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {revenueBars.length === 0 ? (
            <div className="flex h-36 items-center justify-center text-sm font-medium text-nx-ink-3">
              {t("common.noData")}
            </div>
          ) : (
            <div className="h-[140px] w-full">
              <ScripeBarChart
                ariaLabel={t("dashboard.chart.revenueByEdition")}
                data={revenueBars}
                xKey="edition"
                orientation="horizontal"
                showValueAxis={false}
                showGrid={false}
                height={140}
                gridPadding={{ left: 12, right: 16, top: 8, bottom: 8 }}
                valueFormatter={(v) => formatDisplay(v, "USD")}
                series={[
                  {
                    key: "revenue",
                    label: t("entSubscriptions.amount"),
                    color: chartColor(1),
                    barRadius: [0, 4, 4, 0],
                  },
                ]}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
