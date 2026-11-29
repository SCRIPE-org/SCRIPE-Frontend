export interface AttendanceRecordDto {
  id: string;
  staffMemberId: string;
  staffMemberName: string;
  employeeCode: string;
  homeBranchId?: string | null;
  homeBranchName?: string | null;
  date: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  totalWorkedHours: number;
  source: string | number;
  status: string | number;
  shiftOrScheduleName?: string | null;
  workScheduleId?: string | null;
  workScheduleName?: string | null;
  shiftTemplateId?: string | null;
  shiftTemplateName?: string | null;
  timezone: string;
  externalRowKey?: string | null;
  notes?: string | null;
  isManuallyCorrected: boolean;
  lateMinutes?: number;
  earlyDepartureMinutes?: number;
  isLateWithinGrace?: boolean;
  isLateExceedingGrace?: boolean;
  isEarlyDepartureWithinGrace?: boolean;
  isEarlyDepartureExceedingGrace?: boolean;
  recordedOvertimeMinutes?: number;
  approvedOvertimeMinutes?: number;
  isOvertimeApproved?: boolean;
  overtimeApprovedByUserId?: string | null;
  overtimeApprovedAt?: string | null;
  overtimeApprovalNotes?: string | null;
  isConfirmedAbsence?: boolean;
  confirmedAbsenceReason?: string | null;
  confirmedAbsenceByUserId?: string | null;
  confirmedAbsenceAt?: string | null;
  corrections?: Array<{
    id: string;
    attendanceRecordId: string;
    previousCheckInTime?: string | null;
    previousCheckOutTime?: string | null;
    newCheckInTime?: string | null;
    newCheckOutTime?: string | null;
    previousWorkedHours: number;
    newWorkedHours: number;
    reason: string;
    correctedByUserId?: string | null;
    correctedByUserName?: string | null;
    createdAt: string;
  }>;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface StaffScheduleAssignmentDto {
  id: string;
  staffMemberId: string;
  staffMemberName: string;
  employeeCode: string;
  workScheduleId: string;
  workScheduleName: string;
  workScheduleCode: string;
  weeklyHours: number;
  effectiveStartDate: string;
  effectiveEndDate?: string | null;
  isPrimary: boolean;
  isActive: boolean;
  notes?: string | null;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface StaffShiftAssignmentDto {
  id: string;
  staffMemberId: string;
  staffMemberName: string;
  employeeCode: string;
  shiftTemplateId: string;
  shiftTemplateName: string;
  shiftTemplateCode: string;
  date: string;
  customStartTime?: string | null;
  customEndTime?: string | null;
  isOvernight: boolean;
  durationHours: number;
  colorHex?: string | null;
  notes?: string | null;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface CsvPreviewDto {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  conflictRows: number;
  rows: Array<{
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
  }>;
}

export interface CsvImportResultDto {
  processedCount: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: string[];
}

export interface PeriodAttendanceStaffSummaryDto {
  staffMemberId: string;
  staffMemberName: string;
  employeeCode: string;
  homeBranchId?: string | null;
  homeBranchName?: string | null;
  scheduledDaysCount: number;
  presentDaysCount: number;
  lateDaysCount: number;
  earlyDepartureDaysCount: number;
  incompleteDaysCount: number;
  confirmedAbsenceDaysCount: number;
  totalWorkedHours: number;
  expectedWorkHours: number;
  hoursVariance: number;
  recordedOvertimeMinutes: number;
  approvedOvertimeMinutes: number;
  reviewRequiredCount: number;
}

export interface PeriodAttendanceReportDto {
  startDate: string;
  endDate: string;
  totalStaffCount: number;
  totalHoursWorked: number;
  totalHoursExpected: number;
  totalHoursVariance: number;
  totalOvertimeMinutesRecorded: number;
  totalOvertimeMinutesApproved: number;
  summaries: PeriodAttendanceStaffSummaryDto[];
}
