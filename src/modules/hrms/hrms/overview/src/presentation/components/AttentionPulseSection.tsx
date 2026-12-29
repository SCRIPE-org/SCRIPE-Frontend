"use client";

import React from "react";
import Link from "@core/routing/link";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  AlertTriangle,
  FileText,
  CalendarCheck2,
  DollarSign,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { AttentionPulse } from "../../domain/entities/HrmsOverview";
import { useI18n } from "@core/providers/i18n-provider";

const SYSTEM_LEAVE_TYPE_CODES = new Set([
  "ANNUAL",
  "SICK",
  "EMERGENCY",
  "CASUAL",
  "MATERNITY",
  "PATERNITY",
  "UNPAID",
  "HAJJ",
  "BEREAVEMENT",
  "MARRIAGE",
  "STUDY",
]);

function resolveLeaveTypeLabel(
  item: {
    leaveTypeName: string;
    leaveTypeNameAr?: string | null;
    leaveTypeCode?: string | null;
  },
  language: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const nameEn = item.leaveTypeName?.trim() || "";
  const nameAr = item.leaveTypeNameAr?.trim() || "";
  if (language === "ar") {
    if (nameAr) return nameAr;
    const normalizedCode = item.leaveTypeCode?.trim().toUpperCase();
    if (normalizedCode && SYSTEM_LEAVE_TYPE_CODES.has(normalizedCode)) {
      const key = `hrms.overview.systemLeaveType${normalizedCode}`;
      const translated = t(key);
      if (translated && translated !== key) {
        return translated;
      }
    }
    return nameEn || "—";
  }
  return nameEn || nameAr || "—";
}

function formatLeaveDayCount(
  days: number,
  language: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const abs = Math.abs(days);
  const isWhole = Number.isInteger(days);
  const count = isWhole ? String(days) : String(Number(days.toFixed(2)));
  if (language === "ar") {
    if (days === 1) return t("hrms.overview.leaveDaysOne", { count });
    if (days === 2) return t("hrms.overview.leaveDaysTwo", { count });
    if (isWhole && abs >= 3 && abs <= 10) return t("hrms.overview.leaveDaysFew", { count });
    return t("hrms.overview.leaveDaysMany", { count });
  }
  if (days === 1) return t("hrms.overview.leaveDaysOne", { count });
  if (days === 2) return t("hrms.overview.leaveDaysTwo", { count });
  return t("hrms.overview.leaveDaysMany", { count });
}

interface AttentionPulseSectionProps {
  attention: AttentionPulse;
  onOpenContractsReport?: () => void;
}

export const AttentionPulseSection: React.FC<AttentionPulseSectionProps> = ({
  attention,
  onOpenContractsReport,
}) => {
  const { t, language } = useI18n();

  return (
    <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
      <div className="flex items-center justify-between pb-3 border-b border-nx-line">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-warning/20 bg-warning/10 text-warning">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-base text-nx-ink">
              {t("hrms.overview.attentionTitle") || "Operational Attention Pulse"}
            </h3>
            <p className="text-xs text-nx-ink-3">
              {t("hrms.overview.attentionSubtitle") ||
                "Upcoming expirations, pending decisions, and unassigned records."}
            </p>
          </div>
        </div>
        <Badge
          className={`py-1 px-2.5 text-xs font-mono font-bold ${
            attention.totalAttentionItems > 0
              ? "border-warning/30 bg-warning/15 text-warning"
              : "border-success/30 bg-success/15 text-success"
          }`}
        >
          {attention.totalAttentionItems} {t("hrms.overview.actionItems") || "Action Items"}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Expiring Contracts Block */}
        <div className="rounded-lg border border-nx-line bg-nx-raised p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-nx-ink">
                <FileText className="h-4 w-4 text-warning" />
                <span>{t("hrms.overview.expiringContracts") || "Expiring Contracts"}</span>
              </div>
              <Badge className="border-warning/20 bg-warning/10 text-warning text-xs font-mono">
                {t("hrms.overview.attIn30d", { count: attention.contractsExpiring30DaysCount })}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-nx-ink-3">
              {attention.contractsExpiring60DaysCount}{" "}
              {t("hrms.overview.contractsWithin60") ||
                "contracts approaching termination within 60 days."}
            </p>

            {attention.expiringContracts.length > 0 ? (
              <div className="mt-3 space-y-2">
                {attention.expiringContracts.slice(0, 3).map((c) => (
                  <div
                    key={c.contractId}
                    className="flex items-center justify-between text-xs py-1.5 px-2 rounded bg-nx-surface border border-nx-line"
                  >
                    <span className="font-medium text-nx-ink truncate max-w-[140px]">
                      {c.staffName}
                    </span>
                    <span className="font-mono text-warning text-[11px] font-semibold">
                      {t("hrms.overview.attDaysLeft", { count: c.daysRemaining })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-nx-ink-3 italic">
                {t("hrms.overview.noExpiringContracts") ||
                  "No contracts expiring in the next 60 days."}
              </p>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-nx-line flex items-center justify-between">
            {onOpenContractsReport && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7 border-nx-line hover:bg-nx-raised text-nx-ink"
                onClick={onOpenContractsReport}
              >
                <span>{t("hrms.overview.viewReport")}</span>
                <ArrowRight className="h-3 w-3 ms-1 rtl:rotate-180" />
              </Button>
            )}
            <Link
              href="/hrms/employees"
              className="text-xs text-nx-ink-3 hover:text-nx-ink inline-flex items-center gap-1"
            >
              <span>{t("hrms.overview.contractsLink") || "Contracts"}</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* 2. Pending Leave Requests */}
        <div className="rounded-lg border border-nx-line bg-nx-raised p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-nx-ink">
                <CalendarCheck2 className="h-4 w-4 text-info" />
                <span>{t("hrms.overview.pendingLeaves") || "Pending Leave Requests"}</span>
              </div>
              <Badge className="border-info/20 bg-info/10 text-info text-xs font-mono">
                {attention.pendingLeaveRequestsCount}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-nx-ink-3">
              {t("hrms.overview.leavesAwaitingReview") ||
                "Employee requests submitted awaiting manager decision."}
            </p>

            {attention.pendingLeaveRequests.length > 0 ? (
              <div className="mt-3 space-y-2">
                {attention.pendingLeaveRequests.slice(0, 3).map((l) => (
                  <div
                    key={l.leaveRequestId}
                    className="flex items-center justify-between text-xs py-1.5 px-2 rounded bg-nx-surface border border-nx-line"
                  >
                    <div>
                      <p className="font-medium text-nx-ink truncate max-w-[140px]">
                        {l.staffName}
                      </p>
                      <p className="text-[10px] text-nx-ink-3">
                        {resolveLeaveTypeLabel(l, language, t)}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-[10px] border-info/30 text-info font-mono whitespace-nowrap"
                    >
                      {formatLeaveDayCount(l.totalDays, language, t)}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-nx-ink-3 italic">
                {t("hrms.overview.noPendingLeaves") ||
                  "Zero pending leave requests requiring review."}
              </p>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-nx-line flex items-center justify-between">
            <Link href="/hrms/leaves">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7 border-nx-line hover:bg-nx-raised text-nx-ink"
              >
                <span>{t("hrms.overview.manageLeaves") || "Review in Leaves"}</span>
                <ArrowRight className="h-3 w-3 ms-1 rtl:rotate-180" />
              </Button>
            </Link>
          </div>
        </div>

        {/* 3. Unassigned Compensation Alerts */}
        <div className="rounded-lg border border-nx-line bg-nx-raised p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-nx-ink">
                <DollarSign className="h-4 w-4 text-warning" />
                <span>{t("hrms.overview.unassignedComp") || "Unassigned Remuneration"}</span>
              </div>
              <Badge
                className={`text-xs font-mono ${
                  attention.unassignedCompensationCount > 0
                    ? "border-warning/30 bg-warning/10 text-warning"
                    : "border-success/30 bg-success/10 text-success"
                }`}
              >
                {attention.unassignedCompensationCount}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-nx-ink-3">
              {t("hrms.overview.unassignedCompDesc") ||
                "Active operational employees with no compensation rate or contract baseline."}
            </p>

            <div className="mt-3 rounded p-2.5 bg-nx-surface border border-nx-line text-xs">
              {attention.unassignedCompensationCount > 0 ? (
                <div className="flex items-center gap-2 text-warning">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span className="text-[11px] leading-tight">
                    {attention.unassignedCompensationCount}{" "}
                    {t("hrms.overview.staffNeedRate") ||
                      "active employees need rate baseline registered."}
                  </span>
                </div>
              ) : (
                <span className="text-success text-[11px]">
                  {t("hrms.overview.allCovered") ||
                    "All active employees have an authoritative baseline or contract."}
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-nx-line flex items-center justify-between">
            <Link href="/hrms/employees">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7 border-nx-line hover:bg-nx-raised text-nx-ink"
              >
                <span>{t("hrms.overview.viewStaffDirectory") || "Open Directory"}</span>
                <ArrowRight className="h-3 w-3 ms-1 rtl:rotate-180" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
};
