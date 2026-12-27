import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { en } from "../../../locales/fees-receivables.en";
import type { AcademyFeeReceivableItem } from "../../domain/entities/AcademyReceivable";
import { getBillingStatusVariant, resolveBillingStatusLabel } from "./billing-status";
import { InvoiceDetailPanel } from "./InvoiceDetailSheet";

function translate(key: string): string {
  const parts = key.split(".");
  let val: unknown = en;
  for (const part of parts) {
    if (val && typeof val === "object" && part in val) {
      val = (val as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof val === "string" ? val : key;
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: translate,
    language: "en",
    direction: "ltr",
  }),
}));

function makeReceivable(
  overrides: Partial<AcademyFeeReceivableItem> = {},
): AcademyFeeReceivableItem {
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
    billingStatus: "Invoiced",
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

describe("InvoiceDetailPanel and billing status presentation", () => {
  it("localizes Issued, PendingFinanceSync, and Voided without falling back to Unbilled", () => {
    expect(resolveBillingStatusLabel("Issued", translate)).toBe("Invoiced");
    expect(resolveBillingStatusLabel("PendingFinanceSync", translate)).toBe("Pending Finance Sync");
    expect(resolveBillingStatusLabel("Voided", translate)).toBe("Voided");
    expect(resolveBillingStatusLabel("Disputed", translate)).toBe("Disputed");

    expect(getBillingStatusVariant("Issued")).toBe("info");
    expect(getBillingStatusVariant("PendingFinanceSync")).toBe("warning");
    expect(getBillingStatusVariant("Voided")).toBe("secondary");
  });

  it("renders Invoiced badge and Record Payment CTA for active issued invoices", () => {
    render(
      <InvoiceDetailPanel
        item={makeReceivable({ billingStatus: "Issued" })}
        onNotifyAction={vi.fn()}
      />,
    );

    const invoicedBadges = screen
      .getAllByText("Invoiced")
      .filter((el) => el.classList.contains("badge"));
    expect(invoicedBadges).toHaveLength(1);
    expect(screen.queryByText("Unbilled")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Record Payment" })).toBeInTheDocument();
  });

  it("renders PendingFinanceSync, Voided, and unknown statuses accurately and suppresses reminder/payment CTAs for Waived and Voided", () => {
    const { rerender } = render(
      <InvoiceDetailPanel
        item={makeReceivable({ billingStatus: "PendingFinanceSync" })}
        onNotifyAction={vi.fn()}
      />,
    );
    expect(screen.getByText("Pending Finance Sync")).toBeInTheDocument();
    expect(screen.queryByText("Unbilled")).not.toBeInTheDocument();

    rerender(
      <InvoiceDetailPanel
        item={makeReceivable({ billingStatus: "Voided", outstandingAmount: 500, isOverdue: true })}
        onNotifyAction={vi.fn()}
      />,
    );
    expect(screen.getByText("Voided")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Record Payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send Reminder" })).not.toBeInTheDocument();

    rerender(
      <InvoiceDetailPanel
        item={makeReceivable({ billingStatus: "Waived", outstandingAmount: 500, isOverdue: true })}
        onNotifyAction={vi.fn()}
      />,
    );
    expect(screen.getByText("Waived")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Record Payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send Reminder" })).not.toBeInTheDocument();

    rerender(
      <InvoiceDetailPanel
        item={makeReceivable({ billingStatus: "Disputed" })}
        onNotifyAction={vi.fn()}
      />,
    );
    expect(screen.getByText("Disputed")).toBeInTheDocument();
    expect(screen.queryByText("Unbilled")).not.toBeInTheDocument();
  });

  it("renders FinanceUnavailable, ExternallyConfirmed, and FreeNonCommercial notices without fake Paid or Finance CTAs", () => {
    const { rerender } = render(
      <InvoiceDetailPanel
        item={makeReceivable({
          billingStatus: "FinanceUnavailable",
          financeInvoiceReference: null,
          paidAmount: 0,
        })}
        onNotifyAction={vi.fn()}
        financeEnabled={false}
      />,
    );

    expect(screen.getByText("Finance Unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Paid", { selector: ".badge" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Record Payment" })).not.toBeInTheDocument();

    rerender(
      <InvoiceDetailPanel
        item={makeReceivable({
          billingStatus: "ExternallyConfirmed",
          settlementMode: "ExternalSettlement",
          externalSettlementReference: "POS-ACAD-9",
          financeInvoiceReference: null,
          paidAmount: 0,
        })}
        onNotifyAction={vi.fn()}
        financeEnabled={false}
      />,
    );

    expect(screen.getByText("Externally Confirmed")).toBeInTheDocument();
    expect(screen.getByText("POS-ACAD-9")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Record Payment" })).not.toBeInTheDocument();
  });
});
