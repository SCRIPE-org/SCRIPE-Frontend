import { describe, expect, it, vi } from "vitest";
import type { FinanceInvoiceListItem } from "../../domain/entities/Finance";
import {
  normalizePaymentScopeLevel,
  resolveInvoicePaymentReferences,
} from "./financePaymentPayload";

function makeInvoice(overrides: Partial<FinanceInvoiceListItem> = {}): FinanceInvoiceListItem {
  return {
    id: "inv-1",
    invoiceNumber: "INV-001",
    status: "Issued",
    payerContactId: "contact-1",
    payerDisplayName: "Member One",
    reservationId: "res-1",
    schedulableResourceId: "sched-1",
    currencyCode: "EGP",
    totalAmount: 500,
    adjustmentAmount: 0,
    effectiveTotalAmount: 500,
    paidAmount: 0,
    outstandingAmount: 500,
    creditAmount: 0,
    issuedAtUtc: "2026-12-01T10:00:00Z",
    dueAtUtc: null,
    scopeLevel: "Branch",
    branchId: "br-1",
    siteId: null,
    departmentId: null,
    sourceEntityTypeKey: null,
    sourceEntityId: null,
    ...overrides,
  };
}

describe("financePaymentPayload", () => {
  it("normalizes Consolidated invoice scopeLevel down to Branch/Site/Department or Tenant", () => {
    expect(normalizePaymentScopeLevel("Consolidated", "br-1", null, null)).toBe("Branch");
    expect(normalizePaymentScopeLevel("Consolidated", null, "site-1", null)).toBe("Site");
    expect(normalizePaymentScopeLevel("Consolidated", null, null, "dept-1")).toBe("Department");
    expect(normalizePaymentScopeLevel("Consolidated", null, null, null)).toBe("Tenant");
    expect(normalizePaymentScopeLevel("Branch", "br-1", null, null)).toBe("Branch");
  });

  it("resolves facilityResourceProfileId via invoice detail when schedulableResourceId is set", async () => {
    const fetchDetail = vi.fn().mockResolvedValue({
      schedulableResourceId: "sched-1",
      facilityResourceProfileId: "profile-99",
    });

    const refs = await resolveInvoicePaymentReferences(makeInvoice(), fetchDetail);
    expect(fetchDetail).toHaveBeenCalledWith("inv-1");
    expect(refs).toEqual({
      schedulableResourceId: "sched-1",
      facilityResourceProfileId: "profile-99",
    });
  });

  it("omits schedulableResourceId if invoice detail lacks facilityResourceProfileId (prevents 422)", async () => {
    const fetchDetail = vi.fn().mockResolvedValue({
      schedulableResourceId: "sched-1",
      facilityResourceProfileId: null,
    });

    const refs = await resolveInvoicePaymentReferences(makeInvoice(), fetchDetail);
    expect(refs).toEqual({
      schedulableResourceId: null,
      facilityResourceProfileId: null,
    });
  });
});
