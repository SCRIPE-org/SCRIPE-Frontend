"use client";

import React from "react";
import Link from "@core/routing/link";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  CalendarDays,
  CheckCircle2,
  ClockAlert,
  CalendarOff,
  UserCheck,
  AlertCircle,
  ArrowRight,
  Info,
  Coffee,
} from "lucide-react";
import { AttendanceSnapshot } from "../../domain/entities/HrmsOverview";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../shared/utils/hrmsDateFormat";

interface AttendanceSnapshotCardProps {
  attendance: AttendanceSnapshot;
}

export const AttendanceSnapshotCard: React.FC<AttendanceSnapshotCardProps> = ({ attendance }) => {
  const { t, language } = useI18n();

  return (
    <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-nx-line">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-nx-ink">
                {t("hrms.overview.attendanceTitle") || "Daily Operational Presence"}
              </h3>
              <p className="text-xs text-nx-ink-3">
                {t("hrms.overview.attendanceSubtitle") ||
                  "Truthful punch records; approved leave and missing punches separated from absence."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-nx-line text-xs font-mono text-nx-ink-2">
              {formatHrmsDate(attendance.asOfDate, language)}
            </Badge>
            <Link href="/hrms/attendance">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-nx-ink-3 hover:text-nx-ink p-1"
                title={t("hrms.overview.openAttendanceModule")}
              >
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>

        {/* ── Zero vs. Missing Data Informative Banners ── */}
        {attendance.isNonWorkingDay && (
          <div className="mt-4 rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-info flex items-center gap-2.5">
            <Coffee className="h-4 w-4 shrink-0 text-info" />
            <div>
              <span className="font-semibold">
                {t("hrms.overview.restDayNotice") || "Rest Day / Non-Working Schedule"}:
              </span>{" "}
              <span>
                {attendance.nonWorkingDayReason ||
                  t("hrms.overview.restDayDefault") ||
                  "No standard operational shifts scheduled for this calendar date."}
              </span>
            </div>
          </div>
        )}

        {!attendance.hasRecordedData && !attendance.isNonWorkingDay && (
          <div className="mt-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning flex items-center gap-2.5">
            <Info className="h-4 w-4 shrink-0 text-warning" />
            <div>
              <span className="font-semibold">
                {t("hrms.overview.noAttendanceDataTitle") ||
                  "No attendance records available for the selected date."}
              </span>{" "}
              <span>
                {t("hrms.overview.noAttendanceDataDesc") ||
                  "Clock-in punches have not been submitted or imported yet for this date. Check back after shift punch window."}
              </span>
            </div>
          </div>
        )}

        {/* ── Metric Tiles Grid ── */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {/* 1. Present */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3">
              <span>{t("hrms.overview.attPresent") || "Present"}</span>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-nx-ink">
              {attendance.presentCount}
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">{t("hrms.overview.attPresentSub")}</p>
          </div>

          {/* 2. Late */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3">
              <span>{t("hrms.overview.attLate") || "Late"}</span>
              <ClockAlert className="h-4 w-4 text-warning" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-warning">
              {attendance.lateCount}
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">{t("hrms.overview.attLateSub")}</p>
          </div>

          {/* 3. Approved Leave */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3">
              <span>{t("hrms.overview.attApprovedLeave") || "Approved Leave"}</span>
              <CalendarOff className="h-4 w-4 text-info" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-info">
              {attendance.approvedLeaveCount}
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">{t("hrms.overview.attApprovedLeaveSub")}</p>
          </div>

          {/* 4. Confirmed Absent */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3">
              <span>{t("hrms.overview.attConfirmedAbsent") || "Confirmed Absent"}</span>
              <AlertCircle className="h-4 w-4 text-destructive" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-destructive">
              {attendance.confirmedAbsentCount}
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">
              {t("hrms.overview.attConfirmedAbsentSub")}
            </p>
          </div>

          {/* 5. Incomplete Punches */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3">
              <span>{t("hrms.overview.attIncomplete") || "Incomplete"}</span>
              <AlertCircle className="h-4 w-4 text-warning" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-nx-ink-2">
              {attendance.incompletePunchesCount}
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">{t("hrms.overview.attIncompleteSub")}</p>
          </div>

          {/* 6. Scheduled Headcount */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between text-xs text-nx-ink-3">
              <span>{t("hrms.overview.attScheduled") || "Scheduled"}</span>
              <UserCheck className="h-4 w-4 text-nx-ink-3" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-nx-ink">
              {attendance.scheduledCount}
            </div>
            <p className="text-[10px] text-nx-ink-3 mt-1">{t("hrms.overview.attScheduledSub")}</p>
          </div>
        </div>
      </div>

      {/* Footer Navigation Link */}
      <div className="mt-4 pt-3 border-t border-nx-line flex items-center justify-between">
        <span className="text-[11px] text-nx-ink-3">
          {attendance.hasRecordedData
            ? t("hrms.overview.attAccountedSummary", {
                accounted: attendance.presentCount + attendance.approvedLeaveCount,
                scheduled: attendance.scheduledCount,
              })
            : t("hrms.overview.attNoPunchesYet")}
        </span>
        <Link
          href="/hrms/attendance"
          className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
        >
          <span>{t("hrms.overview.viewFullAttendance")}</span>
          <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
};
