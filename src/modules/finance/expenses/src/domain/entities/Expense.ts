export const EXPENSE_STATUS = {
  Draft: 1,
  Submitted: 2,
  Approved: 3,
  Rejected: 4,
  Posted: 5,
  Cancelled: 6,
} as const;

export type ExpenseStatus = (typeof EXPENSE_STATUS)[keyof typeof EXPENSE_STATUS];

export const EXPENSE_PAYMENT_MODE = {
  PaidImmediately: 1,
  DeferredPayable: 2,
} as const;

export type ExpensePaymentMode = (typeof EXPENSE_PAYMENT_MODE)[keyof typeof EXPENSE_PAYMENT_MODE];

export const EXPENSE_PAYMENT_STATUS = {
  Pending: 0,
  Outstanding: 1,
  Paid: 2,
} as const;

export type ExpensePaymentStatus =
  (typeof EXPENSE_PAYMENT_STATUS)[keyof typeof EXPENSE_PAYMENT_STATUS];

export interface ExpenseCategory {
  id: string;
  legalEntityId: string;
  code: string;
  nameEn: string;
  nameAr: string;
  description?: string | null;
  parentCategoryId?: string | null;
  parentCategoryNameEn?: string | null;
  parentCategoryNameAr?: string | null;
  defaultExpenseAccountId: string;
  defaultAccountCode: string;
  defaultAccountNameEn: string;
  defaultAccountNameAr: string;
  isActive: boolean;
  rowVersion: number;
}

export interface ExpenseCategoryInput {
  legalEntityId: string;
  code: string;
  nameEn: string;
  nameAr: string;
  description?: string | null;
  parentCategoryId?: string | null;
  defaultExpenseAccountId: string;
  isActive: boolean;
  rowVersion?: number;
}

export interface ExpenseLine {
  id: string;
  lineNumber: number;
  categoryId?: string | null;
  categoryNameEn?: string | null;
  categoryNameAr?: string | null;
  expenseAccountId: string;
  accountCode: string;
  accountNameEn: string;
  accountNameAr: string;
  description?: string | null;
  amount: number;
  branchId?: string | null;
  departmentId?: string | null;
}

export interface ExpenseLineInput {
  categoryId?: string | null;
  expenseAccountId?: string | null;
  description?: string | null;
  amount: number;
  branchId?: string | null;
  departmentId?: string | null;
}

export interface ExpenseAttachment {
  id: string;
  title: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  notes?: string | null;
  createdAt: string;
}

export interface ExpenseHistoryItem {
  id: string;
  action: string;
  fromStatus?: ExpenseStatus | null;
  toStatus?: ExpenseStatus | null;
  actorUserId?: string | null;
  actorDisplayName?: string | null;
  notes?: string | null;
  metadataJson?: string | null;
  occurredAtUtc: string;
}

export interface ExpenseSummary {
  id: string;
  legalEntityId: string;
  expenseNumber: string;
  expenseDate: string;
  description: string;
  categoryId: string;
  categoryCode: string;
  categoryNameEn: string;
  categoryNameAr: string;
  payeeName?: string | null;
  referenceNumber?: string | null;
  currencyCode: string;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: ExpenseStatus;
  paymentMode: ExpensePaymentMode;
  paymentStatus: ExpensePaymentStatus;
  branchId?: string | null;
  departmentId?: string | null;
  journalEntryId?: string | null;
  journalEntryNumber?: string | null;
  attachmentsCount: number;
  createdAt: string;
  rowVersion: number;
}

export interface ExpenseDetail extends ExpenseSummary {
  settlementAccountId?: string | null;
  settlementAccountCode?: string | null;
  settlementAccountNameEn?: string | null;
  settlementAccountNameAr?: string | null;
  taxAccountId?: string | null;
  taxAccountCode?: string | null;
  taxAccountNameEn?: string | null;
  taxAccountNameAr?: string | null;
  accountingPeriodId?: string | null;
  reversalJournalEntryId?: string | null;
  submittedAt?: string | null;
  submittedBy?: string | null;
  approvedAt?: string | null;
  approvedBy?: string | null;
  rejectedAt?: string | null;
  rejectedBy?: string | null;
  rejectionReason?: string | null;
  postedAt?: string | null;
  postedBy?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  cancellationReason?: string | null;
  createdBy?: string | null;
  modifiedAt?: string | null;
  modifiedBy?: string | null;
  lines: ExpenseLine[];
  attachments: ExpenseAttachment[];
  history: ExpenseHistoryItem[];
}

export interface ExpenseInput {
  legalEntityId: string;
  expenseDate: string;
  description: string;
  categoryId: string;
  payeeName?: string | null;
  referenceNumber?: string | null;
  currencyCode: string;
  taxAmount: number;
  paymentMode: ExpensePaymentMode;
  settlementAccountId?: string | null;
  taxAccountId?: string | null;
  branchId?: string | null;
  departmentId?: string | null;
  lines: ExpenseLineInput[];
  rowVersion?: number;
}

export interface ExpenseFilters {
  status?: ExpenseStatus;
  paymentStatus?: ExpensePaymentStatus;
  categoryId?: string;
  branchId?: string;
  departmentId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

export interface ExpenseReportBucket {
  key: string;
  labelEn: string;
  labelAr: string;
  count: number;
  totalAmount: number;
  postedAmount: number;
  paidAmount: number;
  outstandingAmount: number;
}

export interface ExpenseMonthlyTrend {
  monthKey: string;
  count: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
}

export interface ExpenseReports {
  currencyCode: string;
  totalCount: number;
  approvedCount: number;
  pendingApprovalCount: number;
  postedCount: number;
  paidCount: number;
  outstandingCount: number;
  totalAmount: number;
  approvedAmount: number;
  pendingApprovalAmount: number;
  postedAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  byCategory: ExpenseReportBucket[];
  byBranch: ExpenseReportBucket[];
  byDepartment: ExpenseReportBucket[];
  byLegalEntity: ExpenseReportBucket[];
  monthly: ExpenseMonthlyTrend[];
}
