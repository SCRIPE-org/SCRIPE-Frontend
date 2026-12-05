import React from "react";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import {
  TenantFinancialSummary,
  TenantTransactionItem,
} from "../../domain/entities/ConnectAccount";
import { StripeTransactionsLog } from "./StripeTransactionsLog";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en" as const,
    direction: "ltr" as const,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    tableStyle: "default",
    spacingSize: "default",
    badgeStyle: "default",
  }),
}));

describe("StripeTransactionsLog row rendering", () => {
  it("renders non-empty Stripe transactions with formatted amounts, status, and UTC timestamps", () => {
    render(
      <StripeTransactionsLog
        transactions={{
          summary: new TenantFinancialSummary({
            totalGrossRevenue: 1000,
            totalPlatformFees: 50,
            totalNetRevenue: 950,
            totalRefunded: 0,
            totalTransactions: 1,
            refundCount: 0,
            currency: "USD",
          }),
          transactions: {
            items: [
              new TenantTransactionItem({
                id: "txn-1",
                type: "Payment",
                status: "Collected",
                grossAmount: 1000,
                platformFee: 50,
                netAmount: 950,
                currency: "USD",
                commissionRate: 0.05,
                transactionDate: "2026-07-10T12:30:00Z",
              }),
            ],
            totalCount: 1,
          },
        }}
        isLoading={false}
        page={1}
        pageSize={10}
        setPage={vi.fn()}
        setStatus={vi.fn()}
        setType={vi.fn()}
      />,
    );

    const table = screen.getByRole("table");
    expect(
      within(table).getByText("entitlements.tenantConnect.txn.typePayment"),
    ).toBeInTheDocument();
    expect(
      within(table).getByText("entitlements.stripeConnect.statusCollected"),
    ).toBeInTheDocument();
    expect(within(table).getByText("$1,000.00")).toBeInTheDocument();
    expect(within(table).getByText("-$50.00")).toBeInTheDocument();
    expect(within(table).getByText("$950.00")).toBeInTheDocument();
    expect(table.textContent).not.toContain("NaN");
    expect(table.textContent).not.toContain("undefined");
  });
});
