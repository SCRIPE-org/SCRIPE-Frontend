import {
  HrmsOverviewDto,
  WorkforcePulseDto,
  AttentionPulseDto,
  AttendanceSnapshotDto,
  CompensationOverviewDto,
  DistributionItemDto,
  ExpiringContractSummaryDto,
  PendingLeaveSummaryDto,
  WorkforceCensusItemDto,
  ExpiringContractItemDto,
  PagedResultDto,
} from "../../data/models/HrmsOverviewModels";

export type { PagedResultDto, PagedResultDto as HrmsPagedResult };

export class WorkforcePulse {
  constructor(public readonly data: WorkforcePulseDto) {}

  get totalHeadcount(): number {
    return this.data.totalHeadcount;
  }
  get activeCount(): number {
    return this.data.activeCount;
  }
  get probationCount(): number {
    return this.data.probationCount;
  }
  get pendingStartCount(): number {
    return this.data.pendingStartCount;
  }
  get endedCount(): number {
    return this.data.endedCount;
  }
  get branchDistribution(): DistributionItemDto[] {
    return this.data.branchDistribution || [];
  }
  get departmentDistribution(): DistributionItemDto[] {
    return this.data.departmentDistribution || [];
  }
}

export class AttentionPulse {
  constructor(public readonly data: AttentionPulseDto) {}

  get contractsExpiring30DaysCount(): number {
    return this.data.contractsExpiring30DaysCount;
  }
  get contractsExpiring60DaysCount(): number {
    return this.data.contractsExpiring60DaysCount;
  }
  get expiringContracts(): ExpiringContractSummaryDto[] {
    return this.data.expiringContracts || [];
  }
  get pendingLeaveRequestsCount(): number {
    return this.data.pendingLeaveRequestsCount;
  }
  get pendingLeaveRequests(): PendingLeaveSummaryDto[] {
    return this.data.pendingLeaveRequests || [];
  }
  get unassignedCompensationCount(): number {
    return this.data.unassignedCompensationCount;
  }
  get totalAttentionItems(): number {
    return (
      this.contractsExpiring60DaysCount +
      this.pendingLeaveRequestsCount +
      this.unassignedCompensationCount
    );
  }
}

export class AttendanceSnapshot {
  constructor(public readonly data: AttendanceSnapshotDto) {}

  get asOfDate(): string {
    return this.data.asOfDate;
  }
  get scheduledCount(): number {
    return this.data.scheduledCount;
  }
  get presentCount(): number {
    return this.data.presentCount;
  }
  get lateCount(): number {
    return this.data.lateCount;
  }
  get incompletePunchesCount(): number {
    return this.data.incompletePunchesCount;
  }
  get confirmedAbsentCount(): number {
    return this.data.confirmedAbsentCount;
  }
  get approvedLeaveCount(): number {
    return this.data.approvedLeaveCount;
  }
  get hasRecordedData(): boolean {
    return (
      this.data.hasRecordedData ??
      (this.presentCount > 0 ||
        this.lateCount > 0 ||
        this.incompletePunchesCount > 0 ||
        this.confirmedAbsentCount > 0)
    );
  }
  get isNonWorkingDay(): boolean {
    return this.data.isNonWorkingDay ?? false;
  }
  get nonWorkingDayReason(): string | null {
    return this.data.nonWorkingDayReason ?? null;
  }
}

export class CompensationOverview {
  constructor(public readonly data: CompensationOverviewDto) {}

  get isRestricted(): boolean {
    return this.data.isRestricted;
  }
  get monthlyHeadcount(): number | null | undefined {
    return this.data.monthlyHeadcount;
  }
  get dailyHeadcount(): number | null | undefined {
    return this.data.dailyHeadcount;
  }
  get hourlyHeadcount(): number | null | undefined {
    return this.data.hourlyHeadcount;
  }
  get unassignedHeadcount(): number | null | undefined {
    return this.data.unassignedHeadcount;
  }
  get totalMonthlyComparableBaseRate(): number | null | undefined {
    return this.data.totalMonthlyComparableBaseRate;
  }
  get currency(): string {
    return this.data.currency || "EGP";
  }
}

export class HrmsOverview {
  public readonly workforce: WorkforcePulse;
  public readonly attention: AttentionPulse;
  public readonly attendance: AttendanceSnapshot;
  public readonly compensation: CompensationOverview;

  constructor(public readonly data: HrmsOverviewDto) {
    this.workforce = new WorkforcePulse(data.workforce);
    this.attention = new AttentionPulse(data.attention);
    this.attendance = new AttendanceSnapshot(data.attendance);
    this.compensation = new CompensationOverview(data.compensation);
  }
}

export class WorkforceCensusItem {
  constructor(public readonly data: WorkforceCensusItemDto) {}

  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get employeeCode(): string {
    return this.data.employeeCode;
  }
  get fullName(): string {
    return this.data.fullName;
  }
  get jobTitle(): string | null | undefined {
    return this.data.jobTitle;
  }
  get jobGradeName(): string | null | undefined {
    return this.data.jobGradeName;
  }
  get branchId(): string | null | undefined {
    return this.data.branchId;
  }
  get homeBranchName(): string | null | undefined {
    return this.data.homeBranchName;
  }
  get primaryDepartmentId(): string | null | undefined {
    return this.data.primaryDepartmentId;
  }
  get primaryDepartmentName(): string | null | undefined {
    return this.data.primaryDepartmentName;
  }
  get primaryDepartmentNameEn(): string | null | undefined {
    return this.data.primaryDepartmentNameEn;
  }
  get primaryDepartmentNameAr(): string | null | undefined {
    return this.data.primaryDepartmentNameAr;
  }
  get hireDate(): string {
    return this.data.hireDate;
  }
  get status(): string {
    return this.data.status;
  }
}

export class ExpiringContractItem {
  constructor(public readonly data: ExpiringContractItemDto) {}

  get contractId(): string {
    return this.data.contractId;
  }
  get contractNumber(): string {
    return this.data.contractNumber;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get staffName(): string {
    return this.data.staffName;
  }
  get branchId(): string | null | undefined {
    return this.data.branchId;
  }
  get contractType(): string {
    return this.data.contractType;
  }
  get startDate(): string {
    return this.data.startDate;
  }
  get endDate(): string | null | undefined {
    return this.data.endDate;
  }
  get daysRemaining(): number {
    return this.data.daysRemaining;
  }
  get status(): string {
    return this.data.status;
  }
}
