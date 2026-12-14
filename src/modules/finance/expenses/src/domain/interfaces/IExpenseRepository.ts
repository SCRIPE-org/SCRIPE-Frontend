import type {
  ExpenseAttachment,
  ExpenseCategory,
  ExpenseCategoryInput,
  ExpenseDetail,
  ExpenseFilters,
  ExpenseInput,
  ExpenseReports,
  ExpenseSummary,
} from "../entities/Expense";

export interface ExpensePagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ExpenseOrgOption {
  id: string;
  code?: string;
  name?: string;
  nameEn?: string;
  nameAr?: string;
  branchId?: string | null;
}

export interface IExpenseRepository {
  listLegalEntities(page: number, search?: string): Promise<{ items: { id: string; name: string }[]; totalCount: number }>;
  listBranches(page?: number, search?: string): Promise<ExpenseOrgOption[]>;
  listDepartments(page?: number, branchId?: string, search?: string): Promise<ExpenseOrgOption[]>;
  listCategories(legalEntityId: string, page: number, pageSize: number, search?: string, isActive?: boolean): Promise<ExpensePagedResult<ExpenseCategory>>;
  createCategory(input: ExpenseCategoryInput): Promise<string>;
  updateCategory(id: string, input: ExpenseCategoryInput): Promise<void>;
  toggleCategoryStatus(id: string, isActive: boolean, rowVersion?: number): Promise<void>;
  listExpenses(legalEntityId: string, page: number, pageSize: number, search?: string, filters?: ExpenseFilters): Promise<ExpensePagedResult<ExpenseSummary>>;
  getExpense(id: string): Promise<ExpenseDetail>;
  createExpense(input: ExpenseInput): Promise<string>;
  updateExpense(id: string, input: ExpenseInput): Promise<void>;
  submitExpense(id: string, notes?: string, rowVersion?: number): Promise<void>;
  approveExpense(id: string, notes?: string, rowVersion?: number): Promise<void>;
  rejectExpense(id: string, reason: string, rowVersion?: number): Promise<void>;
  postExpense(id: string, payload?: { accountingPeriodId?: string | null; settlementAccountId?: string | null; rowVersion?: number }): Promise<{ journalEntryId: string }>;
  cancelExpense(id: string, payload: { reason: string; reversalPeriodId?: string | null; reversalDate?: string | null; rowVersion?: number }): Promise<void>;
  uploadAttachment(expenseId: string, file: File, title?: string, notes?: string): Promise<ExpenseAttachment>;
  downloadAttachmentBlob(expenseId: string, attachmentId: string): Promise<Blob>;
  deleteAttachment(expenseId: string, attachmentId: string): Promise<void>;
  getReports(params: {
    legalEntityId?: string;
    categoryId?: string;
    branchId?: string;
    departmentId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<ExpenseReports>;
}
