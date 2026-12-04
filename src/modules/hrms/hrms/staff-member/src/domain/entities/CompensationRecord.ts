import {
  WageBasis,
  CompensationRecordDto,
  StaffCompensationSummaryDto,
  RegisterCompensationRequestDto,
} from "../../data/models/CompensationModels";

export type { WageBasis, RegisterCompensationRequestDto };

export class CompensationRecord {
  constructor(public readonly data: CompensationRecordDto) {}

  get id(): string {
    return this.data.id;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get wageBasis(): WageBasis {
    return this.data.wageBasis;
  }
  get baseRate(): number | null | undefined {
    return this.data.baseRate;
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
  get sourceContractId(): string | null | undefined {
    return this.data.sourceContractId;
  }
  get sourceContractNumber(): string | null | undefined {
    return this.data.sourceContractNumber;
  }
  get changeReason(): string | null | undefined {
    return this.data.changeReason;
  }
  get notes(): string | null | undefined {
    return this.data.notes;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }

  get isOngoing(): boolean {
    return !this.data.effectiveTo;
  }

  copyWith(updates: Partial<CompensationRecordDto>): CompensationRecord {
    return new CompensationRecord({ ...this.data, ...updates });
  }
}

export class StaffCompensationSummary {
  constructor(public readonly data: StaffCompensationSummaryDto) {}

  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get staffName(): string {
    return this.data.staffName;
  }
  get activeRate(): CompensationRecord | null {
    return this.data.activeRate ? new CompensationRecord(this.data.activeRate) : null;
  }
  get source(): "CompensationRecord" | "EmploymentContractBaseline" | "None" {
    return this.data.source;
  }
  get history(): CompensationRecord[] {
    return (this.data.history || []).map((h) => new CompensationRecord(h));
  }
}

