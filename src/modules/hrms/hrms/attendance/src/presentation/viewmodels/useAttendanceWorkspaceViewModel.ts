"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type {
  AttendanceRecord,
  AttendanceCorrectionHistory,
  SubmitAttendanceCorrectionRequest,
  ApproveOvertimeRequest,
  ConfirmAbsenceRequest,
  PeriodAttendanceReport,
} from "../../domain/entities/AttendanceRecord";
import type {
  CreateManualPunchDto,
  UpdateAttendancePunchDto,
  CsvPreviewResult,
  CsvImportExecutionResult,
} from "../../domain/interfaces/IAttendanceRepository";

export function useAttendanceWorkspaceViewModel() {
  const tenantId = useCurrentTenantId();
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const repo = hrmsContainer.attendanceRepository;

  // Active Tab
  const [activeTab, setActiveTab] = useState<"daily" | "period">("daily");

  const [startDate, setStartDate] = useState(() => {
    return toLocalDateInputValue(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000));
  });
  const [endDate, setEndDate] = useState(() => {
    return toLocalDateInputValue();
  });
  const [branchId, setBranchId] = useState<string | undefined>(undefined);
  const [staffMemberId, setStaffMemberId] = useState<string | undefined>(undefined);

  // Daily records state
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Period report state
  const [periodReport, setPeriodReport] = useState<PeriodAttendanceReport | null>(null);
  const [isLoadingPeriodReport, setIsLoadingPeriodReport] = useState(false);
  const [periodReportError, setPeriodReportError] = useState<string | null>(null);

  // Manual Punch Modal State
  const [isPunchModalOpen, setIsPunchModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [isSavingPunch, setIsSavingPunch] = useState(false);
  const [punchError, setPunchError] = useState<string | null>(null);

  // CSV Import Modal State
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [csvPreview, setCsvPreview] = useState<CsvPreviewResult | null>(null);
  const [isPreviewingCsv, setIsPreviewingCsv] = useState(false);
  const [isImportingCsv, setIsImportingCsv] = useState(false);
  const [csvResult, setCsvResult] = useState<CsvImportExecutionResult | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Schedule Assignment Modal State
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);

  // Sprint 3: Attendance Correction Modal State
  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState(false);
  const [correctingRecord, setCorrectingRecord] = useState<AttendanceRecord | null>(null);
  const [correctionHistory, setCorrectionHistory] = useState<AttendanceCorrectionHistory[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSubmittingCorrection, setIsSubmittingCorrection] = useState(false);
  const [correctionError, setCorrectionError] = useState<string | null>(null);

  // Sprint 3: Overtime Approval Modal State
  const [isOvertimeModalOpen, setIsOvertimeModalOpen] = useState(false);
  const [overtimeRecord, setOvertimeRecord] = useState<AttendanceRecord | null>(null);
  const [isSubmittingOvertime, setIsSubmittingOvertime] = useState(false);
  const [overtimeError, setOvertimeError] = useState<string | null>(null);

  // Sprint 3: Confirm Absence Modal State
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState(false);
  const [absenceStaffMemberId, setAbsenceStaffMemberId] = useState<string | undefined>(undefined);
  const [absenceStaffName, setAbsenceStaffName] = useState<string | undefined>(undefined);
  const [isSubmittingAbsence, setIsSubmittingAbsence] = useState(false);
  const [absenceError, setAbsenceError] = useState<string | null>(null);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setBranchId(undefined);
    setStaffMemberId(undefined);
    setRecords([]);
    setPeriodReport(null);
    setCorrectingRecord(null);
    setCorrectionHistory([]);
    setOvertimeRecord(null);
  }, [tenantId]);

  const loadRecords = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await repo.getRecords({
        startDate,
        endDate,
        branchId,
        staffMemberId,
      });
      setRecords(items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load attendance records";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [repo, startDate, endDate, branchId, staffMemberId, tenantId]);

  const loadPeriodReport = useCallback(async () => {
    setIsLoadingPeriodReport(true);
    setPeriodReportError(null);
    try {
      const report = await repo.getPeriodSummary({
        startDate,
        endDate,
        branchId,
        staffMemberId,
      });
      setPeriodReport(report);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load period attendance summary";
      setPeriodReportError(msg);
    } finally {
      setIsLoadingPeriodReport(false);
    }
  }, [repo, startDate, endDate, branchId, staffMemberId, tenantId]);

  useEffect(() => {
    if (activeTab === "daily") {
      loadRecords();
    } else {
      loadPeriodReport();
    }
  }, [activeTab, loadRecords, loadPeriodReport]);

  // Punch actions
  const openCreatePunch = () => {
    setEditingRecord(null);
    setPunchError(null);
    setIsPunchModalOpen(true);
  };

  const openEditPunch = (record: AttendanceRecord) => {
    setEditingRecord(record);
    setPunchError(null);
    setIsPunchModalOpen(true);
  };

  const closePunchModal = () => {
    setIsPunchModalOpen(false);
    setEditingRecord(null);
    setPunchError(null);
  };

  const savePunch = async (data: CreateManualPunchDto | UpdateAttendancePunchDto) => {
    setIsSavingPunch(true);
    setPunchError(null);
    try {
      if (editingRecord) {
        await repo.updatePunch(editingRecord.id, data as UpdateAttendancePunchDto);
      } else {
        await repo.createManualPunch(data as CreateManualPunchDto);
      }
      closePunchModal();
      toastSuccess({
        title: t("common.success"),
        description: t("attendance.recordPunch"),
      });
      await loadRecords();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save attendance punch";
      setPunchError(msg);
      toastError(msg);
      throw err;
    } finally {
      setIsSavingPunch(false);
    }
  };

  // CSV Import actions
  const openCsvModal = () => {
    setCsvPreview(null);
    setCsvResult(null);
    setCsvError(null);
    setIsCsvModalOpen(true);
  };

  const closeCsvModal = () => {
    setIsCsvModalOpen(false);
    setCsvPreview(null);
    setCsvResult(null);
    setCsvError(null);
  };

  const previewCsv = async (content: string, timezone: string = "UTC") => {
    setIsPreviewingCsv(true);
    setCsvError(null);
    try {
      const preview = await repo.previewCsv(content, timezone);
      setCsvPreview(preview);
      return preview;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to preview CSV";
      setCsvError(msg);
      toastError(msg);
      throw err;
    } finally {
      setIsPreviewingCsv(false);
    }
  };

  const executeCsvImport = async (
    content: string,
    timezone: string = "UTC",
    overwrite: boolean = false,
  ) => {
    setIsImportingCsv(true);
    setCsvError(null);
    try {
      const res = await repo.importCsv(content, timezone, overwrite);
      setCsvResult(res);
      toastSuccess({
        title: t("common.success"),
        description: t("attendance.importCsv"),
      });
      await loadRecords();
      return res;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to import attendance CSV";
      setCsvError(msg);
      toastError(msg);
      throw err;
    } finally {
      setIsImportingCsv(false);
    }
  };

  // Sprint 3: Audited Corrections
  const openCorrectionModal = async (record: AttendanceRecord) => {
    setCorrectingRecord(record);
    setCorrectionError(null);
    setIsCorrectionModalOpen(true);
    setIsLoadingHistory(true);
    try {
      const history = await repo.getCorrections(record.id);
      setCorrectionHistory(history);
    } catch {
      setCorrectionHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const closeCorrectionModal = () => {
    setIsCorrectionModalOpen(false);
    setCorrectingRecord(null);
    setCorrectionHistory([]);
    setCorrectionError(null);
  };

  const submitCorrection = async (request: SubmitAttendanceCorrectionRequest) => {
    if (!correctingRecord) return;
    setIsSubmittingCorrection(true);
    setCorrectionError(null);
    try {
      await repo.submitCorrection(correctingRecord.id, request);
      closeCorrectionModal();
      toastSuccess({
        title: t("common.success"),
        description: t("attendance.auditCorrection"),
      });
      await loadRecords();
      if (activeTab === "period") {
        await loadPeriodReport();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit attendance correction";
      setCorrectionError(msg);
      toastError(msg);
      throw err;
    } finally {
      setIsSubmittingCorrection(false);
    }
  };

  // Sprint 3: Overtime Approval
  const openOvertimeModal = (record: AttendanceRecord) => {
    setOvertimeRecord(record);
    setOvertimeError(null);
    setIsOvertimeModalOpen(true);
  };

  const closeOvertimeModal = () => {
    setIsOvertimeModalOpen(false);
    setOvertimeRecord(null);
    setOvertimeError(null);
  };

  const approveOvertime = async (request: ApproveOvertimeRequest) => {
    if (!overtimeRecord) return;
    setIsSubmittingOvertime(true);
    setOvertimeError(null);
    try {
      await repo.approveOvertime(overtimeRecord.id, request);
      closeOvertimeModal();
      toastSuccess({
        title: t("common.success"),
        description: t("attendance.approveBtn"),
      });
      await loadRecords();
      if (activeTab === "period") {
        await loadPeriodReport();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to approve overtime";
      setOvertimeError(msg);
      toastError(msg);
      throw err;
    } finally {
      setIsSubmittingOvertime(false);
    }
  };

  // Sprint 3: Confirm Absence
  const openAbsenceModal = (targetStaffId?: string, targetStaffName?: string) => {
    setAbsenceStaffMemberId(targetStaffId);
    setAbsenceStaffName(targetStaffName);
    setAbsenceError(null);
    setIsAbsenceModalOpen(true);
  };

  const closeAbsenceModal = () => {
    setIsAbsenceModalOpen(false);
    setAbsenceStaffMemberId(undefined);
    setAbsenceStaffName(undefined);
    setAbsenceError(null);
  };

  const confirmAbsence = async (request: ConfirmAbsenceRequest) => {
    setIsSubmittingAbsence(true);
    setAbsenceError(null);
    try {
      await repo.confirmAbsence(request);
      closeAbsenceModal();
      toastSuccess({
        title: t("common.success"),
        description: t("attendance.confirmAbsence"),
      });
      await loadRecords();
      if (activeTab === "period") {
        await loadPeriodReport();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm absence";
      setAbsenceError(msg);
      toastError(msg);
      throw err;
    } finally {
      setIsSubmittingAbsence(false);
    }
  };

  // Statistics calculation for daily records
  const totalHours = records.reduce((acc, r) => acc + (Number(r.totalWorkedHours) || 0), 0);
  const presentCount = records.filter((r) => r.status === "Present" || r.status === 0).length;
  const incompleteCount = records.filter((r) => r.status === "Incomplete" || r.status === 1).length;
  const lateCount = records.filter((r) => r.lateMinutes > 0).length;
  const earlyDepartureCount = records.filter((r) => r.earlyDepartureMinutes > 0).length;
  const overtimeRecordedMins = records.reduce(
    (acc, r) => acc + (r.recordedOvertimeMinutes || 0),
    0,
  );
  const overtimeApprovedMins = records.reduce(
    (acc, r) => acc + (r.approvedOvertimeMinutes || 0),
    0,
  );

  return {
    activeTab,
    setActiveTab,

    records,
    isLoading,
    error,
    startDate,
    endDate,
    branchId,
    staffMemberId,
    setStartDate,
    setEndDate,
    setBranchId,
    setStaffMemberId,
    refresh: () => {
      if (activeTab === "daily") {
        return loadRecords();
      } else {
        return loadPeriodReport();
      }
    },

    // Statistics
    stats: {
      totalRecords: records.length,
      presentCount,
      incompleteCount,
      lateCount,
      earlyDepartureCount,
      totalHours: Math.round(totalHours * 100) / 100,
      overtimeRecordedMins,
      overtimeApprovedMins,
    },

    // Period Report
    periodReport,
    isLoadingPeriodReport,
    periodReportError,
    loadPeriodReport,

    // Manual Punch Modal
    isPunchModalOpen,
    editingRecord,
    isSavingPunch,
    punchError,
    openCreatePunch,
    openEditPunch,
    closePunchModal,
    savePunch,

    // CSV Modal
    isCsvModalOpen,
    csvPreview,
    isPreviewingCsv,
    isImportingCsv,
    csvResult,
    csvError,
    openCsvModal,
    closeCsvModal,
    previewCsv,
    executeCsvImport,

    // Schedule Assignment Modal
    isAssignmentModalOpen,
    openAssignmentModal: () => setIsAssignmentModalOpen(true),
    closeAssignmentModal: () => setIsAssignmentModalOpen(false),
    createScheduleAssignment: repo.createScheduleAssignment.bind(repo),
    bulkAssignSchedule: repo.bulkAssignSchedule.bind(repo),
    createShiftAssignment: repo.createShiftAssignment.bind(repo),
    bulkAssignShift: repo.bulkAssignShift.bind(repo),

    // Sprint 3: Audited Corrections
    isCorrectionModalOpen,
    correctingRecord,
    correctionHistory,
    isLoadingHistory,
    isSubmittingCorrection,
    correctionError,
    openCorrectionModal,
    closeCorrectionModal,
    submitCorrection,

    // Sprint 3: Overtime Approval
    isOvertimeModalOpen,
    overtimeRecord,
    isSubmittingOvertime,
    overtimeError,
    openOvertimeModal,
    closeOvertimeModal,
    approveOvertime,

    // Sprint 3: Confirm Absence
    isAbsenceModalOpen,
    absenceStaffMemberId,
    absenceStaffName,
    isSubmittingAbsence,
    absenceError,
    openAbsenceModal,
    closeAbsenceModal,
    confirmAbsence,
  };
}
