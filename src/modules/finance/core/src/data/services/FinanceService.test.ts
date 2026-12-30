import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { FinanceService } from "./FinanceService";

function createMockApi(): {
  api: IApiService;
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
} {
  const get = vi.fn();
  const post = vi.fn();
  return {
    api: { get, post } as unknown as IApiService,
    get,
    post,
  };
}

describe("FinanceService", () => {
  it("passes operational branchId/siteId/departmentId filters to list and analytics endpoints", async () => {
    const { api, get } = createMockApi();
    get.mockResolvedValue({ items: [], totalCount: 0, buckets: [] });
    const service = new FinanceService(api);

    await service.getInvoices({
      page: 1,
      pageSize: 20,
      branchId: "br-1",
      siteId: "site-2",
      departmentId: "dept-3",
    });
    await service.getPayments({
      page: 1,
      pageSize: 50,
      branchId: "br-1",
      siteId: "site-2",
      departmentId: "dept-3",
    });
    await service.getSummary({ branchId: "br-1", siteId: "site-2", departmentId: "dept-3" });
    await service.getTrend({ interval: "day", branchId: "br-1" });
    await service.getPaymentMethods({ branchId: "br-1", departmentId: "dept-3" });

    expect(get).toHaveBeenCalledWith(
      "/v1/finance/customer-invoices?page=1&pageSize=20&branchId=br-1&siteId=site-2&departmentId=dept-3",
    );
    expect(get).toHaveBeenCalledWith(
      "/v1/finance/recorded-payments?page=1&pageSize=50&branchId=br-1&siteId=site-2&departmentId=dept-3",
    );
    expect(get).toHaveBeenCalledWith(
      "/v1/finance/analytics/summary?branchId=br-1&siteId=site-2&departmentId=dept-3",
    );
    expect(get).toHaveBeenCalledWith("/v1/finance/analytics/trend?interval=day&branchId=br-1");
    expect(get).toHaveBeenCalledWith(
      "/v1/finance/analytics/payment-methods?branchId=br-1&departmentId=dept-3",
    );
  });

  it("normalizes consolidated invoice detail including redacted summary line and balances", async () => {
    const { api, get } = createMockApi();
    get.mockResolvedValue({
      id: "inv-cons-1",
      invoiceNumber: "INV-CONS-1",
      status: "PartiallyPaid",
      customerContactId: "contact-1",
      payerContactId: "contact-1",
      currencyCode: "EGP",
      totalAmount: 1000,
      effectiveTotalAmount: 1000,
      paidAmount: 200,
      outstandingAmount: 800,
      issuedAtUtc: "2026-12-01T10:00:00Z",
      scopeLevel: "Consolidated",
      hasRedactedLines: true,
      redactedLinesAmount: 600,
      redactedLinesCount: 2,
      lines: [
        {
          id: "line-vis-1",
          invoiceId: "inv-cons-1",
          description: "Branch A Coaching Pack",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 400,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 400,
          sortOrder: 1,
          scopeLevel: "Branch",
          branchId: "br-a",
          allocatedAmount: 200,
          refundedAmount: 0,
          outstandingAmount: 200,
          isRedacted: false,
        },
        {
          id: "redacted",
          invoiceId: "inv-cons-1",
          description: "Other branches (restricted)",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 600,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 600,
          sortOrder: 2,
          scopeLevel: "Consolidated",
          branchId: null,
          allocatedAmount: 0,
          refundedAmount: 0,
          outstandingAmount: 600,
          isRedacted: true,
        },
      ],
    });

    const detail = await new FinanceService(api).getInvoiceById("inv-cons-1");

    expect(get).toHaveBeenCalledWith("/v1/finance/customer-invoices/inv-cons-1");
    expect(detail.hasRedactedLines).toBe(true);
    expect(detail.redactedLinesAmount).toBe(600);
    expect(detail.lines[0].isRedacted).toBe(false);
    expect(detail.lines[0].outstandingAmount).toBe(200);
    expect(detail.lines[1].id).toBe("redacted");
    expect(detail.lines[1].isRedacted).toBe(true);
  });

  it("sends lineAllocations and lineRefunds payloads when specified and forwards idempotencyKey", async () => {
    const { api, post } = createMockApi();
    post.mockResolvedValue({});
    const service = new FinanceService(api);

    await service.allocatePayment("pay-1", {
      invoiceId: "inv-1",
      amount: 150,
      lineAllocations: [{ invoiceLineId: "line-1", amount: 150 }],
      idempotencyKey: "alloc-key-1",
    });

    await service.refundPayment("pay-1", {
      invoiceId: "inv-1",
      amount: 50,
      reason: "Partial cancellation",
      externalReference: null,
      lineRefunds: [{ invoiceLineId: "line-1", amount: 50 }],
      idempotencyKey: "refund-key-1",
    });

    expect(post).toHaveBeenCalledWith(
      "/v1/finance/recorded-payments/pay-1/allocations",
      {
        invoiceId: "inv-1",
        amount: 150,
        lineAllocations: [{ invoiceLineId: "line-1", amount: 150 }],
      },
      undefined,
      { idempotencyKey: "alloc-key-1" },
    );

    expect(post).toHaveBeenCalledWith(
      "/v1/finance/recorded-payments/pay-1/refunds",
      {
        invoiceId: "inv-1",
        amount: 50,
        reason: "Partial cancellation",
        externalReference: null,
        lineRefunds: [{ invoiceLineId: "line-1", amount: 50 }],
      },
      undefined,
      { idempotencyKey: "refund-key-1" },
    );
  });
});
