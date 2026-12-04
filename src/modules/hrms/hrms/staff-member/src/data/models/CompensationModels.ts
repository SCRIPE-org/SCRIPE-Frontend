export type WageBasis = "Monthly" | "Daily" | "Hourly";

export interface CompensationRecordDto {
  id: string;
  staffMemberId: string;
  wageBasis: WageBasis;
  baseRate?: number | null;
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  sourceContractId?: string | null;
  sourceContractNumber?: string | null;
  changeReason?: string | null;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface StaffCompensationSummaryDto {
  staffMemberId: string;
  staffName: string;
  activeRate?: CompensationRecordDto | null;
  source: "CompensationRecord" | "EmploymentContractBaseline" | "None";
  history: CompensationRecordDto[];
}

export interface RegisterCompensationRequestDto {
  staffMemberId: string;
  wageBasis: WageBasis;
  baseRate: number;
  currency?: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  sourceContractId?: string | null;
  changeReason?: string | null;
  notes?: string | null;
}

export interface UpdateCompensationRequestDto {
  wageBasis: WageBasis;
  baseRate: number;
  currency?: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  changeReason?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

