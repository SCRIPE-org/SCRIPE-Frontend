"use client";

import React from "react";
import Link from "@core/routing/link";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Users, UserCheck, Clock, UserPlus, UserX, Building2, ChevronRight } from "lucide-react";
import { WorkforcePulse } from "../../domain/entities/HrmsOverview";
import { useI18n } from "@core/providers/i18n-provider";

interface WorkforcePulseCardProps {
  workforce: WorkforcePulse;
}

export const WorkforcePulseCard: React.FC<WorkforcePulseCardProps> = ({ workforce }) => {
  const { t, language } = useI18n();

  return (
    <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
      {/* Card Header */}
      <div className="flex items-center justify-between pb-3 border-b border-nx-line">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-base text-nx-ink">
              {t("hrms.overview.workforceTitle") || "Workforce Census & Status"}
            </h3>
            <p className="text-xs text-nx-ink-3">
              {t("hrms.overview.workforceSubtitle") ||
                "Primary organizational distribution; click any metric to filter directory."}
            </p>
          </div>
        </div>
        <Link
          href="/hrms/employees"
          className="flex items-baseline gap-2 group hover:opacity-80 transition-opacity"
          title={t("hrms.overview.viewStaffDirectory") || "View all staff in directory"}
        >
          <span className="text-xs text-nx-ink-3 uppercase tracking-wider font-semibold group-hover:text-nx-ink transition-colors">
            {t("hrms.overview.totalHeadcount") || "Total Staff"}:
          </span>
          <span className="font-mono text-2xl font-bold text-nx-ink group-hover:text-primary transition-colors">
            {workforce.totalHeadcount}
          </span>
          <ChevronRight className="h-4 w-4 text-nx-ink-3 group-hover:text-primary transition-colors ms-0.5 rtl:rotate-180" />
        </Link>
      </div>

      {/* Metric Tiles Grid — All Tiles are Clickable Links */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* 1. Active Staff */}
        <Link
          href="/hrms/employees?status=active"
          className="rounded-lg border border-nx-line bg-nx-raised p-3 flex flex-col justify-between hover:border-nx-line-hi hover:bg-nx-raised-2 transition-all cursor-pointer group"
          title="Filter directory: Active employees"
        >
          <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
            <span className="group-hover:text-nx-ink transition-colors">
              {t("hrms.overview.statusActive") || "Active"}
            </span>
            <UserCheck className="h-4 w-4 text-success" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-nx-ink group-hover:text-success transition-colors">
              {workforce.activeCount}
            </span>
            <Badge className="border-success/20 bg-success/10 text-success text-[10px] py-0 px-1.5 font-mono">
              {Math.round((workforce.activeCount / (workforce.totalHeadcount || 1)) * 100)}%
            </Badge>
          </div>
          <span className="text-[10px] text-nx-ink-3 mt-1">
            {t("hrms.overview.statusActiveSub") || "Operational Headcount"}
          </span>
        </Link>

        {/* 2. Probation Period */}
        <Link
          href="/hrms/employees?status=probation"
          className="rounded-lg border border-nx-line bg-nx-raised p-3 flex flex-col justify-between hover:border-nx-line-hi hover:bg-nx-raised-2 transition-all cursor-pointer group"
          title="Filter directory: Probation review"
        >
          <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
            <span className="group-hover:text-nx-ink transition-colors">
              {t("hrms.overview.statusProbation") || "Probation"}
            </span>
            <Clock className="h-4 w-4 text-warning" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-nx-ink group-hover:text-warning transition-colors">
              {workforce.probationCount}
            </span>
            <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px] py-0 px-1.5 font-mono">
              {t("hrms.overview.statusProbationBadge") || "Review"}
            </Badge>
          </div>
          <span className="text-[10px] text-nx-ink-3 mt-1">
            {t("hrms.overview.statusProbationSub") || "Under Trial Period"}
          </span>
        </Link>

        {/* 3. Pending Start / Future Starters */}
        <Link
          href="/hrms/employees?status=pendingstart"
          className="rounded-lg border border-nx-line bg-nx-raised p-3 flex flex-col justify-between hover:border-nx-line-hi hover:bg-nx-raised-2 transition-all cursor-pointer group"
          title="Filter directory: Future starters"
        >
          <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
            <span className="group-hover:text-nx-ink transition-colors">
              {t("hrms.overview.statusPendingStart") || "Pending Start"}
            </span>
            <UserPlus className="h-4 w-4 text-info" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-nx-ink group-hover:text-info transition-colors">
              {workforce.pendingStartCount}
            </span>
            <span className="text-xs text-nx-ink-3">
              {t("hrms.overview.statusPendingStartBadge") || "Future"}
            </span>
          </div>
          <span className="text-[10px] text-nx-ink-3 mt-1">
            {t("hrms.overview.statusPendingStartSub") || "Onboarding Scheduled"}
          </span>
        </Link>

        {/* 4. Ended / Historical */}
        <Link
          href="/hrms/employees?status=ended"
          className="rounded-lg border border-nx-line bg-nx-raised p-3 flex flex-col justify-between hover:border-nx-line-hi hover:bg-nx-raised-2 transition-all cursor-pointer group"
          title="Filter directory: Former employees"
        >
          <div className="flex items-center justify-between text-xs text-nx-ink-3 font-medium">
            <span className="group-hover:text-nx-ink transition-colors">
              {t("hrms.overview.statusEnded") || "Ended / Left"}
            </span>
            <UserX className="h-4 w-4 text-nx-ink-3" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-nx-ink-2 group-hover:text-nx-ink transition-colors">
              {workforce.endedCount}
            </span>
            <span className="text-xs text-nx-ink-3">
              {t("hrms.overview.statusEndedBadge") || "Historical"}
            </span>
          </div>
          <span className="text-[10px] text-nx-ink-3 mt-1">
            {t("hrms.overview.statusEndedSub") || "Terminated / Resigned"}
          </span>
        </Link>
      </div>

      {/* Organizational Breakdown: Departments & Branches */}
      <div className="mt-4 pt-3 border-t border-nx-line space-y-3">
        {/* Primary Department Allocation */}
        {workforce.departmentDistribution.length > 0 && (
          <div>
            <div className="flex items-center justify-between text-xs text-nx-ink-3 mb-2 font-medium">
              <span>
                {t("hrms.overview.primaryDepartments") || "Primary Department Allocation"}
              </span>
              <span>
                {workforce.departmentDistribution.length}{" "}
                {t("hrms.overview.units") || "departments"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {workforce.departmentDistribution.map((d) => (
                <Link
                  key={d.id}
                  href={`/hrms/employees?primaryDepartmentId=${encodeURIComponent(d.id)}`}
                  className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Badge
                    variant="outline"
                    className="border-nx-line bg-nx-raised text-nx-ink text-xs py-1 px-2.5 flex items-center gap-1.5 hover:border-nx-line-hi hover:bg-nx-raised-2 transition-colors cursor-pointer"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <span className="font-medium">
                      {language === "ar" ? d.nameAr || d.name : d.name}
                    </span>
                    <span className="font-mono font-bold text-primary">
                      ({d.count} — {Math.round((d.count / (workforce.totalHeadcount || 1)) * 100)}%)
                    </span>
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Branch Distribution */}
        {workforce.branchDistribution.length > 0 && (
          <div>
            <div className="flex items-center justify-between text-xs text-nx-ink-3 mb-2 font-medium">
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                <span>{t("hrms.overview.branchAllocation") || "Branch Distribution"}</span>
              </span>
              <span>
                {workforce.branchDistribution.length} {t("hrms.overview.branches") || "branches"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {workforce.branchDistribution.map((b) => (
                <Link
                  key={b.id}
                  href={`/hrms/employees?homeBranchId=${encodeURIComponent(b.id)}`}
                  className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Badge
                    variant="outline"
                    className="border-nx-line bg-nx-raised text-nx-ink text-xs py-1 px-2.5 flex items-center gap-1.5 hover:border-nx-line-hi hover:bg-nx-raised-2 transition-colors cursor-pointer"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-info" />
                    <span className="font-medium">
                      {language === "ar" ? b.nameAr || b.name : b.name}
                    </span>
                    <span className="font-mono font-bold text-info">
                      ({b.count} — {Math.round((b.count / (workforce.totalHeadcount || 1)) * 100)}%)
                    </span>
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
