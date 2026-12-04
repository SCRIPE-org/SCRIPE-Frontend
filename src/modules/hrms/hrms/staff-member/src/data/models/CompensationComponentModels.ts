export type CompensationComponentCategory = "Allowance" | "Bonus" | "Commission" | "Deduction";
export type CompensationComponentFrequency = "MonthlyRecurring" | "OneTime";
export type CompensationComponentStatus = "Active" | "Inactive" | "Cancelled";

export interface CompensationComponentDto {
  id: string;
  staffMemberId: string;
  category: CompensationComponentCategory;
  frequency: CompensationComponentFrequency;
  title: string;
  code?: string | null;
  amount?: number | null;
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isTaxable?: boolean;
  isSubjectToSocialInsurance?: boolean;
  status: CompensationComponentStatus;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  cancelledByUserId?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface CreateCompensationComponentRequestDto {
  staffMemberId: string;
  category: CompensationComponentCategory;
  frequency: CompensationComponentFrequency;
  title: string;
  code?: string | null;
  amount: number;
  currency?: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isTaxable?: boolean;
  isSubjectToSocialInsurance?: boolean;
}

export interface UpdateCompensationComponentRequestDto {
  title: string;
  code?: string | null;
  amount: number;
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isTaxable?: boolean;
  isSubjectToSocialInsurance?: boolean;
  status: CompensationComponentStatus;
  category?: CompensationComponentCategory;
  frequency?: CompensationComponentFrequency;
}

export interface ReviseCompensationComponentRequestDto {
  amount: number;
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  title?: string | null;
  code?: string | null;
  category?: CompensationComponentCategory;
  frequency?: CompensationComponentFrequency;
  isTaxable?: boolean;
  isSubjectToSocialInsurance?: boolean;
  revisionReason?: string | null;
}

export interface CancelCompensationComponentRequestDto {
  cancellationReason: string;
}

export interface CompensationComponentsSummaryDto {
  staffMemberId: string;
  totalAllowances?: number | null;
  totalBonuses?: number | null;
  totalCommissions?: number | null;
  totalDeductions?: number | null;
  currency: string;
  items: CompensationComponentDto[];
}
