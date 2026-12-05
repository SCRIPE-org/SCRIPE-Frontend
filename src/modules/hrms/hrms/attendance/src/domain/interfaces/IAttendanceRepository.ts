import type { AttendanceRecord } from "../entities/AttendanceRecord";
import type { StaffScheduleAssignment } from "../entities/StaffScheduleAssignment";
import type { StaffShiftAssignment } from "../entities/StaffShiftAssignment";

export interface AttendanceFilterParams {
  startDate: string;
  endDate: string;
  branchId?: string;
  staffMemberId?: string;
}

export interface CreateManualPunchDto {
  staffMemberId: string;
  date: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  shiftTemplateId?: string | null;
  timezone?: string;
  notes?: string | null;
}

export interface UpdateAttendancePunchDto {
  checkInTime?: string | null;
  checkOutTime?: string | null;
  status?: number | string;
  notes?: string | null;
}

export interface CsvPreviewRow {
  rowIndex: number;
  employeeCode: string;
  staffMemberName?: string | null;
  staffMemberId?: string | null;
  date?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  totalWorkedHours: number;
  status: string | number;
  isValid: boolean;
  isDuplicate: boolean;
  isConflict: boolean;
  errorMessage?: string | null;
}

export interface CsvPreviewResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  conflictRows: number;
  rows: CsvPreviewRow[];
}

export interface CsvImportExecutionResult {
  processedCount: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: string[];
}

export interface CreateScheduleAssignmentDto {
  staffMemberId: string;
  workScheduleId: string;
  effectiveStartDate: string;
  effectiveEndDate?: string | null;
  isPrimary?: boolean;
  notes?: string | null;
}

export interface UpdateScheduleAssignmentDto {
  workScheduleId: string;
  effectiveStartDate: string;
  effectiveEndDate?: string | null;
  isPrimary?: boolean;
  isActive?: boolean;
  notes?: string | null;
}

export interface BulkAssignScheduleDto {
  staffMemberIds: string[];
  workScheduleId: string;
  effectiveStartDate: string;
  effectiveEndDate?: string | null;
  isPrimary?: boolean;
  notes?: string | null;
}

export interface CreateShiftAssignmentDto {
  staffMemberId: string;
  shiftTemplateId: string;
  date: string;
  customStartTime?: string | null;
  customEndTime?: string | null;
  notes?: string | null;
}

export interface BulkAssignShiftDto {
  staffMemberIds: string[];
  shiftTemplateId: string;
  startDate: string;
  endDate: string;
  daysOfWeek?: number[];
  notes?: string | null;
}

export interface IAttendanceRepository {
  // Attendance
  getRecords(params: AttendanceFilterParams): Promise<AttendanceRecord[]>;
  getRecordById(id: string): Promise<AttendanceRecord>;
  createManualPunch(dto: CreateManualPunchDto): Promise<{ id: string }>;
  updatePunch(id: string, dto: UpdateAttendancePunchDto): Promise<void>;
  previewCsv(csvContent: string, timezone?: string): Promise<CsvPreviewResult>;
  importCsv(
    csvContent: string,
    timezone?: string,
    overwrite?: boolean,
  ): Promise<CsvImportExecutionResult>;

  // Schedule Assignments
  getScheduleAssignments(staffMemberId: string): Promise<StaffScheduleAssignment[]>;
  createScheduleAssignment(dto: CreateScheduleAssignmentDto): Promise<{ id: string }>;
  updateScheduleAssignment(id: string, dto: UpdateScheduleAssignmentDto): Promise<void>;
  deleteScheduleAssignment(id: string): Promise<void>;
  bulkAssignSchedule(dto: BulkAssignScheduleDto): Promise<{ assignedCount: number }>;

  // Shift Assignments
  getShiftAssignments(
    staffMemberId: string,
    startDate: string,
    endDate: string,
  ): Promise<StaffShiftAssignment[]>;
  createShiftAssignment(dto: CreateShiftAssignmentDto): Promise<{ id: string }>;
  deleteShiftAssignment(id: string): Promise<void>;
  bulkAssignShift(dto: BulkAssignShiftDto): Promise<{ assignedCount: number }>;

  // Sprint 3: Corrections, Overtime & Reports
  submitCorrection(
    id: string,
    request: import("../entities/AttendanceRecord").SubmitAttendanceCorrectionRequest,
  ): Promise<void>;
  getCorrections(
    id: string,
  ): Promise<import("../entities/AttendanceRecord").AttendanceCorrectionHistory[]>;
  approveOvertime(
    id: string,
    request: import("../entities/AttendanceRecord").ApproveOvertimeRequest,
  ): Promise<void>;
  confirmAbsence(
    request: import("../entities/AttendanceRecord").ConfirmAbsenceRequest,
  ): Promise<{ id: string }>;
  getPeriodSummary(
    params: import("../entities/AttendanceRecord").PeriodSummaryParams,
  ): Promise<import("../entities/AttendanceRecord").PeriodAttendanceReport>;
}
