import { ContractType, ContractStatus } from "../../domain/entities/EmploymentContract";

export interface EmploymentContractResponseDto {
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

export interface CreateEmploymentContractRequestDto {
  staffMemberId: string;
  contractNumber?: string | null;
  contractType: ContractType;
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
}

export interface RenewEmploymentContractRequestDto {
  previousContractId: string;
  contractNumber?: string | null;
  contractType: ContractType;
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
  amendmentReason: string;
}

export interface UpdateEmploymentContractDraftRequestDto {
  contractNumber?: string | null;
  contractType?: ContractType | null;
  startDate?: string | null;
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
}

export interface TerminateEmploymentContractRequestDto {
  terminationDate: string;
  reason: string;
}
