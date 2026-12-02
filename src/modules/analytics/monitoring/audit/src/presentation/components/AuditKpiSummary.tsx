"use client";

import React from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  Server,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Skeleton } from "@core/ui/skeleton";

interface AuditKpis {
  totalEvents: number;
  todayActionCount: number;
  yesterdayActionCount: number;
  todayTrendPercentage: number;
  todayModuleCount: number;
  failedEventsCount: number;
}

interface AuditKpiSummaryProps {
  kpis: AuditKpis;
  isLoading: boolean;
  hasActiveFilters: boolean;
  activeFilterCount: number;
}

/**
 * AuditKpiSummary — Calm, compact flat ruled strip for key audit trail metrics.
 */
export function AuditKpiSummary({
  kpis,
  isLoading,
  hasActiveFilters,
  activeFilterCount,
}: AuditKpiSummaryProps) {
  const { t, language } = useI18n();
  const intlLocale = resolveIntlLocale(language);

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface">
        <div className="-ms-px -mt-px grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border-s border-t border-nx-line px-4 py-2.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-2 h-5 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isTrendPositive = kpis.todayTrendPercentage >= 0;

  return (
    <div className="overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface">
      <ul
        className="-ms-px -mt-px grid list-none grid-cols-1 p-0 sm:grid-cols-2 lg:grid-cols-4"
        aria-label={t("audit.title") || "Audit Log"}
      >
        {/* 1. Total Audit Events */}
        <li className="flex items-start gap-2.5 border-s border-t border-nx-line px-4 py-2.5">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-xs font-medium text-nx-ink-3">
              {t("audit.kpis.totalEvents") || "Total Events"}
            </span>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-lg font-semibold tabular-nums leading-none text-nx-ink">
                {kpis.totalEvents.toLocaleString(intlLocale)}
              </span>
              {hasActiveFilters && (
                <span className="text-xs font-medium tabular-nums text-nx-accent">
                  {activeFilterCount}{" "}
                  {t("audit.kpis.activeFilters") ||
                    (activeFilterCount === 1 ? "filter" : "filters")}
                </span>
              )}
            </div>
          </div>
        </li>

        {/* 2. Today's Activity & Velocity */}
        <li className="flex items-start gap-2.5 border-s border-t border-nx-line px-4 py-2.5">
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-xs font-medium text-nx-ink-3">
              {t("audit.kpis.todayActivity") || "Today's Activity"}
            </span>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-lg font-semibold tabular-nums leading-none text-nx-ink">
                {kpis.todayActionCount.toLocaleString(intlLocale)}
              </span>
              {kpis.yesterdayActionCount > 0 && (
                <span
                  className={`inline-flex items-center text-xs font-semibold tabular-nums ${
                    isTrendPositive ? "text-success" : "text-nx-warning-strong"
                  }`}
                >
                  {isTrendPositive ? (
                    <ArrowUpRight className="me-0.5 h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ArrowDownRight className="me-0.5 h-3 w-3" aria-hidden="true" />
                  )}
                  {Math.abs(kpis.todayTrendPercentage)}%
                </span>
              )}
            </div>
          </div>
        </li>

        {/* 3. Intercepted / Failed Actions */}
        <li className="flex items-start gap-2.5 border-s border-t border-nx-line px-4 py-2.5">
          {kpis.failedEventsCount > 0 ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-xs font-medium text-nx-ink-3">
              {t("audit.kpis.failedActions") || "Failed / Intercepted"}
            </span>
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={`text-lg font-semibold tabular-nums leading-none ${
                  kpis.failedEventsCount > 0 ? "text-destructive" : "text-nx-ink"
                }`}
              >
                {kpis.failedEventsCount.toLocaleString(intlLocale)}
              </span>
              <span
                className={`text-xs font-medium ${
                  kpis.failedEventsCount > 0 ? "text-destructive" : "text-nx-ink-3"
                }`}
              >
                {kpis.failedEventsCount > 0
                  ? t("audit.kpis.attentionNeeded") || "Failed"
                  : t("audit.kpis.clean") || "0 Errors"}
              </span>
            </div>
          </div>
        </li>

        {/* 4. Active Subsystems / Modules */}
        <li className="flex items-start gap-2.5 border-s border-t border-nx-line px-4 py-2.5">
          <Server className="mt-0.5 h-4 w-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-xs font-medium text-nx-ink-3">
              {t("audit.kpis.activeServices") || "Active Services"}
            </span>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-lg font-semibold tabular-nums leading-none text-nx-ink">
                {kpis.todayModuleCount.toLocaleString(intlLocale)}
              </span>
              <span className="text-xs font-medium text-success">
                {t("audit.kpis.reporting") || "Reporting"}
              </span>
            </div>
          </div>
        </li>
      </ul>
    </div>
  );
}
