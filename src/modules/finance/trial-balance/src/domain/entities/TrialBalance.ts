export interface TrialBalanceRow {
  accountingAccountId: string;
  parentAccountId?: string | null;
  level: number;
  code: string;
  nameEn: string;
  nameAr: string;
  accountType: number;
  normalBalance: number;
  isPostable: boolean;
  isActive: boolean;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

export interface TrialBalanceReport {
  legalEntityId: string;
  fiscalYear?: number | null;
  accountingPeriodId?: string | null;
  effectiveFromDate?: string | null;
  effectiveToDate?: string | null;
  currencyCode: string;
  includeZeroBalances: boolean;
  includeHierarchy: boolean;
  totalOpeningDebit: number;
  totalOpeningCredit: number;
  totalPeriodDebit: number;
  totalPeriodCredit: number;
  totalClosingDebit: number;
  totalClosingCredit: number;
  isBalanced: boolean;
  rows: TrialBalanceRow[];
}

export interface TrialBalanceQueryParams {
  legalEntityId: string;
  fiscalYear?: number;
  accountingPeriodId?: string;
  fromDate?: string;
  toDate?: string;
  branchId?: string;
  departmentId?: string;
  includeZeroBalances?: boolean;
  includeHierarchy?: boolean;
}
