import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import {
  EXPENSE_PAYMENT_MODE,
  EXPENSE_PAYMENT_STATUS,
  EXPENSE_STATUS,
} from "../../domain/entities/Expense";
import { ExpenseRepository } from "../repositories/ExpenseRepository";
import { ExpenseService } from "./ExpenseService";

function createMockApi(): IApiService {
  return {
    get: vi.fn().mockResolvedValue({}),
    getBlob: vi.fn().mockResolvedValue(new Blob(["pdf"])),
    postBlob: vi.fn(),
    getPublic: vi.fn(),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue(undefined),
    patch: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
  } as unknown as IApiService;
}

describe("ExpenseService", () => {
  it("routes expenses, categories, multipart attachments, downloads, and reports through canonical V1 endpoints", async () => {
    const api = createMockApi();
    const orgApi = createMockApi();
    const service = new ExpenseService(api, orgApi);

    await service.listExpenses("le-1", 1, 20, "office", { categoryId: "cat-1" });
    expect(api.get).toHaveBeenCalledWith("/v1/finance/expenses", {
      legalEntityId: "le-1",
      page: 1,
      pageSize: 20,
      search: "office",
      categoryId: "cat-1",
    });

    await service.createExpense({
      legalEntityId: "le-1",
      expenseDate: "2026-03-10",
      description: "Office supplies",
      categoryId: "cat-1",
      currencyCode: "EGP",
      taxAmount: 0,
      paymentMode: EXPENSE_PAYMENT_MODE.PaidImmediately,
      lines: [{ amount: 5000 }],
    });
    expect(api.post).toHaveBeenCalledWith("/v1/finance/expenses", expect.objectContaining({ categoryId: "cat-1" }));

    const file = new File(["receipt"], "receipt.pdf", { type: "application/pdf" });
    await service.uploadAttachment("exp-1", file, "Receipt", "March");
    expect(api.post).toHaveBeenCalledWith("/v1/finance/expenses/exp-1/attachments", expect.any(FormData));

    await service.downloadAttachmentBlob("exp-1", "att-1");
    expect(api.getBlob).toHaveBeenCalledWith("/v1/finance/expenses/exp-1/attachments/att-1/download");

    await service.getReports({ legalEntityId: "le-1", branchId: "br-1" });
    expect(api.get).toHaveBeenCalledWith("/v1/finance/expense-reports", { legalEntityId: "le-1", branchId: "br-1" });
  });

  it("normalizes string enum responses from ASP.NET JsonStringEnumConverter in ExpenseRepository", async () => {
    const api = createMockApi();
    (api.get as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({
        items: [
          {
            id: "exp-1",
            status: "Submitted",
            paymentMode: "PaidImmediately",
            paymentStatus: "Pending",
          },
        ],
        totalCount: 1,
        pageNumber: 1,
        pageSize: 20,
      })
      .mockResolvedValueOnce({
        id: "exp-1",
        status: "Posted",
        paymentMode: "DeferredPayable",
        paymentStatus: "Outstanding",
        history: [{ id: "h1", action: "Posted", fromStatus: "Approved", toStatus: "Posted", occurredAtUtc: "2026-12-10T00:00:00Z" }],
      });

    const repo = new ExpenseRepository(new ExpenseService(api, createMockApi()));
    const page = await repo.listExpenses("le-1", 1, 20);
    expect(page.items[0].status).toBe(EXPENSE_STATUS.Submitted);
    expect(page.items[0].paymentMode).toBe(EXPENSE_PAYMENT_MODE.PaidImmediately);
    expect(page.items[0].paymentStatus).toBe(EXPENSE_PAYMENT_STATUS.Pending);

    const detail = await repo.getExpense("exp-1");
    expect(detail.status).toBe(EXPENSE_STATUS.Posted);
    expect(detail.paymentMode).toBe(EXPENSE_PAYMENT_MODE.DeferredPayable);
    expect(detail.paymentStatus).toBe(EXPENSE_PAYMENT_STATUS.Outstanding);
    expect(detail.history[0].fromStatus).toBe(EXPENSE_STATUS.Approved);
    expect(detail.history[0].toStatus).toBe(EXPENSE_STATUS.Posted);
  });
});
