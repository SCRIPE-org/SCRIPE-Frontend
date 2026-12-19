import React from "react";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}));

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

vi.mock("@core/hooks/useConvertedAmount", () => ({
  useConvertedAmount: () => ({
    convertAmount: (amount: number) => amount,
    getDisplayCurrency: (currency?: string) => currency || "USD",
  }),
}));

import { SubscriptionsDataTable } from "./SubscriptionsDataTable";

describe("SubscriptionsDataTable row rendering", () => {
  it("renders non-empty subscription rows with formatted identity, status, currency, and dates", () => {
    const originalInnerWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      value: 1440,
      writable: true,
      configurable: true,
    });
    try {
      render(
        <SubscriptionsDataTable
          subscriptions={[
            {
              id: "sub-1",
              tenantId: "tenant-1",
              tenantName: "Al-Ahly Sports Club",
              editionName: "Sports Enterprise",
              status: "Active",
              type: "Monthly",
              totalAmount: 499,
              totalAmountUsd: 499,
              currency: "USD",
              appliedPromoCode: "LAUNCH20",
              promotionDiscount: 50,
              startDate: "2026-01-15T00:00:00Z",
              endDate: "2026-12-15T00:00:00Z",
            },
          ]}
          search=""
          setSearch={vi.fn()}
          statusFilter="all"
          setStatusFilter={vi.fn()}
          typeFilter="all"
          setTypeFilter={vi.fn()}
          totalCount={1}
          totalPromoDiscount={50}
          totalMrr={499}
          formatDisplay={(amount, cur) => `${cur} ${amount}`}
          t={(key) => key}
        />,
      );

      const table = screen.getByRole("table");
      expect(within(table).getByRole("link", { name: "Al-Ahly Sports Club" })).toHaveAttribute(
        "href",
        "/tenants/tenant-1",
      );
      expect(within(table).getByText("Sports Enterprise")).toBeInTheDocument();
      expect(within(table).getByText("tenant.statusLabel.active")).toBeInTheDocument();
      expect(within(table).getByText("tenant.typeLabel.monthly")).toBeInTheDocument();
      expect(within(table).getByText("LAUNCH20")).toBeInTheDocument();
      expect(within(table).getAllByText(/\$499\.00/).length).toBeGreaterThanOrEqual(2);
      expect(table.textContent).not.toContain("NaN");
      expect(table.textContent).not.toContain("undefined");
    } finally {
      Object.defineProperty(window, "innerWidth", {
        value: originalInnerWidth,
        writable: true,
        configurable: true,
      });
    }
  });
});
