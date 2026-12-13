export type AccountingPeriodStatus = 1 | 2 | 3;

export const ACCOUNTING_PERIOD_STATUS = {
  Open: 1,
  Closed: 2,
  Locked: 3,
} as const;

export interface AccountingPeriod {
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

export interface AccountingPeriodFilters {
  fiscalYear?: number;
  status?: AccountingPeriodStatus;
}

export interface AccountingPeriodInput {
  legalEntityId: string;
  code: string;
  nameEn: string;
  nameAr: string;
  fiscalYear: number;
  periodNumber: number;
  startDate: string;
  endDate: string;
  rowVersion?: number;
}

export interface AccountingPeriodPage {
  items: AccountingPeriod[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
