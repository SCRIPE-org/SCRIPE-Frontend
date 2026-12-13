import type { AccountingPeriodStatus } from "../../domain/entities/AccountingPeriod";

export interface AccountingPeriodDto {
  id: string;
  legalEntityId: string;
  code: string;
  nameEn: string;
  nameAr: string;
  fiscalYear: number;
  periodNumber: number;
  startDate: string;
  endDate: string;
  status: AccountingPeriodStatus;
  closedAt?: string | null;
  lockedAt?: string | null;
  rowVersion: number;
}

export interface AccountingPeriodPageDto {
  items: AccountingPeriodDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
