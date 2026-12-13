export interface LedgerJournalEntryLine {
  id: string;
  lineNumber: number;
  accountingAccountId: string;
  accountCode: string;
  accountNameEn: string;
  accountNameAr: string;
  description?: string | null;
  debitAmount: number;
  creditAmount: number;
  branchId?: string | null;
  departmentId?: string | null;
}

export interface LedgerJournalEntryDetail {
  id: string;
  legalEntityId: string;
  accountingPeriodId: string;
  periodCode: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  currencyCode: string;
  reference?: string | null;
  sourceModule?: string | null;
  sourceReference?: string | null;
  status: number;
  totalDebit: number;
  totalCredit: number;
  approvedAt?: string | null;
  postedAt?: string | null;
  reversalOfEntryId?: string | null;
  reversedByEntryId?: string | null;
  reversalReason?: string | null;
  lines: LedgerJournalEntryLine[];
}

export interface GeneralLedgerMovement {
  journalEntryId: string;
  journalLineId: string;
  accountingPeriodId: string;
  periodCode: string;
  entryNumber: string;
  entryDate: string;
  postedAt?: string | null;
  description: string;
  lineDescription?: string | null;
  currencyCode: string;
  reference?: string | null;
  sourceModule?: string | null;
  sourceReference?: string | null;
  entryStatus: number;
  lineNumber: number;
  branchId?: string | null;
  departmentId?: string | null;
  debitAmount: number;
  creditAmount: number;
  runningBalance: number;
}

export interface GeneralLedgerReport {
  legalEntityId: string;
  accountingAccountId: string;
  accountCode: string;
  accountNameEn: string;
  accountNameAr: string;
  accountType: number;
  normalBalance: number;
  effectiveFromDate?: string | null;
  effectiveToDate?: string | null;
  currencyCode: string;
  openingDebitTotal: number;
  openingCreditTotal: number;
  openingBalance: number;
  periodDebitTotal: number;
  periodCreditTotal: number;
  closingBalance: number;
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  items: GeneralLedgerMovement[];
}

export interface GeneralLedgerQueryParams {
  legalEntityId: string;
  accountingAccountId: string;
  accountingPeriodId?: string;
  fromDate?: string;
  toDate?: string;
  branchId?: string;
  departmentId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}
