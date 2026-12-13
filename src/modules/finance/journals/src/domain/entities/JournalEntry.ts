export type JournalEntryStatus = 1 | 2 | 3;

export const JOURNAL_ENTRY_STATUS = {
  Draft: 1,
  Posted: 2,
  Reversed: 3,
} as const;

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
  status: JournalEntryStatus;
  totalDebit: number;
  totalCredit: number;
  postedAt?: string | null;
  reversalOfEntryId?: string | null;
  reversedByEntryId?: string | null;
  rowVersion: number;
}

export interface JournalEntryDetail extends JournalEntrySummary {
  postedBy?: string | null;
  lines: JournalEntryLine[];
}

export interface JournalEntryLineInput {
  accountingAccountId: string;
  description?: string | null;
  debitAmount: number;
  creditAmount: number;
}

export interface JournalEntryInput {
  legalEntityId: string;
  accountingPeriodId: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  currencyCode: string;
  reference?: string | null;
  lines: JournalEntryLineInput[];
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
