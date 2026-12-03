export interface WorkingDayBreakdownItem {
  date: string;
  dayOfWeek: string;
  isWorkingDay: boolean;
  isHoliday: boolean;
  isChargeable: boolean;
  holidayName?: string | null;
  shiftName?: string | null;
  reason?: string | null;
}

export interface CalculateWorkingDaysRequest {
  staffMemberId: string;
  startDate: string;
  endDate: string;
}

export interface CalculateWorkingDaysResponse {
  staffMemberId: string;
  startDate: string;
  endDate: string;
  calendarDays: number;
  workingDaysCount: number;
  holidaysCount: number;
  restDaysCount: number;
  hasAssignedSchedule: boolean;
  requiresReview: boolean;
  reviewReason?: string | null;
  breakdown: WorkingDayBreakdownItem[];
}

export interface ExecuteCarryoverRequest {
  fromYear: number;
  toYear: number;
  branchId?: string | null;
  maxCarryoverCap?: number | null;
}

export interface CarryoverStaffResult {
  staffMemberId: string;
  employeeCode: string;
  fullName: string;
  daysCarriedOver: number;
  daysExpired?: number;
  outstandingUncarriedDays?: number;
  requiresReview?: boolean;
  reviewReason?: string | null;
}

export interface ExecuteCarryoverResponse {
  fromYear: number;
  toYear: number;
  processedCount: number;
  totalDaysCarriedOver: number;
  totalDaysExpired?: number;
  totalOutstandingUncarriedDays?: number;
  employeesRequiringReviewCount?: number;
  staffCarriedOver: CarryoverStaffResult[];
}

export interface RecordLeaveSettlementRequest {
  staffMemberId: string;
  year: number;
  daysToSettle: number;
  notes?: string | null;
  leaveYear?: number;
  settledDays?: number;
  reason?: string | null;
  idempotencyKey?: string | null;
}

export interface RecordLeaveSettlementResponse {
  leaveBalanceId: string;
  staffMemberId: string;
  year: number;
  daysSettled: number;
  remainingDays: number;
  outstandingDaysBefore?: number;
  outstandingDaysAfter?: number;
  notes?: string | null;
  recordedAt: string;
}

export interface LeaveBalanceSummaryItem {
  staffMemberId: string;
  employeeCode: string;
  fullName: string;
  departmentName?: string | null;
  branchName?: string | null;
  entitledDays: number;
  carriedOverDays: number;
  usedDays: number;
  remainingDays: number;
  utilizationRate: number;
  requiresReview: boolean;
}

export interface LeaveBalancesSummaryReportResponse {
  year: number;
  branchId?: string | null;
  totalStaffCount: number;
  totalEntitledDays: number;
  totalUsedDays: number;
  totalRemainingDays: number;
  averageUtilizationRate: number;
  balancesRequiringReviewCount: number;
  staffWithLowBalanceCount: number;
  items: LeaveBalanceSummaryItem[];
}

export interface UpcomingApprovedLeaveItem {
  leaveRequestId: string;
  staffMemberId: string;
  employeeCode: string;
  fullName: string;
  departmentName?: string | null;
  branchName?: string | null;
  leaveTypeNameEn: string;
  leaveTypeNameAr: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
}
