"use client";

import { Activity, AlertTriangle, KeyRound, ShieldOff, Zap } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { formatUtc, resolveIntlLocale } from "@core/common/utils";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import { StatusPillTabs, type StatusPillTabItem } from "@core/ui/status-pill-tabs";
import { ScripeSparkline } from "@core/ui/chart";
import type { ApiKey } from "../../domain/entities/ApiKey";
import type { ApiKeyDashboardSummary } from "../../domain/entities/ApiKeyInsights";
import { formatCompactCount } from "../apiKeyVisualMeta";

type Status = ApiKey["status"];
export type ApiKeyFilterTab = "all" | "active" | "near_limit" | "expired" | "revoked" | "unknown";

interface ApiKeyPageSummaryProps {
  items: readonly ApiKey[];
  summary: ApiKeyDashboardSummary | null;
  summaryLoading: boolean;
  selected: Status | null;
  nearLimitOnly: boolean;
  onSelect: (status: Status | null, nearLimit?: boolean) => void;
  days?: number;
}

export function ApiKeyPageSummary({
  items,
  summary,
  summaryLoading,
  selected,
  nearLimitOnly,
  onSelect,
  days = 30,
}: ApiKeyPageSummaryProps) {
  const { t, language = "en" } = useI18n();
  const number = new Intl.NumberFormat(resolveIntlLocale(language));

  const pageCounts: Record<Status, number> = { active: 0, revoked: 0, expired: 0, unknown: 0 };
  for (const item of items) pageCounts[item.status]++;

  const totalKeys = summary ? summary.totalKeys : items.length;
  const activeKeys = summary ? summary.activeKeys : pageCounts.active;
  const activeSharePct = summary
    ? Math.round(summary.activeSharePct)
    : totalKeys > 0
      ? Math.round((activeKeys / totalKeys) * 100)
      : 0;
  const nearLimitCount = summary ? summary.nearLimitCount : 0;
  const expiredKeys = summary ? summary.expiredKeys : pageCounts.expired;
  const revokedKeys = summary ? summary.revokedKeys : pageCounts.revoked;
  const endedCount = expiredKeys + revokedKeys;

  const sparklineValues = (summary?.dailyTrend ?? []).map((point) => point.requests);
  const sparklineLabels = (summary?.dailyTrend ?? []).map((point) => {
    try {
      return formatUtc(point.date, "MMM d");
    } catch {
      return point.date;
    }
  });

  const kpis: StatGridItem[] = [
    {
      id: "total",
      label: t("apikeys.flagship.kpi.totalKeys"),
      value: number.format(totalKeys),
      subtitle: t("apikeys.flagship.kpi.acrossEnvs"),
      icon: KeyRound,
      featured: true,
      compact: true,
    },
    {
      id: "active",
      label: t("apikeys.flagship.kpi.activeKeys"),
      value: number.format(activeKeys),
      subtitle: t("apikeys.flagship.kpi.ofTotal", { pct: activeSharePct }),
      icon: Zap,
      tone: "info",
      compact: true,
      progress: {
        value: activeSharePct,
        max: 100,
        variant: "default",
        label: t("apikeys.flagship.kpi.activeKeys"),
      },
    },
    {
      id: "requests",
      label: t("apikeys.flagship.kpi.totalRequests", { days }),
      value: summary ? formatCompactCount(summary.totalRequestsPeriod, language) : "—",
      icon: Activity,
      tone: "neutral",
      compact: true,
      isLoading: summaryLoading && !summary,
      trend:
        summary && summary.deltaPct !== null
          ? { value: Number(summary.deltaPct.toFixed(1)) }
          : undefined,
      sparkline: (
        <ScripeSparkline
          values={sparklineValues}
          labels={sparklineLabels}
          ariaLabel={t("apikeys.flagship.kpi.totalRequests", { days })}
          tone="accent"
          height={34}
          isLoading={summaryLoading && !summary}
          periodColumnLabel={t("apikeys.flagship.kpi.daysWindow", { days })}
          valueColumnLabel={t("apikeys.flagship.detail.requests")}
          valueFormatter={(v) => formatCompactCount(v, language)}
        />
      ),
    },
    {
      id: "near-limit",
      label: t("apikeys.flagship.kpi.nearLimits"),
      value: summary ? number.format(nearLimitCount) : "—",
      subtitle: t("apikeys.flagship.kpi.nearLimitsHint"),
      icon: AlertTriangle,
      tone: nearLimitCount > 0 ? "warning" : "neutral",
      compact: true,
      active: nearLimitOnly,
      action: {
        label: t("apikeys.flagship.kpi.viewAction"),
        onClick: () => onSelect(null, true),
      },
    },
    {
      id: "ended",
      label: t("apikeys.flagship.kpi.revokedExpired"),
      value: number.format(endedCount),
      subtitle: t("apikeys.list.endedHint", {
        expired: number.format(expiredKeys),
        revoked: number.format(revokedKeys),
      }),
      icon: ShieldOff,
      tone: endedCount > 0 ? "danger" : "neutral",
      compact: true,
      active: selected === "revoked" || selected === "expired",
      action: {
        label: t("apikeys.flagship.kpi.viewAction"),
        onClick: () => onSelect(revokedKeys > 0 ? "revoked" : "expired", false),
      },
    },
  ];

  const activeTab: ApiKeyFilterTab = nearLimitOnly
    ? "near_limit"
    : selected === null
      ? "all"
      : selected;

  const tabs: StatusPillTabItem[] = [
    {
      key: "all",
      label: t("apikeys.flagship.statusPills.all"),
      count: totalKeys,
      tone: "neutral",
    },
    {
      key: "active",
      label: t("apikeys.flagship.statusPills.active"),
      count: activeKeys,
      tone: "success",
    },
    ...(summary || nearLimitOnly
      ? [
          {
            key: "near_limit",
            label: t("apikeys.flagship.statusPills.nearLimit"),
            count: nearLimitCount,
            tone: "warning" as const,
          },
        ]
      : []),
    {
      key: "expired",
      label: t("apikeys.flagship.statusPills.expired"),
      count: expiredKeys,
      tone: "warning",
    },
    {
      key: "revoked",
      label: t("apikeys.flagship.statusPills.revoked"),
      count: revokedKeys,
      tone: "danger",
    },
    ...(pageCounts.unknown > 0 || activeTab === "unknown"
      ? [
          {
            key: "unknown",
            label: t("apikeys.status.unknown"),
            count: pageCounts.unknown,
            tone: "neutral" as const,
          },
        ]
      : []),
  ];

  const handleTabChange = (key: string) => {
    if (key === "all") onSelect(null, false);
    else if (key === "near_limit") onSelect(null, true);
    else onSelect(key as Status, false);
  };

  return (
    <div className="space-y-4">
      <StatGrid items={kpis} columns={5} />
      <StatusPillTabs
        items={tabs}
        activeKey={activeTab}
        onChange={handleTabChange}
        ariaLabel={t("apikeys.list.filter")}
        loading={summaryLoading && !summary}
      />
    </div>
  );
}
