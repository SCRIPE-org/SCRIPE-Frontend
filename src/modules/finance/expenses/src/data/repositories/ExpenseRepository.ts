import {
  EXPENSE_PAYMENT_MODE,
  EXPENSE_PAYMENT_STATUS,
  EXPENSE_STATUS,
  type ExpenseAttachment,
  type ExpenseCategory,
  type ExpenseCategoryInput,
  type ExpenseDetail,
  type ExpenseFilters,
  type ExpenseInput,
  type ExpensePaymentMode,
  type ExpensePaymentStatus,
  type ExpenseReports,
  type ExpenseStatus,
  type ExpenseSummary,
} from "../../domain/entities/Expense";
import type {
  ExpenseOrgOption,
  ExpensePagedResult,
  IExpenseRepository,
} from "../../domain/interfaces/IExpenseRepository";
import { ExpenseService } from "../services/ExpenseService";

function extractId(response: string | { id: string }): string {
  return typeof response === "string" ? response : response.id;
}

const STATUS_BY_NAME: Record<string, ExpenseStatus> = {
  draft: EXPENSE_STATUS.Draft,
  submitted: EXPENSE_STATUS.Submitted,
  approved: EXPENSE_STATUS.Approved,
  rejected: EXPENSE_STATUS.Rejected,
  posted: EXPENSE_STATUS.Posted,
  cancelled: EXPENSE_STATUS.Cancelled,
};

const PAYMENT_MODE_BY_NAME: Record<string, ExpensePaymentMode> = {
  paidimmediately: EXPENSE_PAYMENT_MODE.PaidImmediately,
  deferredpayable: EXPENSE_PAYMENT_MODE.DeferredPayable,
};

const PAYMENT_STATUS_BY_NAME: Record<string, ExpensePaymentStatus> = {
  pending: EXPENSE_PAYMENT_STATUS.Pending,
  outstanding: EXPENSE_PAYMENT_STATUS.Outstanding,
  paid: EXPENSE_PAYMENT_STATUS.Paid,
};

function normalizeEnum<T extends number>(raw: unknown, map: Record<string, T>, fallback: T): T {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw as T;
  if (typeof raw === "string") {
    const trimmed = raw.trim().toLowerCase();
    if (trimmed in map) return map[trimmed];
    const asNum = Number(trimmed);
    if (Number.isFinite(asNum)) return asNum as T;
  }
  return fallback;
}

function mapSummary(item: ExpenseSummary): ExpenseSummary {
  return {
    ...item,
    status: normalizeEnum(item.status, STATUS_BY_NAME, EXPENSE_STATUS.Draft),
    paymentMode: normalizeEnum(item.paymentMode, PAYMENT_MODE_BY_NAME, EXPENSE_PAYMENT_MODE.PaidImmediately),
    paymentStatus: normalizeEnum(item.paymentStatus, PAYMENT_STATUS_BY_NAME, EXPENSE_PAYMENT_STATUS.Pending),
  };
}

/** Repository adapting Finance Expenses, Categories, Attachments, and Reports contracts. */
export class ExpenseRepository implements IExpenseRepository {
  constructor(private readonly service: ExpenseService) {}

  listLegalEntities(page: number, search?: string) {
    return this.service.listLegalEntities(page, search);
  }

  async listBranches(page = 1, search?: string): Promise<ExpenseOrgOption[]> {
    const res = await this.service.listBranches(page, search);
    return res.items ?? [];
  }

  async listDepartments(page = 1, branchId?: string, search?: string): Promise<ExpenseOrgOption[]> {
    const res = await this.service.listDepartments(page, branchId, search);
    return res.items ?? [];
  }

  async listCategories(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    isActive?: boolean,
  ): Promise<ExpensePagedResult<ExpenseCategory>> {
    const dto = await this.service.listCategories(legalEntityId, page, pageSize, search, isActive);
    return {
      items: dto.items.map((item) => ({ ...item })),
      totalCount: dto.totalCount,
      page: dto.pageNumber,
      pageSize: dto.pageSize,
    };
  }

  async createCategory(input: ExpenseCategoryInput): Promise<string> {
    return extractId(await this.service.createCategory(input));
  }

  updateCategory(id: string, input: ExpenseCategoryInput): Promise<void> {
    return this.service.updateCategory(id, input);
  }

  toggleCategoryStatus(id: string, isActive: boolean, rowVersion?: number): Promise<void> {
    return this.service.toggleCategoryStatus(id, isActive, rowVersion);
  }

  async listExpenses(
    legalEntityId: string,
    page: number,
    pageSize: number,
    search?: string,
    filters?: ExpenseFilters,
  ): Promise<ExpensePagedResult<ExpenseSummary>> {
    const dto = await this.service.listExpenses(legalEntityId, page, pageSize, search, filters);
    return {
      items: dto.items.map(mapSummary),
      totalCount: dto.totalCount,
      page: dto.pageNumber,
      pageSize: dto.pageSize,
    };
  }

  async getExpense(id: string): Promise<ExpenseDetail> {
    const dto = await this.service.getExpense(id);
    return {
      ...dto,
      status: normalizeEnum(dto.status, STATUS_BY_NAME, EXPENSE_STATUS.Draft),
      paymentMode: normalizeEnum(dto.paymentMode, PAYMENT_MODE_BY_NAME, EXPENSE_PAYMENT_MODE.PaidImmediately),
      paymentStatus: normalizeEnum(dto.paymentStatus, PAYMENT_STATUS_BY_NAME, EXPENSE_PAYMENT_STATUS.Pending),
      history: (dto.history ?? []).map((h) => ({
        ...h,
        fromStatus: h.fromStatus == null ? null : normalizeEnum(h.fromStatus, STATUS_BY_NAME, EXPENSE_STATUS.Draft),
        toStatus: h.toStatus == null ? null : normalizeEnum(h.toStatus, STATUS_BY_NAME, EXPENSE_STATUS.Draft),
      })),
    };
  }

  async createExpense(input: ExpenseInput): Promise<string> {
    return extractId(await this.service.createExpense(input));
  }

  updateExpense(id: string, input: ExpenseInput): Promise<void> {
    return this.service.updateExpense(id, input);
  }

  submitExpense(id: string, notes?: string, rowVersion?: number): Promise<void> {
    return this.service.submitExpense(id, { notes, rowVersion });
  }

  approveExpense(id: string, notes?: string, rowVersion?: number): Promise<void> {
    return this.service.approveExpense(id, { notes, rowVersion });
  }

  rejectExpense(id: string, reason: string, rowVersion?: number): Promise<void> {
    return this.service.rejectExpense(id, { reason, rowVersion });
  }

  postExpense(id: string, payload?: { accountingPeriodId?: string | null; settlementAccountId?: string | null; rowVersion?: number }) {
    return this.service.postExpense(id, payload);
  }

  cancelExpense(id: string, payload: { reason: string; reversalPeriodId?: string | null; reversalDate?: string | null; rowVersion?: number }) {
    return this.service.cancelExpense(id, payload);
  }

  uploadAttachment(expenseId: string, file: File, title?: string, notes?: string): Promise<ExpenseAttachment> {
    return this.service.uploadAttachment(expenseId, file, title, notes);
  }

  downloadAttachmentBlob(expenseId: string, attachmentId: string): Promise<Blob> {
    return this.service.downloadAttachmentBlob(expenseId, attachmentId);
  }

  deleteAttachment(expenseId: string, attachmentId: string): Promise<void> {
    return this.service.deleteAttachment(expenseId, attachmentId);
  }

  getReports(params: {
    legalEntityId?: string;
    categoryId?: string;
    branchId?: string;
    departmentId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<ExpenseReports> {
    return this.service.getReports(params);
  }
}
