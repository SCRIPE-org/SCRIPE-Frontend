"use client";

import React from "react";
import {
  Clock,
  Plus,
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
import { Input } from "@core/ui/input";
import { useI18n } from "@core/providers/i18n-provider";
import { useAttendanceWorkspaceViewModel } from "../viewmodels/useAttendanceWorkspaceViewModel";
import { ManualPunchModal } from "../components/ManualPunchModal";
import { CsvImportModal } from "../components/CsvImportModal";
import { ScheduleAssignmentModal } from "../components/ScheduleAssignmentModal";
import { AttendanceCorrectionModal } from "../components/AttendanceCorrectionModal";
import { ApproveOvertimeModal } from "../components/ApproveOvertimeModal";
import { ConfirmAbsenceModal } from "../components/ConfirmAbsenceModal";
import { PeriodAttendanceReportView } from "../components/PeriodAttendanceReportView";

export function AttendanceWorkspaceView() {
  const { t } = useI18n();
  const vm = useAttendanceWorkspaceViewModel();

  function formatTime(isoString?: string | null): string {
    if (!isoString) return "—";
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    } catch {
      return "—";
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 bg-nx-ground min-h-screen text-nx-ink">
      {/* ── Page Header ────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-nx-ink">
              {t("attendance.title")}
            </h1>
            <Badge className="border-primary/20 bg-primary/10 text-primary">
              {t("attendance.phaseBadge")}
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-nx-ink-2">
            {t("attendance.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={vm.openAssignmentModal}
            className="border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
          >
            <CalendarCheck className="me-1.5 h-4 w-4 text-nx-ink-2" />
            {t("attendance.assignSchedule")}
          </Button>

          <Button
            variant="outline"
            onClick={() => vm.openAbsenceModal()}
            className="border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
          >
            <UserX className="me-1.5 h-4 w-4 text-destructive" />
            {t("attendance.confirmAbsence")}
          </Button>

          <Button
            variant="outline"
            onClick={vm.openCsvModal}
            className="border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
          >
            <FileSpreadsheet className="me-1.5 h-4 w-4 text-nx-ink-2" />
            {t("attendance.importCsv")}
          </Button>

          <Button
            onClick={vm.openCreatePunch}
            className="bg-primary text-nx-on-fill font-medium hover:opacity-90"
          >
            <Plus className="me-1.5 h-4 w-4" />
            {t("attendance.recordPunch")}
          </Button>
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
          <Badge variant="outline" className="ms-1 border-nx-line text-[10px] text-nx-ink-3 font-mono">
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
              <p className="mt-1 text-[11px] text-nx-ink-3">{t("attendance.recordedVsAuthorized")}</p>
            </Card>
          </div>

          {/* ── Filter Bar ──────────────────────────────────────── */}
          <Card className="border-nx-line bg-nx-surface p-3 sm:p-4 text-nx-ink">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-nx-ink-3">{t("attendance.from")}</span>
                  <Input
                    type="date"
                    value={vm.startDate}
                    onChange={(e) => vm.setStartDate(e.target.value)}
                    className="h-8 w-36 border-nx-line bg-nx-ground text-xs text-nx-ink font-mono"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-nx-ink-3">{t("attendance.to")}</span>
                  <Input
                    type="date"
                    value={vm.endDate}
                    onChange={(e) => vm.setEndDate(e.target.value)}
                    className="h-8 w-36 border-nx-line bg-nx-ground text-xs text-nx-ink font-mono"
                  />
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={vm.refresh}
                disabled={vm.isLoading}
                className="border-nx-line bg-nx-raised/40 text-xs text-nx-ink hover:bg-nx-raised"
              >
                <RotateCw className={`me-1.5 h-3.5 w-3.5 ${vm.isLoading ? "animate-spin" : ""}`} />
                {t("attendance.refresh")}
              </Button>
            </div>
          </Card>

          {/* ── Attendance Log Table ────────────────────────────── */}
          <Card className="border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
            {vm.isLoading && (
              <div className="p-8 text-center text-xs text-nx-ink-3">
                {t("attendance.loadingRecords")}
              </div>
            )}

            {vm.error && (
              <div className="p-4 border-b border-destructive/20 bg-destructive/10 text-xs text-destructive">
                {vm.error}
              </div>
            )}

            {!vm.isLoading && vm.records.length === 0 && (
              <div className="p-12 text-center text-sm text-nx-ink-3">
                {t("attendance.noRecords")}
              </div>
            )}

            {!vm.isLoading && vm.records.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-nx-line bg-nx-raised/40 text-nx-ink-3">
                    <tr>
                      <th className="py-2.5 px-3">{t("attendance.employee")}</th>
                      <th className="py-2.5 px-3">{t("attendance.date")}</th>
                      <th className="py-2.5 px-3">{t("attendance.checkIn")}</th>
                      <th className="py-2.5 px-3">{t("attendance.checkOut")}</th>
                      <th className="py-2.5 px-3">{t("attendance.worked")}</th>
                      <th className="py-2.5 px-3">{t("attendance.scheduleOrShift")}</th>
                      <th className="py-2.5 px-3">{t("attendance.policyDeviations")}</th>
                      <th className="py-2.5 px-3">{t("attendance.status")}</th>
                      <th className="py-2.5 px-3">{t("attendance.overtime")}</th>
                      <th className="py-2.5 px-3">{t("attendance.source")}</th>
                      <th className="py-2.5 px-3 text-end">{t("attendance.actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nx-line">
                    {vm.records.map((r) => (
                      <tr key={r.id} className="hover:bg-nx-raised/30 transition-colors">
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-nx-ink">{r.staffMemberName}</div>
                          <div className="font-mono text-[11px] text-nx-ink-3">{r.employeeCode}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-nx-ink-2">{r.date}</td>
                        <td className="py-2.5 px-3 font-mono text-nx-ink">
                          <div className="flex items-center gap-1.5">
                            <span>{formatTime(r.checkInTime)}</span>
                            {r.lateMinutes > 0 && (
                              <Badge
                                className={
                                  r.isLateExceedingGrace
                                    ? "border-destructive/20 bg-destructive/10 text-destructive text-[10px]"
                                    : "border-warning/20 bg-warning/10 text-warning text-[10px]"
                                }
                                title={`Late by ${r.lateMinutes} minutes ${r.isLateWithinGrace ? "(Within grace)" : "(Exceeds grace)"}`}
                              >
                                +{r.lateMinutes}m
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-nx-ink">
                          <div className="flex items-center gap-1.5">
                            <span>{formatTime(r.checkOutTime)}</span>
                            {r.earlyDepartureMinutes > 0 && (
                              <Badge
                                className={
                                  r.isEarlyDepartureExceedingGrace
                                    ? "border-destructive/20 bg-destructive/10 text-destructive text-[10px]"
                                    : "border-warning/20 bg-warning/10 text-warning text-[10px]"
                                }
                                title={`Early departure by ${r.earlyDepartureMinutes} minutes ${r.isEarlyDepartureWithinGrace ? "(Within grace)" : "(Exceeds grace)"}`}
                              >
                                -{r.earlyDepartureMinutes}m
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium text-nx-ink">
                          {r.totalWorkedHours}h
                        </td>
                        <td className="py-2.5 px-3 text-nx-ink-2">
                          {r.shiftOrScheduleName}
                        </td>
                        <td className="py-2.5 px-3">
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
                        </td>
                        <td className="py-2.5 px-3">
                          {r.isConfirmedAbsence ? (
                            <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px]">
                              {t("attendance.statusConfirmedAbsence")}
                            </Badge>
                          ) : r.status === "Present" || r.status === 0 ? (
                            <Badge className="border-success/20 bg-success/10 text-success text-[10px]">
                              {t("attendance.statusPresent")}
                            </Badge>
                          ) : r.status === "Incomplete" || r.status === 1 ? (
                            <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                              {t("attendance.statusIncomplete")}
                            </Badge>
                          ) : r.status === "NeedsReview" || r.status === 2 ? (
                            <Badge className="border-info/20 bg-info/10 text-info text-[10px]">
                              {t("attendance.statusNeedsReview")}
                            </Badge>
                          ) : (
                            <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px]">
                              {t("attendance.statusAbsent")}
                            </Badge>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {r.recordedOvertimeMinutes > 0 ? (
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
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => vm.openOvertimeModal(r)}
                                  className="h-5 px-1.5 text-[10px] text-primary hover:bg-primary/10"
                                >
                                  {t("attendance.approveBtn")}
                                </Button>
                              )}
                            </div>
                          ) : (
                            <span className="text-nx-ink-3 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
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
                        </td>
                        <td className="py-2.5 px-3 text-end">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => vm.openCorrectionModal(r)}
                              className="h-7 w-7 p-0 text-nx-ink-3 hover:text-warning"
                              title="Audited Correction"
                            >
                              <History className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => vm.openEditPunch(r)}
                              className="h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink"
                              title="Direct Adjust Punch"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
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
          onOpenConfirmAbsence={(staffId, staffName) => vm.openAbsenceModal(staffId, staffName)}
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
