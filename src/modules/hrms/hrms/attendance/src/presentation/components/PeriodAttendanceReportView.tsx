"use client";

import React, { useMemo } from "react";
import {
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  UserX,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { DatePicker } from "@core/ui/date-picker";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import type { PeriodAttendanceReport } from "../../domain/entities/AttendanceRecord";

type PeriodSummaryRow = PeriodAttendanceReport["summaries"][number] & { id: string };

interface PeriodAttendanceReportViewProps {
  report: PeriodAttendanceReport | null;
  isLoading: boolean;
  error: string | null;
  startDate: string;
  endDate: string;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onRefresh: () => void;
  onOpenConfirmAbsence?: (staffMemberId?: string, staffName?: string) => void;
}

export function PeriodAttendanceReportView({
  report,
  isLoading,
  error,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onRefresh,
  onOpenConfirmAbsence,
}: PeriodAttendanceReportViewProps) {
  const { t, language } = useI18n();
  const staffSummaries = useMemo<PeriodSummaryRow[]>(
    () =>
      (report?.summaries ?? []).map((s) => ({
        ...s,
        id: s.staffMemberId,
      })),
    [report?.summaries],
  );

  const columns = useMemo<DataGridColumn<PeriodSummaryRow>[]>(
    () => [
      {
        key: "staffMemberName",
        label: t("attendance.employee"),
        sortable: true,
        render: (_v, s) => (
          <div>
            <div className="font-medium text-nx-ink">{s.staffMemberName}</div>
            <div className="font-mono text-[11px] text-nx-ink-3" dir="ltr">
              {s.employeeCode}
            </div>
          </div>
        ),
      },
      {
        key: "homeBranchName",
        label: t("attendance.branch"),
        hideOnMobile: true,
        render: (_v, s) => <span className="text-nx-ink-2">{s.homeBranchName ?? "—"}</span>,
      },
      {
        key: "scheduledDaysCount",
        label: t("attendance.scheduledDays"),
        align: "center",
        render: (_v, s) => <span className="font-mono text-nx-ink">{s.scheduledDaysCount}d</span>,
      },
      {
        key: "presentDaysCount",
        label: t("attendance.presentDays"),
        align: "center",
        render: (_v, s) => (
          <span className="font-mono font-medium text-success">{s.presentDaysCount}d</span>
        ),
      },
      {
        key: "lateDaysCount",
        label: t("attendance.lateDays"),
        align: "center",
        hideOnMobile: true,
        render: (_v, s) =>
          s.lateDaysCount > 0 ? (
            <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px] font-mono">
              {s.lateDaysCount}
            </Badge>
          ) : (
            <span className="text-nx-ink-3">0</span>
          ),
      },
      {
        key: "earlyDepartureDaysCount",
        label: t("attendance.earlyDays"),
        align: "center",
        hideOnMobile: true,
        render: (_v, s) =>
          s.earlyDepartureDaysCount > 0 ? (
            <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px] font-mono">
              {s.earlyDepartureDaysCount}
            </Badge>
          ) : (
            <span className="text-nx-ink-3">0</span>
          ),
      },
      {
        key: "incompleteDaysCount",
        label: t("attendance.incompleteDays"),
        align: "center",
        hideOnMobile: true,
        render: (_v, s) =>
          s.incompleteDaysCount > 0 ? (
            <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px] font-mono">
              {s.incompleteDaysCount}
            </Badge>
          ) : (
            <span className="text-nx-ink-3">0</span>
          ),
      },
      {
        key: "confirmedAbsenceDaysCount",
        label: t("attendance.absenceDays"),
        align: "center",
        render: (_v, s) =>
          s.confirmedAbsenceDaysCount > 0 ? (
            <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px] font-mono">
              {s.confirmedAbsenceDaysCount}d
            </Badge>
          ) : (
            <span className="text-nx-ink-3">0</span>
          ),
      },
      {
        key: "totalWorkedHours",
        label: t("attendance.worked"),
        render: (_v, s) => (
          <span className="font-mono font-medium text-nx-ink">{s.totalWorkedHours}h</span>
        ),
      },
      {
        key: "expectedWorkHours",
        label: t("attendance.expectedHours"),
        hideOnMobile: true,
        render: (_v, s) => <span className="font-mono text-nx-ink-2">{s.expectedWorkHours}h</span>,
      },
      {
        key: "hoursVariance",
        label: t("attendance.hoursVariance"),
        render: (_v, s) => (
          <span
            className={`font-mono font-medium ${
              s.hoursVariance >= 0 ? "text-success" : "text-destructive"
            }`}
          >
            {s.hoursVariance >= 0 ? `+${s.hoursVariance}` : s.hoursVariance}h
          </span>
        ),
      },
      {
        key: "recordedOvertimeMinutes",
        label: t("attendance.overtimeRecAppr"),
        hideOnMobile: true,
        render: (_v, s) => (
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-info">{s.recordedOvertimeMinutes}m</span>
            <span className="text-nx-ink-3">/</span>
            <span className="font-semibold text-primary">{s.approvedOvertimeMinutes}m</span>
          </div>
        ),
      },
      {
        key: "reviewRequiredCount",
        label: t("attendance.reviewRequired"),
        align: "center",
        render: (_v, s) =>
          s.reviewRequiredCount > 0 ? (
            <Badge className="border-info/20 bg-info/10 text-info text-[10px] font-mono">
              {s.reviewRequiredCount}
            </Badge>
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 text-success inline-block" />
          ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      {/* ── Filter Bar ──────────────────────────────────────── */}
      <Card className="border-nx-line bg-nx-surface p-3 sm:p-4 text-nx-ink">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-nx-ink-3">{t("attendance.from")}</span>
              <div className="w-40">
                <DatePicker
                  value={startDate}
                  onChange={onStartDateChange}
                  maxDate={endDate || undefined}
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("attendance.from")}
                  className="text-xs"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-nx-ink-3">{t("attendance.to")}</span>
              <div className="w-40">
                <DatePicker
                  value={endDate}
                  onChange={onEndDateChange}
                  minDate={startDate || undefined}
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("attendance.to")}
                  className="text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenConfirmAbsence && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenConfirmAbsence()}
                className="border-nx-line bg-nx-raised text-xs text-nx-ink hover:bg-nx-raised"
              >
                <UserX className="me-1.5 h-3.5 w-3.5 text-destructive" />
                {t("attendance.confirmAbsence")}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isLoading}
              className="border-nx-line bg-nx-raised text-xs text-nx-ink hover:bg-nx-raised"
            >
              <RotateCw className={`me-1.5 h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              {t("attendance.refresh")}
            </Button>
          </div>
        </div>
      </Card>

      {/* ── KPI Stat Cards (Nexus Anatomy) ──────────────────── */}
      {report && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {/* Total Staff */}
          <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("attendance.totalRecords")}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Users className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-nx-ink">
                {report.totalStaffCount}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.activeStaffMembers")}</p>
          </Card>

          {/* Worked Hours */}
          <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("attendance.workedHours")}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Clock className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-nx-ink">
                {report.totalHoursWorked}
              </span>
              <span className="text-xs text-nx-ink-3">{t("attendance.hrsShort")}</span>
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.actualRecordedTime")}</p>
          </Card>

          {/* Expected Hours */}
          <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("attendance.expectedHours")}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-nx-line bg-nx-raised text-nx-ink-2">
                <Clock className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-nx-ink">
                {report.totalHoursExpected}
              </span>
              <span className="text-xs text-nx-ink-3">{t("attendance.hrsShort")}</span>
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.scheduledBaseline")}</p>
          </Card>

          {/* Hours Variance */}
          <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("attendance.hoursVariance")}
              </span>
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                  report.totalHoursVariance >= 0
                    ? "border-success/20 bg-success/10 text-success"
                    : "border-warning/20 bg-warning/10 text-warning"
                }`}
              >
                {report.totalHoursVariance >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`font-mono text-2xl font-bold ${
                  report.totalHoursVariance >= 0 ? "text-success" : "text-warning"
                }`}
              >
                {report.totalHoursVariance >= 0
                  ? `+${report.totalHoursVariance}`
                  : report.totalHoursVariance}
              </span>
              <span className="text-xs text-nx-ink-3">{t("attendance.hrsShort")}</span>
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.workedMinusExpected")}</p>
          </Card>

          {/* Recorded Overtime */}
          <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("attendance.overtimeRecorded")}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-info/20 bg-info/10 text-info">
                <Clock className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-info">
                {(report.totalOvertimeMinutesRecorded / 60).toFixed(1)}
              </span>
              <span className="text-xs text-nx-ink-3">{t("attendance.hrsShort")}</span>
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">
              {report.totalOvertimeMinutesRecorded} {t("attendance.minsRecorded")}
            </p>
          </Card>

          {/* Approved Overtime */}
          <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("attendance.overtimeApproved")}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <ShieldCheck className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-primary">
                {(report.totalOvertimeMinutesApproved / 60).toFixed(1)}
              </span>
              <span className="text-xs text-nx-ink-3">{t("attendance.hrsShort")}</span>
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">
              {report.totalOvertimeMinutesApproved} {t("attendance.minsAuthorized")}
            </p>
          </Card>
        </div>
      )}

      {/* ── Summary Breakdown Table (Unified Data Workbench) ── */}
      <TanStackCrudTable<PeriodSummaryRow>
        tableId="hrms.attendance.period-summary"
        data={staffSummaries}
        columns={columns}
        loading={isLoading}
        error={error}
        onRetry={onRefresh}
        hideToolbar
        hidePagination
        enableResponsiveColumns
        stickyActions={Boolean(onOpenConfirmAbsence)}
        emptyMessage={t("attendance.noPeriodSummaries")}
        renderRowActionButtons={
          onOpenConfirmAbsence
            ? (s) => (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenConfirmAbsence(s.staffMemberId, s.staffMemberName)}
                  className="h-7 px-2 text-xs text-nx-ink-3 hover:text-destructive"
                  title={t("attendance.confirmAbsence")}
                >
                  <UserX className="h-3.5 w-3.5" />
                </Button>
              )
            : undefined
        }
      />
    </div>
  );
}
