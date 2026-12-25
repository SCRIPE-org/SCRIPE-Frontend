export type AttendanceSource = "Manual" | "Import" | "System" | 0 | 1 | 2;
export type AttendanceStatus = "Present" | "Incomplete" | "NeedsReview" | "Absent" | 0 | 1 | 2 | 3;

export interface AttendanceCorrectionHistory {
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
}

export interface AttendanceRecordData {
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
  source: AttendanceSource;
  status: AttendanceStatus;
  shiftOrScheduleName?: string | null;
  workScheduleId?: string | null;
  workScheduleName?: string | null;
  shiftTemplateId?: string | null;
  shiftTemplateName?: string | null;
  timezone: string;
  externalRowKey?: string | null;
  notes?: string | null;
  isManuallyCorrected: boolean;
  // Sprint 3 fields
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
  corrections?: AttendanceCorrectionHistory[];
  createdAt?: string;
  modifiedAt?: string | null;
}

export class AttendanceRecord {
  constructor(private readonly data: AttendanceRecordData) {}

  get id() {
    return this.data.id;
  }
  get staffMemberId() {
    return this.data.staffMemberId;
  }
  get staffMemberName() {
    return this.data.staffMemberName;
  }
  get employeeCode() {
    return this.data.employeeCode;
  }
  get homeBranchId() {
    return this.data.homeBranchId;
  }
  get homeBranchName() {
    return this.data.homeBranchName;
  }
  get date() {
    return this.data.date;
  }
  get checkInTime() {
    return this.data.checkInTime;
  }
  get checkOutTime() {
    return this.data.checkOutTime;
  }
  get totalWorkedHours() {
    return this.data.totalWorkedHours;
  }
  get source() {
    return this.data.source;
  }
  get status() {
    return this.data.status;
  }
  get shiftOrScheduleName() {
    return (
      this.data.shiftOrScheduleName ??
      this.data.shiftTemplateName ??
      this.data.workScheduleName ??
      "—"
    );
  }
  get timezone() {
    return this.data.timezone;
  }
  get notes() {
    return this.data.notes;
  }
  get isManuallyCorrected() {
    return this.data.isManuallyCorrected;
  }
  get createdAt() {
    return this.data.createdAt;
  }
  get modifiedAt() {
    return this.data.modifiedAt;
  }

  // Sprint 3 getters
  get lateMinutes() {
    return this.data.lateMinutes ?? 0;
  }
  get earlyDepartureMinutes() {
    return this.data.earlyDepartureMinutes ?? 0;
  }
  get isLateWithinGrace() {
    return !!this.data.isLateWithinGrace;
  }
  get isLateExceedingGrace() {
    return !!this.data.isLateExceedingGrace;
  }
  get isEarlyDepartureWithinGrace() {
    return !!this.data.isEarlyDepartureWithinGrace;
  }
  get isEarlyDepartureExceedingGrace() {
    return !!this.data.isEarlyDepartureExceedingGrace;
  }
  get recordedOvertimeMinutes() {
    return this.data.recordedOvertimeMinutes ?? 0;
  }
  get approvedOvertimeMinutes() {
    return this.data.approvedOvertimeMinutes ?? 0;
  }
  get isOvertimeApproved() {
    return !!this.data.isOvertimeApproved;
  }
  get overtimeApprovedByUserId() {
    return this.data.overtimeApprovedByUserId;
  }
  get overtimeApprovedAt() {
    return this.data.overtimeApprovedAt;
  }
  get overtimeApprovalNotes() {
    return this.data.overtimeApprovalNotes;
  }
  get isConfirmedAbsence() {
    return !!this.data.isConfirmedAbsence;
  }
  get confirmedAbsenceReason() {
    return this.data.confirmedAbsenceReason;
  }
  get confirmedAbsenceByUserId() {
    return this.data.confirmedAbsenceByUserId;
  }
  get confirmedAbsenceAt() {
    return this.data.confirmedAbsenceAt;
  }
  get corrections() {
    return this.data.corrections ?? [];
  }

  get statusLabel(): string {
    if (this.data.isConfirmedAbsence) return "Confirmed Absence";
    if (this.data.status === 0 || this.data.status === "Present") return "Present";
    if (this.data.status === 1 || this.data.status === "Incomplete") return "Incomplete";
    if (this.data.status === 2 || this.data.status === "NeedsReview") return "Needs Review";
    if (this.data.status === 3 || this.data.status === "Absent") return "Absent";
    return String(this.data.status);
  }

  get sourceLabel(): string {
    if (this.data.source === 0 || this.data.source === "Manual") return "Manual";
    if (this.data.source === 1 || this.data.source === "Import") return "CSV Import";
    if (this.data.source === 2 || this.data.source === "System") return "System";
    return String(this.data.source);
  }

  copyWith(updates: Partial<AttendanceRecordData>): AttendanceRecord {
    return new AttendanceRecord({ ...this.data, ...updates });
  }
}

export interface PeriodAttendanceStaffSummary {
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

export interface PeriodAttendanceReport {
  startDate: string;
  endDate: string;
  totalStaffCount: number;
  totalHoursWorked: number;
  totalHoursExpected: number;
  totalHoursVariance: number;
  totalOvertimeMinutesRecorded: number;
  totalOvertimeMinutesApproved: number;
  summaries: PeriodAttendanceStaffSummary[];
}

export interface SubmitAttendanceCorrectionRequest {
  newCheckInTime?: string | null;
  newCheckOutTime?: string | null;
  reason: string;
}

export interface ApproveOvertimeRequest {
  approvedMinutes: number;
  notes?: string | null;
  overtimeCategory?: number | null;
}

export interface ConfirmAbsenceRequest {
  staffMemberId: string;
  date: string;
  reason: string;
}

export interface PeriodSummaryParams {
  startDate: string;
  endDate: string;
  branchId?: string;
  staffMemberId?: string;
}
