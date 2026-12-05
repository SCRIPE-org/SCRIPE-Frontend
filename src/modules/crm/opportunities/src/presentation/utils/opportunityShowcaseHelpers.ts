"use client";

import type { CrudStatusTabItem, StatGridItem } from "@core/crud/components/generic-crud-view";
import type { CellStatusDotTone } from "@core/crud/cells";
import { resolveIntlLocale } from "@core/common/utils";
import { BarChart3, Briefcase, Coins, Target } from "lucide-react";
import type {
  CrmOpportunity,
  OpportunityStatus,
  PipelineStageConfig,
} from "../../domain/entities/OpportunityEntity";

/** Client-refinable attribute filters surfaced in the Opportunities Filters Sheet. */
export interface OpportunityDrawerFilters {
  minAmount?: number;
  maxAmount?: number;
  source?: string;
  closeWindow?: "this_month" | "next_30" | "overdue";
}

function formatCompactMoney(amount: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency.trim().toUpperCase() || "SAR",
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

/** Maps a canonical or custom opportunity stage key to a measured Nexus CellStatusDot tone. */
export function resolveOpportunityStageDotTone(stageKey: string): CellStatusDotTone {
  switch (stageKey) {
    case "default.discovery":
      return "neutral";
    case "default.qualification":
      return "info";
    case "default.solution_fit":
      return "warning";
    case "default.proposal":
    case "default.negotiation":
      return "accent";
    case "default.closed_won":
      return "success";
    case "default.closed_lost":
      return "danger";
    default:
      return "neutral";
  }
}

const DEFAULT_STAGE_PROBABILITIES: Record<string, number> = {
  "default.discovery": 20,
  "default.qualification": 35,
  "default.solution_fit": 50,
  "default.proposal": 60,
  "default.negotiation": 75,
  "default.closed_won": 100,
  "default.closed_lost": 0,
};

/** Resolves display win probability (0..100) from pipeline stage config or status fallback. */
export function resolveOpportunityProbability(
  opp: Pick<CrmOpportunity, "stageKey" | "status">,
  stageProbMap?: ReadonlyMap<string, number>,
): number {
  if (opp.status === "Won") return 100;
  if (opp.status === "Lost") return 0;
  const fromPipeline = stageProbMap?.get(opp.stageKey);
  if (typeof fromPipeline === "number" && Number.isFinite(fromPipeline)) {
    return Math.min(100, Math.max(0, Math.round(fromPipeline)));
  }
  const fallback = Object.hasOwn(DEFAULT_STAGE_PROBABILITIES, opp.stageKey)
    ? DEFAULT_STAGE_PROBABILITIES[opp.stageKey]
    : 50;
  return fallback;
}

/** Builds the 4 compact KPI strip figures for the CRM Opportunities workspace. */
export function buildOpportunitiesKpiItems(params: {
  items: readonly CrmOpportunity[];
  totalCount: number;
  pipelineStages?: readonly PipelineStageConfig[];
  baseCurrency: string;
  convertAmount: (amount: number, from: string, to: string) => number;
  language: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}): StatGridItem[] {
  const { items, totalCount, pipelineStages, baseCurrency, convertAmount, language, t } = params;
  const intlLocale = resolveIntlLocale(language);

  const stageProbMap = new Map<string, number>();
  for (const stg of pipelineStages ?? []) {
    if (typeof stg.winProbabilityPercent === "number") {
      stageProbMap.set(stg.stageKey, stg.winProbabilityPercent);
    }
  }

  let openDealsCount = 0;
  let openPipelineSum = 0;
  let weightedSum = 0;
  let wonCount = 0;
  let lostCount = 0;

  for (const opp of items) {
    if (opp.status === "Won") wonCount += 1;
    else if (opp.status === "Lost") lostCount += 1;
    else openDealsCount += 1;

    if (
      opp.status === "Open" &&
      opp.estimatedAmount != null &&
      !opp.maskedFieldKeys?.includes("estimatedAmount")
    ) {
      const converted = convertAmount(
        Number(opp.estimatedAmount),
        opp.currencyCode || "SAR",
        baseCurrency,
      );
      openPipelineSum += converted;
      const prob = stageProbMap.get(opp.stageKey) ?? 50;
      weightedSum += converted * (prob / 100);
    }
  }

  const closedTotal = wonCount + lostCount;
  const winRatePct = closedTotal > 0 ? Math.round((wonCount / closedTotal) * 100) : 0;

  return [
    {
      label: t("crmOpportunities.kpi.openPipeline", { defaultValue: "Open pipeline" }),
      value: formatCompactMoney(openPipelineSum, baseCurrency, intlLocale),
      icon: Coins,
    },
    {
      label: t("crmOpportunities.kpi.openDeals", { defaultValue: "Open deals" }),
      value: openDealsCount > 0 || items.length > 0 ? openDealsCount : totalCount,
      icon: Briefcase,
    },
    {
      label: t("crmOpportunities.kpi.weightedValue", { defaultValue: "Weighted value" }),
      value: formatCompactMoney(weightedSum, baseCurrency, intlLocale),
      icon: BarChart3,
    },
    {
      label: t("crmOpportunities.kpi.winRate", { defaultValue: "Win rate" }),
      value: `${winRatePct}%`,
      icon: Target,
    },
  ];
}

/** Builds underline status tabs for the CRM Opportunities list/board workspace. */
export function buildOpportunitiesStatusTabs(params: {
  items: readonly CrmOpportunity[];
  totalCount: number;
  t: (key: string, params?: Record<string, string | number>) => string;
}): CrudStatusTabItem[] {
  const { items, totalCount, t } = params;
  const openCount = items.filter((o) => o.status === "Open").length;
  const wonCount = items.filter((o) => o.status === "Won").length;
  const lostCount = items.filter((o) => o.status === "Lost").length;

  return [
    {
      key: "all",
      label: t("crmOpportunities.actions.allStatuses"),
      count: totalCount || items.length,
    },
    {
      key: "Open",
      label: t("crmOpportunities.status.open"),
      count: openCount,
      tone: "info",
    },
    {
      key: "Won",
      label: t("crmOpportunities.status.won"),
      count: wonCount,
      tone: "success",
    },
    {
      key: "Lost",
      label: t("crmOpportunities.status.lost"),
      count: lostCount,
      tone: "danger",
    },
  ];
}

/** Counts active Opportunities filters across stage, status, value range, source, and close window. */
export function countActiveOpportunityFilters(
  stageFilter: string | undefined,
  statusFilter: OpportunityStatus | undefined,
  drawerFilters: OpportunityDrawerFilters,
): number {
  return (
    (stageFilter ? 1 : 0) +
    (statusFilter ? 1 : 0) +
    (drawerFilters.minAmount !== undefined ? 1 : 0) +
    (drawerFilters.maxAmount !== undefined ? 1 : 0) +
    (drawerFilters.source ? 1 : 0) +
    (drawerFilters.closeWindow ? 1 : 0)
  );
}

/** Applies drawer attribute filters (amount bounds, source, close window) cleanly on fetched rows. */
export function filterOpportunitiesLocally(
  items: readonly CrmOpportunity[],
  filters: OpportunityDrawerFilters,
): CrmOpportunity[] {
  const { minAmount, maxAmount, source, closeWindow } = filters;
  if (minAmount === undefined && maxAmount === undefined && !source && !closeWindow) {
    return items as CrmOpportunity[];
  }
  const now = new Date();
  const next30 = new Date(now.getTime() + 30 * 86_400_000);
  return items.filter((opp) => {
    if (minAmount !== undefined && (opp.estimatedAmount == null || opp.estimatedAmount < minAmount))
      return false;
    if (maxAmount !== undefined && (opp.estimatedAmount == null || opp.estimatedAmount > maxAmount))
      return false;
    if (source && (opp.directCreateSource || "") !== source) return false;
    if (closeWindow) {
      if (!opp.targetCloseDate) return false;
      const closeDate = new Date(opp.targetCloseDate);
      if (Number.isNaN(closeDate.getTime())) return false;
      if (closeWindow === "overdue" && !(closeDate < now && opp.status === "Open")) return false;
      if (closeWindow === "next_30" && !(closeDate >= now && closeDate <= next30)) return false;
      if (
        closeWindow === "this_month" &&
        !(
          closeDate.getUTCFullYear() === now.getUTCFullYear() &&
          closeDate.getUTCMonth() === now.getUTCMonth()
        )
      ) {
        return false;
      }
    }
    return true;
  });
}
