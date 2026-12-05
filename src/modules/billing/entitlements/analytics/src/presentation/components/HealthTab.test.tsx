import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { TenantHealthScore } from "../../domain/entities/AnalyticsEntities";
import { HealthTab } from "./HealthTab";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params?.count !== undefined ? `${key}:${params.count}` : key,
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

describe("HealthTab row rendering and grouping", () => {
  it("renders non-empty health rows and supports grouping by riskLevel without Ungrouped fallback", async () => {
    render(
      <HealthTab
        healthData={{
          items: [
            new TenantHealthScore({
              tenantId: "t-1",
              tenantName: "Zamalek Academy",
              healthScore: 86,
              previousHealthScore: 80,
              scoreChange: 6,
              riskLevel: "Healthy",
              mrrEnd: 1200,
              activeSubscriptions: 3,
              activeUserCount: 45,
              totalUserCount: 50,
              adminLoginCount: 12,
              lastSnapshotMonth: "2026-11",
            }),
          ],
          totalCount: 1,
          page: 1,
          pageSize: 10,
        }}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
      />,
    );

    const table = screen.getByRole("table");
    expect(within(table).getByText("Zamalek Academy")).toBeInTheDocument();
    expect(within(table).getByText("86%")).toBeInTheDocument();
    expect(within(table).getByText("6.0")).toBeInTheDocument();
    expect(table.textContent).toContain("+6.0");
    expect(
      within(table).getByText("entitlements.analytics.health.riskHealthy"),
    ).toBeInTheDocument();
    expect(within(table).getByText("$1,200")).toBeInTheDocument();
    expect(within(table).getByText("45/50")).toBeInTheDocument();
    expect(table.textContent).not.toContain("NaN");

    const moreBtn = screen.getByTestId("datagrid-more-trigger");
    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    const groupTrigger = await screen.findByRole("menuitem", { name: /group by/i });
    fireEvent.pointerMove(groupTrigger);
    fireEvent.click(groupTrigger);
    fireEvent.click(
      await screen.findByRole("menuitemradio", { name: "entitlements.analytics.health.risk" }),
    );
    expect(screen.getByTestId("group-divider-Healthy")).toBeInTheDocument();
    expect(screen.queryByTestId("group-divider-Ungrouped")).not.toBeInTheDocument();
  });
});
