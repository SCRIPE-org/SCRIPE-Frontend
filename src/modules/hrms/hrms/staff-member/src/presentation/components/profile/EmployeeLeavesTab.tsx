"use client";

import React, { useMemo } from "react";
import { AlertCircle, Calendar, Plus, RefreshCw } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import {
  CellStatusDot,
  TanStackCrudTable,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../../shared/utils/hrmsDateFormat";
import type { LeaveRequest } from "../../../../../leaves/src/domain/entities/LeaveRequest";
import type { EmployeeProfileVm } from "./profile-types";

interface EmployeeLeavesTabProps {
  vm: EmployeeProfileVm;
}

export function EmployeeLeavesTab({ vm }: EmployeeLeavesTabProps) {
  const { t, language } = useI18n();

  const columns: DataGridColumn<LeaveRequest>[] = useMemo(
    () => [
      {
        key: "leaveTypeName",
        label: t("staffMember.leavesSection.colType"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_v, req) => (
          <span className="font-medium text-nx-ink">
            {language === "ar"
              ? req.leaveTypeNameAr || req.leaveTypeName
              : req.leaveTypeNameEn || req.leaveTypeName}
          </span>
        ),
      },
      {
        key: "startDate",
        label: t("staffMember.leavesSection.colPeriod"),
        sortable: true,
        priority: "core",
        render: (_v, req) => (
          <span className="font-mono text-[11px] text-nx-ink tabular-nums" dir="ltr">
            {formatHrmsDate(req.startDate, language)} → {formatHrmsDate(req.endDate, language)}
          </span>
        ),
      },
      {
        key: "totalDays",
        label: t("staffMember.leavesSection.colDays"),
        sortable: true,
        priority: "core",
        render: (_v, req) => (
          <span className="font-mono font-bold text-nx-ink tabular-nums">
            {t("staffMember.leavesSection.dayCount", { count: req.totalDays })}
          </span>
        ),
      },
      {
        key: "status",
        label: t("staffMember.leavesSection.colStatus"),
        sortable: true,
        priority: "core",
        render: (_v, req) => {
          const tone: CellStatusDotTone = req.isApproved
            ? "success"
            : req.isRejected
              ? "danger"
              : req.isPending
                ? "warning"
                : "neutral";
          const label = req.isApproved
            ? t("staffMember.leavesSection.statusApproved")
            : req.isRejected
              ? t("staffMember.leavesSection.statusRejected")
              : req.isPending
                ? t("staffMember.leavesSection.statusPending")
                : t("staffMember.leavesSection.statusCancelled");
          return <CellStatusDot label={label} tone={tone} />;
        },
      },
      {
        key: "reason",
        label: t("staffMember.leavesSection.colReason"),
        priority: "secondary",
        render: (_v, req) => (
          <span className="max-w-xs truncate text-nx-ink-2" title={req.reason}>
            {req.reason || "—"}
          </span>
        ),
      },
      {
        key: "createdAt",
        label: t("staffMember.leavesSection.colSubmitted"),
        sortable: true,
        priority: "detail",
        render: (_v, req) => (
          <time
            dateTime={req.createdAt ?? undefined}
            className="whitespace-nowrap text-sm tabular-nums text-nx-ink-3"
          >
            {formatHrmsDate(req.createdAt, language)}
          </time>
        ),
      },
    ],
    [language, t],
  );

  return (
    <div role="tabpanel" id="panel-leaves" aria-labelledby="tab-leaves" className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-nx-ink">
            {t("staffMember.leavesSection.title")}
          </h2>
          <p className="text-xs text-nx-ink-3">{t("staffMember.leavesSection.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={vm.loadLeaves}
            disabled={vm.isLoadingLeaves}
            className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${vm.isLoadingLeaves ? "animate-spin" : ""}`} />
            {t("staffMember.leavesSection.refresh")}
          </Button>
          <Button
            size="sm"
            onClick={() => vm.setIsSubmitLeaveOpen(true)}
            className="font-medium gap-1.5"
          >
            <Plus className="h-4 w-4" />
            {t("staffMember.leavesSection.requestLeave")}
          </Button>
        </div>
      </div>

      {vm.leaveError && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{vm.leaveError}</span>
        </div>
      )}

      {/* Balance Summary Cards */}
      {vm.leaveBalance ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.leavesSection.year")}
            </span>
            <p className="mt-1 font-mono text-xl font-bold text-nx-ink">{vm.leaveBalance.year}</p>
            <span className="text-[10px] text-nx-ink-3">
              {t("staffMember.leavesSection.calendarPeriod")}
            </span>
          </Card>
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.leavesSection.entitled")}
            </span>
            <p className="mt-1 font-mono text-xl font-bold text-nx-ink">
              {t("staffMember.leavesSection.dayCount", { count: vm.leaveBalance.entitledDays })}
            </p>
            <span className="text-[10px] text-nx-ink-3">
              {t("staffMember.leavesSection.annualQuota")}
            </span>
          </Card>
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.leavesSection.carriedOver")}
            </span>
            <p className="mt-1 font-mono text-xl font-bold text-nx-ink">
              {t("staffMember.leavesSection.dayCount", {
                count: vm.leaveBalance.carriedOverDays,
              })}
            </p>
            <span className="text-[10px] text-nx-ink-3">
              {t("staffMember.leavesSection.priorYearRoll")}
            </span>
          </Card>
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.leavesSection.adjusted")}
            </span>
            <p className="mt-1 font-mono text-xl font-bold text-nx-ink">
              {t("staffMember.leavesSection.dayCount", { count: vm.leaveBalance.adjustedDays })}
            </p>
            <span className="text-[10px] text-nx-ink-3">
              {t("staffMember.leavesSection.manualAdjustments")}
            </span>
          </Card>
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.leavesSection.taken")}
            </span>
            <p className="mt-1 font-mono text-xl font-bold text-warning">
              {t("staffMember.leavesSection.dayCount", { count: vm.leaveBalance.usedDays })}
            </p>
            <span className="text-[10px] text-nx-ink-3">
              {t("staffMember.leavesSection.approvedAndDeducted")}
            </span>
          </Card>
          <Card className="border-nx-line border-primary/30 bg-nx-surface p-4 text-nx-ink">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              {t("staffMember.leavesSection.remaining")}
            </span>
            <p className="mt-1 font-mono text-xl font-bold text-primary">
              {t("staffMember.leavesSection.dayCount", { count: vm.leaveBalance.remainingDays })}
            </p>
            <span className="text-[10px] text-nx-ink-3">
              {t("staffMember.leavesSection.availableBalance")}
            </span>
          </Card>
        </div>
      ) : (
        <Card className="border-nx-line bg-nx-surface p-6 text-center text-nx-ink">
          <Calendar className="mx-auto mb-2 h-8 w-8 text-nx-ink-3" />
          <h3 className="text-sm font-semibold text-nx-ink">
            {t("staffMember.leavesSection.noBalanceTitle")}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-nx-ink-3">
            {t("staffMember.leavesSection.noBalanceDesc").replace(
              "{year}",
              String(new Date().getFullYear()),
            )}
          </p>
        </Card>
      )}

      {/* Leave Requests Table */}
      <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-nx-ink-3">
          {t("staffMember.leavesSection.leaveRequests")}
        </h3>
        <TanStackCrudTable<LeaveRequest>
          tableId="hrms-employee-leaves"
          data={vm.leaveRequests}
          columns={columns}
          loading={vm.isLoadingLeaves}
          hideToolbar
          hidePagination
          enableColumnVisibility={false}
          enableResponsiveColumns
          emptyMessage={t("staffMember.leavesSection.noLeaveRequests")}
        />
      </Card>
    </div>
  );
}
