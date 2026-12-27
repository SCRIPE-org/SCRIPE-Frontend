import React from "react";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { Commission } from "../../../domain/entities/ConnectAccount";
import { CommissionHistoryCard } from "./CommissionHistoryCard";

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

describe("CommissionHistoryCard row rendering", () => {
  it("renders non-empty commission rows with formatted amounts, rate, status, and payment ref", () => {
    const originalInnerWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      value: 1440,
      writable: true,
      configurable: true,
    });
    try {
      render(
        <CommissionHistoryCard
          commissions={[
            new Commission({
              id: "comm-1",
              tenantId: "tenant-1",
              customerAccountSubscriptionId: "usub-1",
              stripePaymentIntentId: "pi_3Qx8AbCdEfGhIjKlMnOp",
              grossAmount: 200,
              commissionAmount: 10,
              commissionRate: 0.05,
              netAmount: 190,
              currency: "USD",
              status: "Collected",
              collectedAt: "2026-08-01T08:00:00Z",
              createdAt: "2026-08-01T08:00:00Z",
            }),
          ]}
          totalCount={1}
          page={1}
          totalPages={1}
          filter={{}}
          isLoading={false}
          onPageChange={vi.fn()}
          onFilterChange={vi.fn()}
          onClearFilter={vi.fn()}
        />,
      );

      const table = screen.getByRole("table");
      expect(within(table).getByText("$200.00")).toBeInTheDocument();
      expect(within(table).getByText("-$10.00")).toBeInTheDocument();
      expect(within(table).getByText("$190.00")).toBeInTheDocument();
      expect(within(table).getByText("5.0%")).toBeInTheDocument();
      expect(
        within(table).getByText("entitlements.stripeConnect.statusCollected"),
      ).toBeInTheDocument();
      expect(within(table).getByText("pi_3Qx8AbCdEfGhI…")).toBeInTheDocument();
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
