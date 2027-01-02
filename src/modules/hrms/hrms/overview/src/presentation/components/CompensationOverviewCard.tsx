"use client";

import React from "react";
import Link from "@core/routing/link";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Banknote, Lock, Info, Layers, ChevronRight } from "lucide-react";
import { CompensationOverview } from "../../domain/entities/HrmsOverview";
import { useI18n } from "@core/providers/i18n-provider";

interface CompensationOverviewCardProps {
  compensation: CompensationOverview;
}

export const CompensationOverviewCard: React.FC<CompensationOverviewCardProps> = ({
  compensation,
}) => {
  const { t } = useI18n();

  if (compensation.isRestricted) {
    return (
      <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-nx-line bg-nx-raised text-nx-ink-3">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-base text-nx-ink">
              {t("hrms.overview.compRestrictedTitle") || "Remuneration Baseline Distribution"}
            </h3>
            <p className="text-xs text-nx-ink-3">
              {t("hrms.overview.compRestrictedNotice") ||
                "Confidential financial information restricted to authorized compensation managers."}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const assignedCount =
    (compensation.monthlyHeadcount ?? 0) +
    (compensation.dailyHeadcount ?? 0) +
    (compensation.hourlyHeadcount ?? 0);

  return (
    <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-nx-line">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-nx-ink">
                {t("hrms.overview.compTitle") || "Compensation Baseline & Wage Basis Distribution"}
              </h3>
              <p className="text-xs text-nx-ink-3">
                {t("hrms.overview.compSubtitle") ||
                  "Distribution of active operational rates. Distinct wage bases are not arbitrarily converted or summed."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-primary/30 text-primary text-xs font-mono">
              {t("hrms.overview.compAssignedBadge", { count: assignedCount })}
            </Badge>
            <Badge variant="outline" className="border-nx-line text-nx-ink-2 text-xs font-mono">
              {compensation.currency}
            </Badge>
          </div>
        </div>

        {/* Breakdown Grid */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Monthly Comparable Base Rate */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
              <span>{t("hrms.overview.monthlySalaried") || "Monthly Salaried"}</span>
              <Badge className="border-primary/20 bg-primary/10 text-primary text-[10px] py-0 px-1.5 font-mono">
                {t("hrms.overview.compMonthlyBadge", { count: compensation.monthlyHeadcount ?? 0 })}
              </Badge>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-mono text-xl font-bold text-nx-ink">
                {(compensation.totalMonthlyComparableBaseRate ?? 0).toLocaleString()}
              </span>
              <span className="text-xs text-nx-ink-3">
                {t("hrms.overview.compPerMonth", { currency: compensation.currency })}
              </span>
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">
              {t("hrms.overview.compAggregatedMonthlySub")}
            </p>
          </div>

          {/* Daily Wage Basis */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
              <span>{t("hrms.overview.dailyWages") || "Daily Wage Basis"}</span>
              <Layers className="h-4 w-4 text-nx-ink-3" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-nx-ink">
                {compensation.dailyHeadcount ?? 0}
              </span>
              <span className="text-xs text-nx-ink-3">
                {t("hrms.overview.headcount") || "employees"}
              </span>
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">{t("hrms.overview.compDailySub")}</p>
          </div>

          {/* Hourly Wage Basis */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
              <span>{t("hrms.overview.hourlyWages") || "Hourly Wage Basis"}</span>
              <Layers className="h-4 w-4 text-nx-ink-3" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-nx-ink">
                {compensation.hourlyHeadcount ?? 0}
              </span>
              <span className="text-xs text-nx-ink-3">
                {t("hrms.overview.headcount") || "employees"}
              </span>
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">{t("hrms.overview.compHourlySub")}</p>
          </div>

          {/* Unassigned Headcount — Clickable Link */}
          <Link
            href="/hrms/employees"
            className="rounded-lg border border-nx-line bg-nx-raised p-3 hover:border-warning/40 hover:bg-nx-raised-2 transition-all cursor-pointer group"
            title={t("hrms.overview.compOpenDirTitle")}
          >
            <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
              <span className="group-hover:text-warning transition-colors">
                {t("hrms.overview.unassignedBasis")}
              </span>
              <span className="text-[10px] text-warning font-mono">
                {t("hrms.overview.compPendingBadge")}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-warning">
                {compensation.unassignedHeadcount ?? 0}
              </span>
              <span className="text-xs text-nx-ink-3">
                {t("hrms.overview.headcount")}
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-nx-ink-3 group-hover:text-warning transition-colors ms-auto rtl:rotate-180" aria-hidden="true" />
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">
              {t("hrms.overview.compRequiresRateSub")}
            </p>
          </Link>
        </div>
      </div>

      {/* Footer Info */}
      <div className="mt-3 pt-3 border-t border-nx-line flex items-center gap-2 text-xs text-nx-ink-3">
        <Info className="h-4 w-4 shrink-0 text-primary" />
        <span className="text-[11px]">
          {t("hrms.overview.comparableNotice") ||
            "Only comparable monthly base rates are summed into the baseline. Daily and hourly employees are reported by discrete headcount to prevent false aggregated cost projections."}
        </span>
      </div>
    </Card>
  );
};
