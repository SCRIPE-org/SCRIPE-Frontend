export interface DistributionItemDto {
  id: string;
  name: string;
  nameAr?: string | null;
  count: number;
}

export interface WorkforcePulseDto {
  totalHeadcount: number;
  activeCount: number;
  probationCount: number;
  pendingStartCount: number;
  endedCount: number;
  branchDistribution: DistributionItemDto[];
  departmentDistribution: DistributionItemDto[];
}

export interface ExpiringContractSummaryDto {
  staffMemberId: string;
  staffName: string;
  contractId: string;
  contractNumber: string;
  contractType: string;
  endDate: string;
  daysRemaining: number;
}

export interface PendingLeaveSummaryDto {
  leaveRequestId: string;
  staffMemberId: string;
  staffName: string;
  leaveTypeName: string;
  leaveTypeNameAr?: string | null;
  leaveTypeCode?: string | null;
  startDate: string;
  endDate: string;
  totalDays: number;
}

export interface AttentionPulseDto {
  contractsExpiring30DaysCount: number;
  contractsExpiring60DaysCount: number;
  expiringContracts: ExpiringContractSummaryDto[];
  pendingLeaveRequestsCount: number;
  pendingLeaveRequests: PendingLeaveSummaryDto[];
  unassignedCompensationCount: number;
}

export interface AttendanceSnapshotDto {
  asOfDate: string;
  scheduledCount: number;
  presentCount: number;
  lateCount: number;
  incompletePunchesCount: number;
  confirmedAbsentCount: number;
  approvedLeaveCount: number;
  hasRecordedData?: boolean;
  isNonWorkingDay?: boolean;
  nonWorkingDayReason?: string | null;
}

export interface CompensationOverviewDto {
  isRestricted: boolean;
  monthlyHeadcount?: number | null;
  dailyHeadcount?: number | null;
  hourlyHeadcount?: number | null;
  unassignedHeadcount?: number | null;
  totalMonthlyComparableBaseRate?: number | null;
  currency: string;
}

export interface HrmsOverviewDto {
  workforce: WorkforcePulseDto;
  attention: AttentionPulseDto;
  attendance: AttendanceSnapshotDto;
  compensation: CompensationOverviewDto;
}

export interface WorkforceCensusItemDto {
  staffMemberId: string;
  employeeCode: string;
  fullName: string;
  jobTitle?: string | null;
  jobGradeName?: string | null;
  branchId?: string | null;
  homeBranchName?: string | null;
  primaryDepartmentId?: string | null;
  primaryDepartmentName?: string | null;
  primaryDepartmentNameEn?: string | null;
  primaryDepartmentNameAr?: string | null;
  hireDate: string;
  status: string;
}

export interface ExpiringContractItemDto {
  contractId: string;
  contractNumber: string;
  staffMemberId: string;
  staffName: string;
  branchId?: string | null;
  contractType: string;
  startDate: string;
  endDate?: string | null;
  daysRemaining: number;
  status: string;
}

export interface PagedResultDto<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}
