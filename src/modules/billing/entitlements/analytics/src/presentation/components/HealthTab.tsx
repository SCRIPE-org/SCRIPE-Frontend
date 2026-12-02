"use client";
/**
 * HealthTab — Tenant health scores table with risk indicators and summary.
 */
import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import {
  TanStackCrudTable,
  CellIdentity,
  CellProgress,
  CellNumeric,
  CellStatusDot,
  type DataGridColumn,
  type CellStatusDotTone,
} from "@core/crud";
import { Heart, AlertTriangle, ShieldCheck } from "lucide-react";
import type { TenantHealthScoresResponse } from "../../domain/entities/AnalyticsEntities";

interface HealthTabProps {
  healthData: TenantHealthScoresResponse;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (column: string, direction: "asc" | "desc") => void;
  onRefresh?: () => void;
}

interface TenantHealthRow {
  id: string;
  tenantId: string;
  tenantName: string;
  healthScore: number;
  scoreChange: number;
  riskLevel: string;
  mrrEnd: number;
  activeUserCount: number;
  totalUserCount: number;
  engagementRate: number;
}

const RISK_TONE: Record<string, CellStatusDotTone> = {
  Healthy: "success",
  Moderate: "warning",
  AtRisk: "danger",
};

const RISK_LABEL_KEY: Record<string, string> = {
  Healthy: "entitlements.analytics.health.riskHealthy",
  Moderate: "entitlements.analytics.health.riskModerate",
  AtRisk: "entitlements.analytics.health.riskAtRisk",
};

/**
 * Presentation UI component rendering the tenant health tab.
 */
export function HealthTab({
  healthData,
  page,
  pageSize,
  onPageChange,
  sortColumn,
  sortDirection,
  onSortChange,
  onRefresh,
}: HealthTabProps) {
  const { t, language } = useI18n();
  const intlLocale = resolveIntlLocale(language);

  const healthyCount = healthData.items.filter((i) => i.riskLevel === "Healthy").length;
  const moderateCount = healthData.items.filter((i) => i.riskLevel === "Moderate").length;
  const atRiskCount = healthData.items.filter((i) => i.riskLevel === "AtRisk").length;

  const summaryItems: StatGridItem[] = [
    {
      id: "healthy",
      label: t("entitlements.analytics.health.riskHealthy"),
      value: healthyCount.toLocaleString(intlLocale),
      icon: ShieldCheck,
      tone: "success",
    },
    {
      id: "moderate",
      label: t("entitlements.analytics.health.riskModerate"),
      value: moderateCount.toLocaleString(intlLocale),
      icon: AlertTriangle,
      tone: "warning",
    },
    {
      id: "at-risk",
      label: t("entitlements.analytics.health.riskAtRisk"),
      value: atRiskCount.toLocaleString(intlLocale),
      icon: Heart,
      tone: "danger",
    },
  ];

  const rows = useMemo<TenantHealthRow[]>(
    () =>
      healthData.items.map((item) => ({
        id: item.tenantId,
        tenantId: item.tenantId,
        tenantName: item.tenantName,
        healthScore: item.healthScore,
        scoreChange: item.scoreChange,
        riskLevel: item.riskLevel,
        mrrEnd: item.mrrEnd,
        activeUserCount: item.activeUserCount,
        totalUserCount: item.totalUserCount,
        engagementRate: item.engagementRate,
      })),
    [healthData.items]
  );

  const columns = useMemo<DataGridColumn<TenantHealthRow>[]>(
    () => [
      {
        key: "tenantName",
        label: t("entitlements.analytics.health.tenant"),
        priority: "core",
        locked: true,
        minWidth: 180,
        render: (_value, item) => <CellIdentity primary={item.tenantName} />,
      },
      {
        key: "healthScore",
        label: t("entitlements.analytics.health.score"),
        priority: "core",
        sortable: true,
        minWidth: 150,
        render: (_value, item) => (
          <CellProgress
            value={item.healthScore}
            variant={
              item.healthScore >= 70
                ? "success"
                : item.healthScore >= 40
                  ? "warning"
                  : "danger"
            }
          />
        ),
      },
      {
        key: "scoreChange",
        label: t("entitlements.analytics.health.change"),
        priority: "secondary",
        numeric: true,
        align: "end",
        minWidth: 110,
        render: (_value, item) => (
          <CellNumeric
            value={item.scoreChange}
            minimumFractionDigits={1}
            maximumFractionDigits={1}
            prefix={item.scoreChange > 0 ? "+" : undefined}
            tone={
              item.scoreChange > 0
                ? "positive"
                : item.scoreChange < 0
                  ? "negative"
                  : "muted"
            }
          />
        ),
      },
      {
        key: "riskLevel",
        label: t("entitlements.analytics.health.risk"),
        priority: "core",
        groupable: true,
        minWidth: 130,
        render: (_value, item) => (
          <CellStatusDot
            tone={RISK_TONE[item.riskLevel] ?? "neutral"}
            label={t(RISK_LABEL_KEY[item.riskLevel] ?? "entitlements.analytics.health.riskAtRisk")}
          />
        ),
      },
      {
        key: "mrrEnd",
        label: t("entitlements.analytics.health.mrr"),
        priority: "core",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 120,
        render: (_value, item) => (
          <CellNumeric
            value={item.mrrEnd}
            format="currency"
            currency="USD"
            minimumFractionDigits={0}
            maximumFractionDigits={0}
            emphasize
          />
        ),
      },
      {
        key: "engagementRate",
        label: t("entitlements.analytics.health.engagement"),
        priority: "secondary",
        numeric: true,
        align: "end",
        minWidth: 140,
        render: (_value, item) => (
          <CellNumeric
            value={item.engagementRate}
            format="percent"
            maximumFractionDigits={0}
            prefix={`${item.activeUserCount}/${item.totalUserCount}`}
            tone="muted"
          />
        ),
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-nx-ink">
          {t("entitlements.analytics.health.title")}
        </h2>
        <span className="text-xs font-medium text-nx-ink-3 tabular-nums">
          {t("entitlements.analytics.periods.tenantCount", {
            count: String(healthData.totalCount),
          })}
        </span>
      </div>

      <StatGrid items={summaryItems} columns={3} />

      <TanStackCrudTable
        tableId="billing.health-scores"
        data={rows}
        columns={columns}
        enableResponsiveColumns
        enableDensityToggle
        sortColumn={sortColumn}
        sortDirection={sortDirection}
        onSortChange={onSortChange}
        onRefresh={onRefresh}
        getRowHref={(item) => `/tenants/${encodeURIComponent(item.tenantId)}`}
        pagination={{
          page,
          pageSize,
          totalCount: healthData.totalCount,
          onPageChange,
        }}
        emptyLabel={t("entitlements.analytics.health.noData")}
      />
    </div>
  );
}
