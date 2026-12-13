export type JournalEntryStatus = 1 | 2 | 3 | 4;

export const JOURNAL_ENTRY_STATUS = {
  Draft: 1,
  Posted: 2,
  Reversed: 3,
  Approved: 4,
} as const;

export interface OrganizationDimensionOption {
  id: string;
  code?: string | null;
  name?: string | null;
  nameEn?: string | null;
  nameAr?: string | null;
  branchId?: string | null;
}

export interface JournalEntryLine {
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

export interface JournalEntrySummary {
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
  status: JournalEntryStatus;
  totalDebit: number;
  totalCredit: number;
  approvedAt?: string | null;
  postedAt?: string | null;
  reversalOfEntryId?: string | null;
  reversedByEntryId?: string | null;
  reversalReason?: string | null;
  rowVersion: number;
}

export interface JournalEntryDetail extends JournalEntrySummary {
  approvedBy?: string | null;
  postedBy?: string | null;
  lines: JournalEntryLine[];
}

export interface JournalEntryLineInput {
  accountingAccountId: string;
  description?: string | null;
  debitAmount: number;
  creditAmount: number;
  branchId?: string | null;
  departmentId?: string | null;
}

export interface JournalEntryInput {
  legalEntityId: string;
  accountingPeriodId: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  currencyCode: string;
  reference?: string | null;
  sourceModule?: string | null;
  sourceReference?: string | null;
  lines: JournalEntryLineInput[];
  rowVersion?: number;
}

export interface JournalEntryLifecyclePayload {
  rowVersion?: number;
  idempotencyKey?: string;
}

export interface ReverseJournalEntryInput {
  reason: string;
  reversalPeriodId?: string | null;
  reversalDate?: string | null;
  rowVersion?: number;
}

export interface JournalEntryFilters {
  accountingPeriodId?: string;
  status?: JournalEntryStatus;
}

export interface JournalEntryPage {
  items: JournalEntrySummary[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
