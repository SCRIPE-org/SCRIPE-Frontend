export interface LeaveBalanceData {
  id: string;
  staffMemberId: string;
  employeeCode: string;
  staffFullName: string;
  departmentName?: string | null;
  branchName?: string | null;
  leaveYear: number;
  entitledDays: number;
  openingBalanceDays: number;
  carriedOverDays: number;
  adjustedDays: number;
  usedDays: number;
  remainingDays: number;
  priorServiceYears?: number;
  hasVerifiedDisability?: boolean;
  isHazardousLocation?: boolean;
  companyPolicyDaysOverride?: number | null;
  entitlementRuleApplied?: string | null;
  requiresReview: boolean;
  reviewReason?: string | null;
  notes?: string | null;
  updatedAt?: string;
}

export class LeaveBalance {
  constructor(private readonly data: LeaveBalanceData) {}

  get id(): string {
    return this.data.id;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get employeeCode(): string {
    return this.data.employeeCode;
  }
  get staffFullName(): string {
    return this.data.staffFullName;
  }
  get departmentName(): string | null | undefined {
    return this.data.departmentName;
  }
  get branchName(): string | null | undefined {
    return this.data.branchName;
  }
  get leaveYear(): number {
    return this.data.leaveYear;
  }
  get year(): number {
    return this.data.leaveYear;
  }
  get entitledDays(): number {
    return this.data.entitledDays;
  }
  get openingBalanceDays(): number {
    return this.data.openingBalanceDays;
  }
  get carriedOverDays(): number {
    return this.data.carriedOverDays;
  }
  get adjustedDays(): number {
    return this.data.adjustedDays;
  }
  get usedDays(): number {
    return this.data.usedDays;
  }
  get remainingDays(): number {
    return this.data.remainingDays;
  }
  get priorServiceYears(): number {
    return this.data.priorServiceYears ?? 0;
  }
  get hasVerifiedDisability(): boolean {
    return this.data.hasVerifiedDisability ?? false;
  }
  get isHazardousLocation(): boolean {
    return this.data.isHazardousLocation ?? false;
  }
  get companyPolicyDaysOverride(): number | null | undefined {
    return this.data.companyPolicyDaysOverride;
  }
  get entitlementRuleApplied(): string | null | undefined {
    return this.data.entitlementRuleApplied;
  }
  get requiresReview(): boolean {
    return this.data.requiresReview;
  }
  get reviewReason(): string | null | undefined {
    return this.data.reviewReason;
  }
  get notes(): string | null | undefined {
    return this.data.notes;
  }
  get updatedAt(): string | undefined {
    return this.data.updatedAt;
  }

  copyWith(updates: Partial<LeaveBalanceData>): LeaveBalance {
    return new LeaveBalance({ ...this.data, ...updates });
  }
}
