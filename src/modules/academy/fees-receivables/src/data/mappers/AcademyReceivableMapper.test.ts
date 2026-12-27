import { describe, expect, it } from "vitest";
import { AcademyReceivableMapper, normalizeBillingStatus } from "./AcademyReceivableMapper";
import type { AcademyFeeReceivableItemModel } from "../models/AcademyReceivableModel";

function createModel(
  overrides: Partial<AcademyFeeReceivableItemModel> = {},
): AcademyFeeReceivableItemModel {
  return {
    enrollmentId: "enr-1",
    athleteId: "ath-1",
    athleteNameEn: "Tariq Al-Mansour",
    athleteNameAr: "طارق المنصور",
    offeringId: "off-1",
    offeringNameEn: "Football U12",
    offeringNameAr: "كرة القدم تحت 12",
    programId: "prog-1",
    programNameEn: "Football Academy",
    programNameAr: "أكاديمية كرة القدم",
    branchId: "branch-1",
    enrollmentDate: "2026-09-01",
    enrollmentStatus: "Active",
    billingStatus: "Issued",
    quoteAmount: 500,
    priceCurrency: "SAR",
    financeInvoiceReference: "INV-HILAL-2026-00001",
    financeInvoiceStatus: "Issued",
    totalInvoicedAmount: 500,
    paidAmount: 0,
    outstandingAmount: 500,
    issuedAtUtc: "2026-09-01T00:00:00Z",
    dueAtUtc: "2026-09-15T00:00:00Z",
    isOverdue: false,
    daysOverdue: 0,
    payerContactId: null,
    notes: null,
    allocations: [],
    ...overrides,
  };
}

describe("AcademyReceivableMapper billingStatus normalization", () => {
  it("maps Finance Issued and Draft wire statuses to canonical Invoiced and Unbilled", () => {
    expect(normalizeBillingStatus("Issued", 0, 500)).toBe("Invoiced");
    expect(normalizeBillingStatus("Invoiced", 0, 500)).toBe("Invoiced");
    expect(normalizeBillingStatus("Draft", 0, 500)).toBe("Unbilled");

    const mapped = AcademyReceivableMapper.toItemEntity(createModel({ billingStatus: "Issued" }));
    expect(mapped.billingStatus).toBe("Invoiced");
    expect(mapped.financeInvoiceStatus).toBe("Issued");
  });

  it("maps CreditBalance to Paid and partial settlements to PartiallyPaid", () => {
    expect(normalizeBillingStatus("CreditBalance", 1600, 0)).toBe("Paid");
    expect(normalizeBillingStatus("Paid", 500, 0)).toBe("Paid");
    expect(normalizeBillingStatus("Issued", 200, 300)).toBe("PartiallyPaid");
    expect(normalizeBillingStatus("PartiallyPaid", 200, 300)).toBe("PartiallyPaid");
  });

  it("preserves PendingFinanceSync, Voided, Waived, Overdue, and unknown statuses verbatim", () => {
    expect(normalizeBillingStatus("PendingFinanceSync", 0, 500)).toBe("PendingFinanceSync");
    expect(normalizeBillingStatus("Voided", 0, 0)).toBe("Voided");
    expect(normalizeBillingStatus("Void", 0, 0)).toBe("Voided");
    expect(normalizeBillingStatus("Waived", 0, 0)).toBe("Waived");
    expect(normalizeBillingStatus("Overdue", 100, 400)).toBe("Overdue");
    expect(normalizeBillingStatus("DisputedHold", 0, 500)).toBe("DisputedHold");
  });

  it("preserves FinanceUnavailable, FreeNonCommercial, PendingExternalReference, and ExternallyConfirmed without normalizing to Paid", () => {
    expect(normalizeBillingStatus("FinanceUnavailable", 0, 500)).toBe("FinanceUnavailable");
    expect(normalizeBillingStatus("FreeNonCommercial", 0, 0)).toBe("FreeNonCommercial");
    expect(normalizeBillingStatus("PendingExternalReference", 0, 500)).toBe(
      "PendingExternalReference",
    );
    expect(normalizeBillingStatus("ExternallyConfirmed", 0, 0)).toBe("ExternallyConfirmed");

    const mapped = AcademyReceivableMapper.toItemEntity(
      createModel({
        billingStatus: "ExternallyConfirmed",
        settlementMode: "ExternalSettlement",
        externalSettlementStatus: "ExternallyConfirmed",
        externalSettlementReference: "EXT-REC-88",
        paidAmount: 0,
        outstandingAmount: 0,
      }),
    );

    expect(mapped.billingStatus).toBe("ExternallyConfirmed");
    expect(mapped.settlementMode).toBe("ExternalSettlement");
    expect(mapped.externalSettlementReference).toBe("EXT-REC-88");
  });
});
