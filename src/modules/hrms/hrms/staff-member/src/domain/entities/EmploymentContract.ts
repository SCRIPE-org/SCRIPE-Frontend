export type ContractType =
  | "FixedTerm"
  | "IndefiniteTerm"
  | "Temporary"
  | "Probationary"
  | "Consultancy"
  | "Internship";

export type ContractStatus = "Draft" | "Active" | "Renewed" | "Terminated" | "Expired";

export interface EmploymentContractData {
  id: string;
  staffMemberId: string;
  contractNumber: string;
  contractType: ContractType;
  status: ContractStatus;
  startDate: string;
  endDate?: string | null;
  signedDate?: string | null;
  jobTitle?: string | null;
  jobGradeId?: string | null;
  legalEmployerName?: string | null;
  workingHoursPerWeek?: number | null;
  noticePeriodDays?: number | null;
  baseSalary?: number | null;
  currency?: string | null;
  documentMediaId?: string | null;
  documentFileName?: string | null;
  notes?: string | null;
  previousContractId?: string | null;
  amendmentReason?: string | null;
  isActive: boolean;
  expiringSoon: boolean;
  isExpired: boolean;
  createdAt: string;
}

export class EmploymentContract {
  constructor(private readonly data: EmploymentContractData) {}

  get id(): string {
    return this.data.id;
  }

  get staffMemberId(): string {
    return this.data.staffMemberId;
  }

  get contractNumber(): string {
    return this.data.contractNumber;
  }

  get contractType(): ContractType {
    return this.data.contractType;
  }

  get status(): ContractStatus {
    return this.data.status;
  }

  get startDate(): string {
    return this.data.startDate;
  }

  get endDate(): string | null | undefined {
    return this.data.endDate;
  }

  get signedDate(): string | null | undefined {
    return this.data.signedDate;
  }

  get jobTitle(): string | null | undefined {
    return this.data.jobTitle;
  }

  get jobGradeId(): string | null | undefined {
    return this.data.jobGradeId;
  }

  get legalEmployerName(): string | null | undefined {
    return this.data.legalEmployerName;
  }

  get workingHoursPerWeek(): number | null | undefined {
    return this.data.workingHoursPerWeek;
  }

  get noticePeriodDays(): number | null | undefined {
    return this.data.noticePeriodDays;
  }

  get baseSalary(): number | null | undefined {
    return this.data.baseSalary;
  }

  get currency(): string {
    return this.data.currency || "EGP";
  }

  get documentMediaId(): string | null | undefined {
    return this.data.documentMediaId;
  }

  get documentFileName(): string | null | undefined {
    return this.data.documentFileName;
  }

  get notes(): string | null | undefined {
    return this.data.notes;
  }

  get previousContractId(): string | null | undefined {
    return this.data.previousContractId;
  }

  get amendmentReason(): string | null | undefined {
    return this.data.amendmentReason;
  }

  get isActive(): boolean {
    return this.data.isActive;
  }

  get expiringSoon(): boolean {
    return this.data.expiringSoon;
  }

  get isExpired(): boolean {
    return this.data.isExpired;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  copyWith(updates: Partial<EmploymentContractData>): EmploymentContract {
    return new EmploymentContract({
      ...this.data,
      ...updates,
    });
  }
}
