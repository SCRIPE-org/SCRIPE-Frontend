"use client";

import React, { useMemo, useState } from "react";
import {
  Clock,
  Plus,
  MapPin,
  FileSpreadsheet,
  CalendarCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Edit2,
  History,
  ShieldCheck,
  UserX,
  FileText,
  Calendar,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { DatePicker } from "@core/ui/date-picker";
import {
  CellStatusDot,
  TanStackCrudTable,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { formatHrmsDate, getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import type { AttendanceRecord } from "../../domain/entities/AttendanceRecord";
import { useAttendanceWorkspaceViewModel } from "../viewmodels/useAttendanceWorkspaceViewModel";
import { ManualPunchModal } from "../components/ManualPunchModal";
import { GpsPunchModal } from "../components/GpsPunchModal";
import { CsvImportModal } from "../components/CsvImportModal";
import { ScheduleAssignmentModal } from "../components/ScheduleAssignmentModal";
import { AttendanceCorrectionModal } from "../components/AttendanceCorrectionModal";
import { ApproveOvertimeModal } from "../components/ApproveOvertimeModal";
import { ConfirmAbsenceModal } from "../components/ConfirmAbsenceModal";
import { PeriodAttendanceReportView } from "../components/PeriodAttendanceReportView";

function formatTime(isoString?: string | null): string {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  } catch {
    return "—";
  }
}

export function AttendanceWorkspaceView() {
  const { t, language } = useI18n();
  const vm = useAttendanceWorkspaceViewModel();
  const canCreatePunch = usePermission(HRMS_PERMISSIONS.ATTENDANCE_RECORD_CREATE);
  const canUpdatePunch = usePermission(HRMS_PERMISSIONS.ATTENDANCE_RECORD_UPDATE);
  const canImportCsv = usePermission(HRMS_PERMISSIONS.ATTENDANCE_RECORD_IMPORT);
  const canCorrect = usePermission(HRMS_PERMISSIONS.ATTENDANCE_RECORD_CORRECT);
  const canApproveOvertime = usePermission(HRMS_PERMISSIONS.ATTENDANCE_RECORD_APPROVE_OVERTIME);
  const canConfirmAbsence = usePermission(HRMS_PERMISSIONS.ATTENDANCE_RECORD_CONFIRM_ABSENCE);
  const canAssignSchedule = usePermission(HRMS_PERMISSIONS.SCHEDULE_ASSIGNMENT_CREATE);
  const [isGpsModalOpen, setIsGpsModalOpen] = useState(false);

  const columns = useMemo<DataGridColumn<AttendanceRecord>[]>(
    () => [
      {
        key: "staffMemberName",
        label: t("attendance.employee"),
        sortable: true,
        render: (_v, r) => (
          <div>
            <div className="font-medium text-nx-ink">{r.staffMemberName}</div>
            <div className="font-mono text-[11px] text-nx-ink-3" dir="ltr">
              {r.employeeCode}
            </div>
          </div>
        ),
      },
      {
        key: "date",
        label: t("attendance.date"),
        sortable: true,
        render: (_v, r) => (
          <span className="font-mono text-nx-ink-2 tabular-nums">
            {formatHrmsDate(r.date, language)}
          </span>
        ),
      },
      {
        key: "checkInTime",
        label: t("attendance.checkIn"),
        render: (_v, r) => (
          <div className="flex items-center gap-1.5 font-mono text-nx-ink">
            <span>{formatTime(r.checkInTime)}</span>
            {r.lateMinutes > 0 && (
              <Badge
                className={
                  r.isLateExceedingGrace
                    ? "border-destructive/20 bg-destructive/10 text-destructive text-[10px]"
                    : "border-warning/20 bg-warning/10 text-warning text-[10px]"
                }
                title={`Late by ${r.lateMinutes} minutes ${
                  r.isLateWithinGrace ? "(Within grace)" : "(Exceeds grace)"
                }`}
              >
                +{r.lateMinutes}m
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: "checkOutTime",
        label: t("attendance.checkOut"),
        render: (_v, r) => (
          <div className="flex items-center gap-1.5 font-mono text-nx-ink">
            <span>{formatTime(r.checkOutTime)}</span>
            {r.earlyDepartureMinutes > 0 && (
              <Badge
                className={
                  r.isEarlyDepartureExceedingGrace
                    ? "border-destructive/20 bg-destructive/10 text-destructive text-[10px]"
                    : "border-warning/20 bg-warning/10 text-warning text-[10px]"
                }
                title={`Early departure by ${r.earlyDepartureMinutes} minutes ${
                  r.isEarlyDepartureWithinGrace ? "(Within grace)" : "(Exceeds grace)"
                }`}
              >
                -{r.earlyDepartureMinutes}m
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: "totalWorkedHours",
        label: t("attendance.worked"),
        render: (_v, r) => (
          <span className="font-mono font-medium text-nx-ink">{r.totalWorkedHours}h</span>
        ),
      },
      {
        key: "shiftOrScheduleName",
        label: t("attendance.scheduleOrShift"),
        hideOnMobile: true,
        render: (_v, r) => <span className="text-nx-ink-2">{r.shiftOrScheduleName}</span>,
      },
      {
        key: "policyDeviations",
        label: t("attendance.policyDeviations"),
        hideOnMobile: true,
        render: (_v, r) => (
          <div className="flex flex-wrap items-center gap-1">
            {r.isLateExceedingGrace && (
              <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px]">
                {t("attendance.lateExceeds")}
              </Badge>
            )}
            {r.isLateWithinGrace && (
              <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                {t("attendance.lateGrace")}
              </Badge>
            )}
            {r.isEarlyDepartureExceedingGrace && (
              <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px]">
                {t("attendance.earlyExceeds")}
              </Badge>
            )}
            {r.isEarlyDepartureWithinGrace && (
              <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                {t("attendance.earlyGrace")}
              </Badge>
            )}
            {!r.isLateExceedingGrace &&
              !r.isLateWithinGrace &&
              !r.isEarlyDepartureExceedingGrace &&
              !r.isEarlyDepartureWithinGrace && (
                <span className="text-nx-ink-3 text-[11px]">—</span>
              )}
          </div>
        ),
      },
      {
        key: "status",
        label: t("attendance.status"),
        render: (_v, r) => {
          let label = t("attendance.statusAbsent");
          let tone: CellStatusDotTone = "danger";
          if (r.isConfirmedAbsence) {
            label = t("attendance.statusConfirmedAbsence");
            tone = "danger";
          } else if (r.status === "Present" || r.status === 0) {
            label = t("attendance.statusPresent");
            tone = "success";
          } else if (r.status === "Incomplete" || r.status === 1) {
            label = t("attendance.statusIncomplete");
            tone = "warning";
          } else if (r.status === "NeedsReview" || r.status === 2) {
            label = t("attendance.statusNeedsReview");
            tone = "info";
          }
          return <CellStatusDot label={label} tone={tone} />;
        },
      },
      {
        key: "recordedOvertimeMinutes",
        label: t("attendance.overtime"),
        hideOnMobile: true,
        render: (_v, r) =>
          r.recordedOvertimeMinutes > 0 ? (
            <div className="flex items-center gap-1">
              <Badge
                variant="outline"
                className="border-info/30 bg-info/10 text-info text-[10px] font-mono"
                title={`Recorded: ${r.recordedOvertimeMinutes}m`}
              >
                {r.recordedOvertimeMinutes}m
              </Badge>
              {r.isOvertimeApproved ? (
                <Badge
                  className="border-primary/20 bg-primary/10 text-primary text-[10px] font-mono"
                  title={`Approved: ${r.approvedOvertimeMinutes}m`}
                >
                  ✓ {r.approvedOvertimeMinutes}m
                </Badge>
              ) : (
                canApproveOvertime && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => vm.openOvertimeModal(r)}
                    className="h-5 px-1.5 text-[10px] text-primary hover:bg-primary/10"
                  >
                    {t("attendance.approveBtn")}
                  </Button>
                )
              )}
            </div>
          ) : (
            <span className="text-nx-ink-3 text-[11px]">—</span>
          ),
      },
      {
        key: "sourceLabel",
        label: t("attendance.source"),
        hideOnMobile: true,
        render: (_v, r) => (
          <div className="flex items-center gap-1">
            <Badge variant="outline" className="border-nx-line text-[10px] text-nx-ink-3">
              {r.sourceLabel}
            </Badge>
            {r.isManuallyCorrected && (
              <span
                title={t("attendance.auditCorrection")}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-info/10 text-info text-[10px]"
              >
                ✎
              </span>
            )}
          </div>
        ),
      },
    ],
    [canApproveOvertime, language, t, vm],
  );

  return (
    <div className="space-y-6 p-4 sm:p-6 bg-nx-ground min-h-screen text-nx-ink">
      {/* ── Page Header ────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-nx-ink">
            {t("attendance.title")}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-nx-ink-2">{t("attendance.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canAssignSchedule && (
            <Button
              variant="outline"
              onClick={vm.openAssignmentModal}
              className="border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
            >
              <CalendarCheck className="me-1.5 h-4 w-4 text-nx-ink-2" />
              {t("attendance.assignSchedule")}
            </Button>
          )}

          {canConfirmAbsence && (
            <Button
              variant="outline"
              onClick={() => vm.openAbsenceModal()}
              className="border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
            >
              <UserX className="me-1.5 h-4 w-4 text-destructive" />
              {t("attendance.confirmAbsence")}
            </Button>
          )}

          {canImportCsv && (
            <Button
              variant="outline"
              onClick={vm.openCsvModal}
              className="border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
            >
              <FileSpreadsheet className="me-1.5 h-4 w-4 text-nx-ink-2" />
              {t("attendance.importCsv")}
            </Button>
          )}

          {canCreatePunch && (
            <>
              <Button
                variant="outline"
                onClick={() => setIsGpsModalOpen(true)}
                className="border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
              >
                <MapPin className="me-1.5 h-4 w-4 text-primary" />
                {t("attendance.gps.button")}
              </Button>
              <Button onClick={vm.openCreatePunch} className="font-medium">
                <Plus className="me-1.5 h-4 w-4" />
                {t("attendance.recordPunch")}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* ── Tab Switcher ────────────────────────────────────── */}
      <div className="flex items-center border-b border-nx-line gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => vm.setActiveTab("daily")}
          className={`flex items-center gap-2 px-4 py-2.5 h-auto rounded-none text-xs font-semibold border-b-2 transition-colors hover:bg-transparent ${
            vm.activeTab === "daily"
              ? "border-primary text-primary hover:text-primary"
              : "border-transparent text-nx-ink-3 hover:text-nx-ink"
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>{t("attendance.dailyLogs")}</span>
          <Badge
            variant="outline"
            className="ms-1 border-nx-line text-[10px] text-nx-ink-3 font-mono"
          >
            {vm.stats.totalRecords}
          </Badge>
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => vm.setActiveTab("period")}
          className={`flex items-center gap-2 px-4 py-2.5 h-auto rounded-none text-xs font-semibold border-b-2 transition-colors hover:bg-transparent ${
            vm.activeTab === "period"
              ? "border-primary text-primary hover:text-primary"
              : "border-transparent text-nx-ink-3 hover:text-nx-ink"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>{t("attendance.periodReports")}</span>
        </Button>
      </div>

      {/* ── Daily View Tab ──────────────────────────────────── */}
      {vm.activeTab === "daily" && (
        <div className="space-y-6">
          {/* ── KPI Stat Cards (Nexus Anatomy) ──────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("attendance.totalRecords")}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Clock className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold text-nx-ink">
                  {vm.stats.totalRecords}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.filterDateRange")}</p>
            </Card>

            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("attendance.present")}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-success/20 bg-success/10 text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold text-success">
                  {vm.stats.presentCount}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.completeIntervals")}</p>
            </Card>

            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("attendance.incomplete")}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-warning/20 bg-warning/10 text-warning">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold text-warning">
                  {vm.stats.incompleteCount}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.missingPunch")}</p>
            </Card>

            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("attendance.lateIncidents")}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive">
                  <Clock className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold text-destructive">
                  {vm.stats.lateCount}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.pastShiftStart")}</p>
            </Card>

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
                  {vm.stats.totalHours}
                </span>
                <span className="text-xs text-nx-ink-3">{t("attendance.hrsShort")}</span>
              </div>
              <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.sumDuration")}</p>
            </Card>

            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("attendance.overtimeRecAppr")}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-info/20 bg-info/10 text-info">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2 font-mono text-lg font-bold">
                <span className="text-info">{vm.stats.overtimeRecordedMins}m</span>
                <span className="text-nx-ink-3 text-sm">/</span>
                <span className="text-primary">{vm.stats.overtimeApprovedMins}m</span>
              </div>
              <p className="mt-1 text-[11px] text-nx-ink-3">
                {t("attendance.recordedVsAuthorized")}
              </p>
            </Card>
          </div>

          {/* ── Filter Bar ──────────────────────────────────────── */}
          <Card className="border-nx-line bg-nx-surface p-3 sm:p-4 text-nx-ink">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-nx-ink-3">{t("attendance.from")}</span>
                  <div className="w-40">
                    <DatePicker
                      value={vm.startDate}
                      onChange={vm.setStartDate}
                      maxDate={vm.endDate || undefined}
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
                      value={vm.endDate}
                      onChange={vm.setEndDate}
                      minDate={vm.startDate || undefined}
                      locale={getHrmsDateLocale(language)}
                      aria-label={t("attendance.to")}
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={vm.refresh}
                disabled={vm.isLoading}
                className="border-nx-line bg-nx-raised text-xs text-nx-ink hover:bg-nx-raised"
              >
                <RotateCw className={`me-1.5 h-3.5 w-3.5 ${vm.isLoading ? "animate-spin" : ""}`} />
                {t("attendance.refresh")}
              </Button>
            </div>
          </Card>

          {/* ── Attendance Log Table (Unified Data Workbench) ──────── */}
          <TanStackCrudTable<AttendanceRecord>
            tableId="hrms.attendance.records"
            data={vm.records}
            columns={columns}
            loading={vm.isLoading}
            error={vm.error}
            onRetry={vm.refresh}
            hideToolbar
            hidePagination
            enableResponsiveColumns
            stickyActions={canCorrect || canUpdatePunch}
            emptyMessage={t("attendance.noRecords")}
            renderRowActionButtons={
              canCorrect || canUpdatePunch
                ? (r) => (
                    <div className="flex items-center justify-end gap-1">
                      {canCorrect && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => vm.openCorrectionModal(r)}
                          className="h-7 w-7 p-0 text-nx-ink-3 hover:text-warning"
                          title={t("attendance.auditCorrection")}
                        >
                          <History className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {canUpdatePunch && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => vm.openEditPunch(r)}
                          className="h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink"
                          title={t("attendance.recordPunch")}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  )
                : undefined
            }
          />
        </div>
      )}

      {/* ── Period Summary View Tab ─────────────────────────── */}
      {vm.activeTab === "period" && (
        <PeriodAttendanceReportView
          report={vm.periodReport}
          isLoading={vm.isLoadingPeriodReport}
          error={vm.periodReportError}
          startDate={vm.startDate}
          endDate={vm.endDate}
          onStartDateChange={vm.setStartDate}
          onEndDateChange={vm.setEndDate}
          onRefresh={vm.loadPeriodReport}
          onOpenConfirmAbsence={
            canConfirmAbsence
              ? (staffId, staffName) => vm.openAbsenceModal(staffId, staffName)
              : undefined
          }
        />
      )}

      {/* ── Modals ─────────────────────────────────────────── */}
      <ManualPunchModal
        open={vm.isPunchModalOpen}
        onOpenChange={(open) => !open && vm.closePunchModal()}
        editingItem={vm.editingRecord}
        onSave={vm.savePunch}
        isSaving={vm.isSavingPunch}
        error={vm.punchError}
      />

      <GpsPunchModal
        open={isGpsModalOpen}
        onOpenChange={setIsGpsModalOpen}
        onSuccess={vm.refresh}
      />

      <CsvImportModal
        open={vm.isCsvModalOpen}
        onOpenChange={(open) => !open && vm.closeCsvModal()}
        onPreview={vm.previewCsv}
        onExecuteImport={vm.executeCsvImport}
        preview={vm.csvPreview}
        isPreviewing={vm.isPreviewingCsv}
        isImporting={vm.isImportingCsv}
        result={vm.csvResult}
        error={vm.csvError}
      />

      <ScheduleAssignmentModal
        open={vm.isAssignmentModalOpen}
        onOpenChange={(open) => !open && vm.closeAssignmentModal()}
        onSuccess={vm.refresh}
        onCreateScheduleAssignment={vm.createScheduleAssignment}
        onBulkAssignSchedule={vm.bulkAssignSchedule}
        onCreateShiftAssignment={vm.createShiftAssignment}
        onBulkAssignShift={vm.bulkAssignShift}
      />

      <AttendanceCorrectionModal
        isOpen={vm.isCorrectionModalOpen}
        onClose={vm.closeCorrectionModal}
        record={vm.correctingRecord}
        history={vm.correctionHistory}
        isLoadingHistory={vm.isLoadingHistory}
        onSubmit={vm.submitCorrection}
        isSubmitting={vm.isSubmittingCorrection}
        error={vm.correctionError}
      />

      <ApproveOvertimeModal
        isOpen={vm.isOvertimeModalOpen}
        onClose={vm.closeOvertimeModal}
        record={vm.overtimeRecord}
        onApprove={vm.approveOvertime}
        isSubmitting={vm.isSubmittingOvertime}
        error={vm.overtimeError}
      />

      <ConfirmAbsenceModal
        isOpen={vm.isAbsenceModalOpen}
        onClose={vm.closeAbsenceModal}
        onConfirm={vm.confirmAbsence}
        isSubmitting={vm.isSubmittingAbsence}
        error={vm.absenceError}
        defaultStaffMemberId={vm.absenceStaffMemberId}
        staffName={vm.absenceStaffName}
      />
    </div>
  );
}
