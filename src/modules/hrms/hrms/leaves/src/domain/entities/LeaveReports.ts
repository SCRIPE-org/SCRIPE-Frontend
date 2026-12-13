/** Domain report projection summarizing a staff member's annual leave utilization. */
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

/** Domain report projection representing an upcoming approved leave entry. */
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
