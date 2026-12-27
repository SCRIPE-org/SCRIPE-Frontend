import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { useCrmClientPrefsStore } from "../shared/src/presentation/stores/useCrmClientPrefsStore";
import type { IApiService } from "@/core/interfaces/api.interface";
import { CrmLeadService } from "../leads/src/data/services/CrmLeadService";
import { CrmOpportunityService } from "../opportunities/src/data/services/CrmOpportunityService";
import { CrmAccountService } from "../accounts/src/data/services/CrmAccountService";
import { CrmContactService } from "../contacts/src/data/services/CrmContactService";
import { CrmActivityService } from "../activities/src/data/services/CrmActivityService";
import { CrmShell } from "../shared/src/presentation/components/CrmShell";
import { CrmSectionHeader } from "../shared/src/presentation/components/CrmSectionHeader";
import { OpportunitiesView } from "../opportunities/src/presentation/views/OpportunitiesView";
import { LeadsView } from "../leads/src/presentation/views/LeadsView";
import { setCrmContainer, type CrmContainer } from "@modules/crm/di";
import { queryClient } from "@core/query-client";
import type {
  CrmOpportunity,
  PagedOpportunitiesResult,
} from "../opportunities/src/domain/models/crm-opportunity.types";
import type { CrmLead, PagedLeadsResult } from "../leads/src/domain/models/crm-lead.types";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params?.defaultValue ? String(params.defaultValue) : key,
    language: "en",
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
  usePermissions: () => ({
    permissions: [],
    has: () => true,
    hasAny: () => true,
    hasAll: () => true,
    isLoading: false,
  }),
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({
    permissions: [],
    hasPermission: () => true,
    hasAnyPermission: () => true,
    hasAllPermissions: () => true,
    canAccessPage: () => true,
    roleNames: [],
    isSuperUser: true,
  }),
  PermissionGate: ({ children }: { children: unknown }) => children,
}));

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/crm/opportunities",
  useSearchParams: () => new URLSearchParams(),
}));

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

describe("CRM Wave B1 Workbench Propagation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
    useCrmClientPrefsStore.getState().setDefaultDealViewMode("Table");
  });

  afterEach(() => {
    useCrmClientPrefsStore.getState().setDefaultDealViewMode("Kanban");
  });

  it("forwards sortBy and sortDirection across all 5 CRM Services", async () => {
    const mockApi = {
      get: vi.fn().mockResolvedValue({
        success: true,
        data: { items: [], totalCount: 0, page: 1, pageSize: 20 },
      }),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      patch: vi.fn(),
    };
    const api = mockApi as unknown as IApiService;

    await new CrmLeadService(api).getLeads({
      page: 1,
      pageSize: 20,
      sortBy: "estimatedValue",
      sortDirection: "desc",
    });
    expect(mockApi.get).toHaveBeenCalledWith(expect.stringContaining("sortBy=estimatedValue"));
    expect(mockApi.get).toHaveBeenCalledWith(expect.stringContaining("sortDirection=desc"));

    await new CrmOpportunityService(api).getOpportunities({
      page: 1,
      pageSize: 20,
      sortBy: "probability",
      sortDirection: "asc",
    });
    expect(mockApi.get).toHaveBeenCalledWith(
      "/v1/crm/opportunities",
      expect.objectContaining({ sortBy: "probability", sortDirection: "asc" }),
    );

    await new CrmAccountService(api).getAccounts({
      page: 1,
      pageSize: 20,
      sortBy: "linkedContactsCount",
      sortDirection: "desc",
    });
    expect(mockApi.get).toHaveBeenCalledWith(expect.stringContaining("sortBy=linkedContactsCount"));

    await new CrmContactService(api).getContacts({
      page: 1,
      pageSize: 20,
      sortBy: "personLegalNameEn",
      sortDirection: "asc",
    });
    expect(mockApi.get).toHaveBeenCalledWith(expect.stringContaining("sortBy=personLegalNameEn"));

    await new CrmActivityService(api).getActivities({
      page: 1,
      pageSize: 20,
      sortBy: "occurredAtUtc",
      sortDirection: "desc",
    });
    expect(mockApi.get).toHaveBeenCalledWith(
      "/v1/crm/activities",
      expect.objectContaining({ sortBy: "occurredAtUtc", sortDirection: "desc" }),
    );
  });

  it("omits bloated CrmSmartTipRibbon and moves currency/settings into CrmSectionHeader menu", () => {
    render(
      <CrmShell activeTab="deals" onTabChange={vi.fn()}>
        <CrmSectionHeader title="Opportunities" subtitle="Manage pipeline" />
      </CrmShell>,
    );

    expect(screen.queryByTestId("crm-smart-tip-ribbon")).toBeNull();
    expect(screen.getByTestId("crm-workspace-menu-trigger")).toBeInTheDocument();
    const navEl = screen.getByTestId("crm-shell").querySelector("nav")!;
    expect(navEl.className).toContain("flex-nowrap");
    expect(navEl.className).toContain("overflow-x-auto");
    expect(
      screen.getByRole("heading", { name: "Opportunities" }).closest("div.flex.flex-col")!
        .className,
    ).toContain("lg:flex-row");
  });

  it("triggers server-side sorting and opens Opportunities detail drawer on row click", async () => {
    const opp: CrmOpportunity = {
      id: "opp-101",
      title: "Venue Booking Platform",
      accountDisplayName: "Arena Group",
      pipelineId: "wf-deal-default",
      stageId: "stg-proposal",
      stageKey: "default.proposal",
      stageLabelEnSnapshot: "Proposal",
      pipelineVersionSnapshot: 1,
      ownerUserId: "u-1",
      ownerDisplayName: "Omar Khaled",
      dealKind: "NewBusiness",
      estimatedAmount: 1200000,
      currencyCode: "SAR",
      targetCloseDate: "2026-12-22T00:00:00Z",
      status: "Open",
      statusName: "Open",
      nextStepSummary: "Review commercial proposal",
      createdAt: "2026-11-01T00:00:00Z",
      rowVersion: "rv-1",
      maskedFieldKeys: [],
    };
    const paged: PagedOpportunitiesResult = {
      items: [opp],
      totalCount: 1,
      pageNumber: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
      page: 1,
      pageSize: 20,
    };
    const getOpportunities = vi.fn().mockResolvedValue(paged);

    setCrmContainer({
      opportunityRepository: {
        getOpportunities,
        getOpportunityById: vi.fn(),
        createOpportunity: vi.fn(),
        updateOpportunity: vi.fn(),
        assignOwner: vi.fn(),
        moveStage: vi.fn(),
        closeOpportunity: vi.fn(),
        reopenOpportunity: vi.fn(),
        getContactRoles: vi.fn().mockResolvedValue([]),
        addContactRole: vi.fn(),
        removeContactRole: vi.fn(),
      },
      workflowRepository: { getPipelines: vi.fn().mockResolvedValue([]) },
      accountRepository: { lookupCandidateContacts: vi.fn().mockResolvedValue([]) },
      settingsRepository: { getSettings: vi.fn().mockResolvedValue({}) },
    } as unknown as CrmContainer);

    render(<OpportunitiesView />);

    await waitFor(() => {
      expect(screen.getAllByTestId("deal-row-link-opp-101").length).toBeGreaterThan(0);
    });

    const row = screen
      .getAllByTestId("deal-row-link-opp-101")
      .map((el) => el.closest("tr"))
      .find((tr): tr is HTMLTableRowElement => Boolean(tr))!;
    expect(row.getAttribute("data-row-href")).toBe("/crm/opportunities/opp-101");

    // Click sortable core header -> dispatches sortBy & sortDirection to repository
    const amountHeader = screen.getByRole("columnheader", {
      name: /crmOpportunities\.table\.amount/i,
    });
    fireEvent.click(amountHeader);
    await waitFor(() => {
      expect(getOpportunities).toHaveBeenCalledWith(
        expect.objectContaining({ sortBy: "estimatedAmount", sortDirection: "asc" }),
      );
    });

    // Wait for sorted data reload and click row background -> opens Detail Inspector Drawer
    await waitFor(() => {
      expect(screen.getAllByTestId("deal-row-link-opp-101").length).toBeGreaterThan(0);
    });
    const freshRow = screen
      .getAllByTestId("deal-row-link-opp-101")
      .map((el) => el.closest("tr"))
      .find((tr): tr is HTMLTableRowElement => Boolean(tr))!;
    fireEvent.click(freshRow);
    await waitFor(() => {
      expect(screen.getByTestId("crud-detail-drawer")).toBeInTheDocument();
      expect(screen.getByTestId("opportunity-drawer-body-opp-101")).toBeInTheDocument();
      expect(screen.getByTestId("opportunity-drawer-body-opp-101")).toHaveTextContent("75%");
      expect(screen.getByTestId("crud-detail-drawer-edit")).toBeInTheDocument();
      expect(screen.getByTestId("crud-detail-drawer-more")).toBeInTheDocument();
      expect(screen.getByTestId("opportunity-drawer-fullpage-link-opp-101")).toHaveAttribute(
        "href",
        "/crm/opportunities/opp-101",
      );
    });
  });

  it("opens Leads detail drawer with KPIs, overview fields, and full-page link", async () => {
    const lead: CrmLead = {
      id: "lead-202",
      title: "Al-Hilal Academy Partnership",
      firstName: "Nour",
      lastName: "Hassan",
      fullName: "Nour Hassan",
      companyName: "Riyadh Sports Group",
      email: "nour@riyadhsports.sa",
      phone: "+966500001122",
      status: "Qualified",
      statusName: "Qualified",
      source: "Referral",
      estimatedValue: 450000,
      currency: "SAR",
      createdAt: "2026-11-15T00:00:00Z",
    };
    const paged: PagedLeadsResult = { items: [lead], totalCount: 1, page: 1, pageSize: 20 };
    const getLeads = vi.fn().mockResolvedValue(paged);

    setCrmContainer({
      leadRepository: { getLeads },
      workflowRepository: { getPipelines: vi.fn().mockResolvedValue([]) },
      settingsRepository: { getSettings: vi.fn().mockResolvedValue({}) },
    } as unknown as CrmContainer);

    render(<LeadsView />);

    await waitFor(() => {
      expect(screen.getAllByTestId("lead-row-link-lead-202").length).toBeGreaterThan(0);
    });

    const row = screen
      .getAllByTestId("lead-row-link-lead-202")
      .map((el) => el.closest("tr"))
      .find((tr): tr is HTMLTableRowElement => Boolean(tr))!;
    expect(row.getAttribute("data-row-href")).toBe("/crm/leads/lead-202");

    fireEvent.click(row);
    await waitFor(() => {
      expect(screen.getByTestId("lead-drawer-body-lead-202")).toBeInTheDocument();
      expect(screen.getByTestId("lead-drawer-fullpage-link-lead-202")).toHaveAttribute(
        "href",
        "/crm/leads/lead-202",
      );
    });
  });

  it("supports Opportunities bulk selection bar and right-side Filters Sheet", async () => {
    const oppHigh: CrmOpportunity = {
      id: "opp-high",
      title: "High Value Deal",
      leadId: null,
      accountId: null,
      canonicalContactId: "contact-1",
      pipelineId: "pipe-1",
      stageId: "stg-1",
      stageKey: "default.proposal",
      stageLabelEnSnapshot: "Proposal",
      pipelineVersionSnapshot: 1,
      lastActiveStageKey: null,
      ownerUserId: "user-1",
      ownerDisplayName: "Nour Hassan",
      ownerTeamId: null,
      dealKind: "NewBusiness",
      hqOutcomeKind: null,
      targetExistingTenantId: null,
      estimatedAmount: 950000,
      currencyCode: "SAR",
      targetCloseDate: "2026-12-20T00:00:00Z",
      status: "Open",
      statusName: "Open",
      directCreateSource: "InboundWeb",
      createdAt: "2026-11-01T00:00:00Z",
      rowVersion: "1",
      maskedFieldKeys: [],
    };
    const oppLow: CrmOpportunity = {
      ...oppHigh,
      id: "opp-low",
      title: "Small Deal",
      estimatedAmount: 50000,
    };
    const getOpportunities = vi.fn().mockResolvedValue({
      items: [oppHigh, oppLow],
      totalCount: 2,
      pageNumber: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
      page: 1,
      pageSize: 20,
    });

    setCrmContainer({
      opportunityRepository: { getOpportunities, assignOwner: vi.fn(), moveStage: vi.fn() },
      workflowRepository: { getPipelines: vi.fn().mockResolvedValue([]) },
      accountRepository: { lookupCandidateContacts: vi.fn().mockResolvedValue([]) },
      settingsRepository: { getSettings: vi.fn().mockResolvedValue({}) },
    } as unknown as CrmContainer);

    render(<OpportunitiesView />);

    await waitFor(() => {
      expect(screen.getAllByTestId("deal-row-link-opp-high").length).toBeGreaterThan(0);
    });

    // Bulk checkbox renders on desktop row and triggers bulk action bar
    const rowCheckbox = screen.getAllByRole("checkbox", { name: /Select row High Value Deal/i })[0];
    fireEvent.click(rowCheckbox);
    await waitFor(() => {
      expect(screen.getByText(/Assign/i)).toBeInTheDocument();
      expect(screen.getByText(/Change stage/i)).toBeInTheDocument();
    });

    // Clear selection to restore normal toolbar, then open Filters Sheet and filter by minimum amount
    fireEvent.click(screen.getByRole("button", { name: /Clear Selection/i }));
    await waitFor(() => {
      expect(screen.getByTestId("opportunities-filters-button")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("opportunities-filters-button"));
    await waitFor(() => {
      expect(screen.getByTestId("opportunities-filters-sheet")).toBeInTheDocument();
    });
    const filtersSheet = screen.getByTestId("opportunities-filters-sheet");
    fireEvent.change(within(filtersSheet).getByTestId("filters-min-amount"), {
      target: { value: "500000" },
    });
    fireEvent.click(screen.getByTestId("opportunities-filters-apply"));

    await waitFor(() => {
      expect(screen.getAllByTestId("deal-row-link-opp-high").length).toBeGreaterThan(0);
      expect(screen.queryByTestId("deal-row-link-opp-low")).toBeNull();
    });
  });
});
