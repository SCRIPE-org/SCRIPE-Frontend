import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@/core/config/api-endpoints/_shared";
import type {
  ExpenseAttachment,
  ExpenseCategoryInput,
  ExpenseFilters,
  ExpenseInput,
} from "../../domain/entities/Expense";
import type { ExpenseOrgOption } from "../../domain/interfaces/IExpenseRepository";
import type {
  ExpenseCategoryPageDto,
  ExpenseDetailDto,
  ExpensePageDto,
  ExpenseReportsDto,
} from "../models/ExpenseDto";

const expensesEndpoint = `${V1}/finance/expenses`;
const categoriesEndpoint = `${V1}/finance/expense-categories`;
const reportsEndpoint = `${V1}/finance/expense-reports`;

/** HTTP transport for Finance operating expenses, categories, receipt attachments, and reports. */
export class ExpenseService {
  constructor(
    private readonly api: IApiService,
    private readonly organizationApi: IApiService,
  ) {}

  listLegalEntities(page: number, search?: string): Promise<{ items: { id: string; name: string }[]; totalCount: number }> {
    return this.organizationApi.get(`${V1}/legal-entities`, { page, pageSize: 50, search });
  }

  listBranches(page = 1, search?: string): Promise<{ items: ExpenseOrgOption[]; totalCount?: number }> {
    return this.organizationApi.get(`${V1}/branches`, { page, pageSize: 100, search });
  }

  listDepartments(page = 1, branchId?: string, search?: string): Promise<{ items: ExpenseOrgOption[]; totalCount?: number }> {
    return this.organizationApi.get(`${V1}/departments`, { page, pageSize: 100, branchId, search, isActive: true });
  }

  listCategories(legalEntityId: string, page: number, pageSize: number, search?: string, isActive?: boolean): Promise<ExpenseCategoryPageDto> {
    return this.api.get(categoriesEndpoint, { legalEntityId, page, pageSize, search, isActive });
  }

  createCategory(input: ExpenseCategoryInput): Promise<string | { id: string }> {
    return this.api.post(categoriesEndpoint, input);
  }

  updateCategory(id: string, input: ExpenseCategoryInput): Promise<void> {
    return this.api.put(`${categoriesEndpoint}/${encodeURIComponent(id)}`, input);
  }

  toggleCategoryStatus(id: string, isActive: boolean, rowVersion?: number): Promise<void> {
    const query = new URLSearchParams({ isActive: String(isActive) });
    if (rowVersion && rowVersion > 0) query.set("rowVersion", String(rowVersion));
    return this.api.patch(`${categoriesEndpoint}/${encodeURIComponent(id)}/status?${query.toString()}`, {});
  }

  listExpenses(legalEntityId: string, page: number, pageSize: number, search?: string, filters?: ExpenseFilters): Promise<ExpensePageDto> {
    return this.api.get(expensesEndpoint, { legalEntityId, page, pageSize, search, ...filters });
  }

  getExpense(id: string): Promise<ExpenseDetailDto> {
    return this.api.get(`${expensesEndpoint}/${encodeURIComponent(id)}`);
  }

  createExpense(input: ExpenseInput): Promise<string | { id: string }> {
    return this.api.post(expensesEndpoint, input);
  }

  updateExpense(id: string, input: ExpenseInput): Promise<void> {
    return this.api.put(`${expensesEndpoint}/${encodeURIComponent(id)}`, input);
  }

  submitExpense(id: string, payload?: { notes?: string; rowVersion?: number }): Promise<void> {
    return this.api.post(`${expensesEndpoint}/${encodeURIComponent(id)}/submit`, payload ?? {});
  }

  approveExpense(id: string, payload?: { notes?: string; rowVersion?: number }): Promise<void> {
    return this.api.post(`${expensesEndpoint}/${encodeURIComponent(id)}/approve`, payload ?? {});
  }

  rejectExpense(id: string, payload: { reason: string; rowVersion?: number }): Promise<void> {
    return this.api.post(`${expensesEndpoint}/${encodeURIComponent(id)}/reject`, payload);
  }

  postExpense(id: string, payload?: { accountingPeriodId?: string | null; settlementAccountId?: string | null; rowVersion?: number }): Promise<{ journalEntryId: string }> {
    return this.api.post(`${expensesEndpoint}/${encodeURIComponent(id)}/post`, payload ?? {});
  }

  cancelExpense(id: string, payload: { reason: string; reversalPeriodId?: string | null; reversalDate?: string | null; rowVersion?: number }): Promise<void> {
    return this.api.post(`${expensesEndpoint}/${encodeURIComponent(id)}/cancel`, payload);
  }

  uploadAttachment(expenseId: string, file: File, title?: string, notes?: string): Promise<ExpenseAttachment> {
    const formData = new FormData();
    formData.append("file", file);
    if (title?.trim()) formData.append("title", title.trim());
    if (notes?.trim()) formData.append("notes", notes.trim());
    return this.api.post(`${expensesEndpoint}/${encodeURIComponent(expenseId)}/attachments`, formData);
  }

  downloadAttachmentBlob(expenseId: string, attachmentId: string): Promise<Blob> {
    return this.api.getBlob(`${expensesEndpoint}/${encodeURIComponent(expenseId)}/attachments/${encodeURIComponent(attachmentId)}/download`);
  }

  deleteAttachment(expenseId: string, attachmentId: string): Promise<void> {
    return this.api.delete(`${expensesEndpoint}/${encodeURIComponent(expenseId)}/attachments/${encodeURIComponent(attachmentId)}`);
  }

  getReports(params: {
    legalEntityId?: string;
    categoryId?: string;
    branchId?: string;
    departmentId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<ExpenseReportsDto> {
    return this.api.get(reportsEndpoint, params);
  }
}
