import {
  CompensationComponentCategory,
  CompensationComponentFrequency,
  CompensationComponentStatus,
  CompensationComponentDto,
  CompensationComponentsSummaryDto,
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
} from "../../data/models/CompensationComponentModels";

export type {
  CompensationComponentCategory,
  CompensationComponentFrequency,
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
};

export class CompensationComponent {
  constructor(public readonly data: CompensationComponentDto) {}

  get id(): string {
    return this.data.id;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get category(): CompensationComponentCategory {
    return this.data.category;
  }
  get frequency(): CompensationComponentFrequency {
    return this.data.frequency;
  }
  get title(): string {
    return this.data.title;
  }
  get code(): string | null | undefined {
    return this.data.code;
  }
  get amount(): number | null | undefined {
    return this.data.amount;
  }
  get currency(): string {
    return this.data.currency;
  }
  get effectiveFrom(): string {
    return this.data.effectiveFrom;
  }
  get effectiveTo(): string | null | undefined {
    return this.data.effectiveTo;
  }
  get isTaxable(): boolean {
    return this.data.isTaxable ?? false;
  }
  get isSubjectToSocialInsurance(): boolean {
    return this.data.isSubjectToSocialInsurance ?? false;
  }
  get status(): CompensationComponentStatus {
    return this.data.status;
  }
  get cancellationReason(): string | null | undefined {
    return this.data.cancellationReason;
  }
  get cancelledAt(): string | null | undefined {
    return this.data.cancelledAt;
  }
  get cancelledByUserId(): string | null | undefined {
    return this.data.cancelledByUserId;
  }
  get notes(): string | null | undefined {
    return this.data.notes;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }

  get isActive(): boolean {
    return this.data.status === "Active";
  }
  get isCancelled(): boolean {
    return this.data.status === "Cancelled";
  }
  get isRecurring(): boolean {
    return this.data.frequency === "MonthlyRecurring";
  }
  get isDeduction(): boolean {
    return this.data.category === "Deduction";
  }
  get isOngoing(): boolean {
    return !this.data.effectiveTo;
  }

  copyWith(updates: Partial<CompensationComponentDto>): CompensationComponent {
    return new CompensationComponent({ ...this.data, ...updates });
  }
}

export class CompensationComponentsSummary {
  constructor(public readonly data: CompensationComponentsSummaryDto) {}

  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get totalAllowances(): number | null | undefined {
    return this.data.totalAllowances;
  }
  get totalMonthlyRecurringAllowances(): number | null | undefined {
    return this.data.totalAllowances;
  }
  get totalBonuses(): number | null | undefined {
    return this.data.totalBonuses;
  }
  get totalBonusesActive(): number | null | undefined {
    return this.data.totalBonuses;
  }
  get totalCommissions(): number | null | undefined {
    return this.data.totalCommissions;
  }
  get totalCommissionsActive(): number | null | undefined {
    return this.data.totalCommissions;
  }
  get totalDeductions(): number | null | undefined {
    return this.data.totalDeductions;
  }
  get totalMonthlyRecurringDeductions(): number | null | undefined {
    return this.data.totalDeductions;
  }
  get netMonthlyRecurring(): number | null {
    if (this.totalAllowances == null && this.totalDeductions == null) return null;
    return (this.totalAllowances ?? 0) - (this.totalDeductions ?? 0);
  }
  get currency(): string {
    return this.data.currency;
  }
  get items(): CompensationComponent[] {
    return (this.data.items || []).map((i) => new CompensationComponent(i));
  }
  get components(): CompensationComponent[] {
    return this.items;
  }
  get allowances(): CompensationComponent[] {
    return this.items.filter((i) => i.category === "Allowance");
  }
  get deductions(): CompensationComponent[] {
    return this.items.filter((i) => i.category === "Deduction");
  }
}
