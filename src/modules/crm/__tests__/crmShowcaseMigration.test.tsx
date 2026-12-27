import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { buildOpportunityColumns } from "../opportunities/src/presentation/components/OpportunitiesTable";
import {
  buildOpportunitiesKpiItems,
  buildOpportunitiesStatusTabs,
} from "../opportunities/src/presentation/utils/opportunityShowcaseHelpers";
import { buildLeadsTableColumns } from "../leads/src/presentation/components/LeadsTableColumns";
import { LeadsToolbarContent } from "../leads/src/presentation/components/LeadsToolbarContent";
import { OpportunitiesToolbarContent } from "../opportunities/src/presentation/components/OpportunitiesToolbarContent";
import { formatLeadSourceLabel } from "../leads/src/presentation/components/LeadCardRenderers";
import { en as leadsEn } from "../leads/locales/crm-leads.en";
import { ar as leadsAr } from "../leads/locales/crm-leads.ar";
import { CrmRecentDealsTable } from "../overview/src/presentation/components/CrmRecentDealsTable";
import type { CrmRecentDeal } from "../overview/src/domain/entities/OverviewEntity";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params?.defaultValue ? String(params.defaultValue) : key,
    language: "en",
  }),
}));

function translateFromLeadsDict(dict: typeof leadsEn, key: string): string {
  const parts = key.split(".");
  let cursor: unknown = dict;
  for (const part of parts) {
    if (cursor && typeof cursor === "object" && part in cursor) {
      cursor = (cursor as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof cursor === "string" ? cursor : key;
}

describe("CRM Showcase Migration & Cell Primitives", () => {
  it("assigns priority tiers and numeric alignment on Opportunities columns so Target Close never clips", () => {
    const cols = buildOpportunityColumns(
      (k, p) => (p?.defaultValue ? String(p.defaultValue) : k),
      "en",
      vi.fn(),
    );
    const byKey = Object.fromEntries(cols.map((c) => [c.key, c]));

    expect(byKey.title.priority).toBe("core");
    expect(byKey.stageKey.priority).toBe("core");
    expect(byKey.status.priority).toBe("secondary");
    expect(byKey.estimatedAmount.priority).toBe("core");
    expect(byKey.estimatedAmount.numeric).toBe(true);
    expect(byKey.estimatedAmount.align).toBe("end");
    expect(byKey.ownerUserId.priority).toBe("secondary");
    expect(byKey.canonicalContactId.priority).toBe("secondary");
    expect(byKey.canonicalContactId.defaultHidden).toBe(true);
    expect(byKey.targetCloseDate.priority).toBe("secondary");
    expect(byKey.targetCloseDate.minWidth).toBeGreaterThanOrEqual(115);
    expect(byKey.createdAt.priority).toBe("detail");
    expect(byKey.createdAt.defaultHidden).toBe(true);
    expect(byKey.approvalEvidenceRef.priority).toBe("detail");
    expect(byKey.approvalEvidenceRef.defaultHidden).toBe(true);
  });

  it("builds 4 compact KPI items with icons and underline status tabs for Opportunities", () => {
    const kpis = buildOpportunitiesKpiItems({
      items: [],
      totalCount: 12,
      pipelineStages: [],
      baseCurrency: "SAR",
      convertAmount: (a) => a,
      language: "en",
      t: (k, p) => (p?.defaultValue ? String(p.defaultValue) : k),
    });
    expect(kpis).toHaveLength(4);
    expect(kpis.every((item) => Boolean(item.icon))).toBe(true);

    const tabs = buildOpportunitiesStatusTabs({
      items: [],
      totalCount: 12,
      t: (k) => k,
    });
    expect(tabs.map((tab) => tab.key)).toEqual(["all", "Open", "Won", "Lost"]);
  });

  it("assigns priority tiers and localizes Lead sources in both EN and AR without raw fallbacks", () => {
    const cols = buildLeadsTableColumns({
      t: (k, p) => (p?.defaultValue ? String(p.defaultValue) : k),
      language: "en",
      baseCurrency: "SAR",
      autoConvertToBase: true,
      showOriginalCurrencyBadge: true,
      convertAmount: (a) => a,
      onNavigateLead: vi.fn(),
    });
    const byKey = Object.fromEntries(cols.map((c) => [c.key, c]));

    expect(byKey.title.priority).toBe("core");
    expect(byKey.estimatedValue.numeric).toBe(true);
    expect(byKey.estimatedValue.align).toBe("end");
    expect(byKey.source.priority).toBe("secondary");
    expect(byKey.source.defaultHidden).toBe(true);
    expect(byKey.createdAt.priority).toBe("detail");
    expect(byKey.createdAt.defaultHidden).toBe(true);
    expect(byKey.leadSourceChannel.priority).toBe("detail");
    expect(byKey.leadSourceChannel.defaultHidden).toBe(true);

    expect(formatLeadSourceLabel("Inbound Web", (k) => translateFromLeadsDict(leadsEn, k))).toBe(
      "Inbound Web",
    );
    expect(formatLeadSourceLabel("Pitch Day", (k) => translateFromLeadsDict(leadsEn, k))).toBe(
      "Pitch Day",
    );
    expect(
      formatLeadSourceLabel("Inbound Web", (k) =>
        translateFromLeadsDict(leadsAr as unknown as typeof leadsEn, k),
      ),
    ).toBe("استقبال عبر الويب");
    expect(
      formatLeadSourceLabel("Pitch Day", (k) =>
        translateFromLeadsDict(leadsAr as unknown as typeof leadsEn, k),
      ),
    ).toBe("يوم العرض");
  });

  it("renders CrmRecentDealsTable with numeric right-aligned Value header and CellNumeric figures", () => {
    const deals: CrmRecentDeal[] = [
      {
        id: "deal-1",
        title: "Al-Hilal Academy Licensing",
        contactName: "Al-Hilal Sporting Club",
        contactVerified: true,
        stageKey: "default.proposal",
        amount: 640000,
        currency: "SAR",
        ownerName: "Nour Hassan",
        updatedAt: "2026-11-28T10:00:00Z",
      },
    ];

    render(<CrmRecentDealsTable deals={deals} />);

    const headers = screen.getAllByRole("columnheader");
    const valueHeader = headers.find((th) => th.textContent?.includes("crm.recentDeals.value"));
    expect(valueHeader).toBeDefined();
    expect(valueHeader?.className).toContain("text-end");
    expect(valueHeader?.className).toContain("tabular-nums");
    expect(screen.getByText("Al-Hilal Academy Licensing")).toBeDefined();
    expect(screen.getByText("Nour Hassan")).toBeDefined();
  });

  it("renders inline clear button on Leads and Opportunities toolbar search when populated", () => {
    const onClearLeads = vi.fn();
    const onClearDeals = vi.fn();
    render(
      <div>
        <LeadsToolbarContent
          t={(k, p) => (p?.defaultValue ? String(p.defaultValue) : k)}
          isRtl={false}
          search="Riyadh"
          onSearchChange={onClearLeads}
          selectedLeadPipelineLabel="Standard"
          leadWorkflows={[]}
          onSelectPipeline={vi.fn()}
          hideStatusFilter
        />
        <OpportunitiesToolbarContent
          t={(k) => k}
          isRtl={false}
          search="Nassr"
          onSearchChange={onClearDeals}
          activeDealWorkflowId="wf-deal-default"
          onSelectWorkflow={vi.fn()}
          dealWorkflows={[]}
          stageFilter={undefined}
          onStageFilterChange={vi.fn()}
          stages={[{ key: undefined, label: "All Stages" }]}
          hideStatusFilter
        />
      </div>,
    );

    const clearLeadBtn = screen.getByRole("button", { name: "Clear search" });
    fireEvent.click(clearLeadBtn);
    expect(onClearLeads).toHaveBeenCalledWith("");

    const clearDealBtn = screen.getByRole("button", {
      name: "crmOpportunities.actions.clearSearch",
    });
    fireEvent.click(clearDealBtn);
    expect(onClearDeals).toHaveBeenCalledWith("");
  });
});
