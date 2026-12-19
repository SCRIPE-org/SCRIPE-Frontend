import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
  renderHook,
  act,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Coins, Handshake, BarChart3, Target, Eye } from "lucide-react";
import { en as coreEn } from "@core/locales/en";
import { useAppStore } from "@core/store/useAppStore";
import {
  GenericCrudView,
  resolveCrudTableId,
  type CrudSavedView,
} from "../components/generic-crud-view";
import { useCrudViewModel } from "../hooks/useCrudViewModel";

let mockPathname = "/crm/opportunities";
const capturedTableProps: Array<Record<string, unknown>> = [];

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../table", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../table")>();
  const RealTanStackCrudTable = actual.TanStackCrudTable;
  return {
    ...actual,
    TanStackCrudTable: (props: Record<string, unknown>) => {
      capturedTableProps.push(props);
      return <RealTanStackCrudTable {...(props as any)} />;
    },
  };
});

function lookupKey(dict: Record<string, unknown>, key: string): string | undefined {
  let current: unknown = dict;
  for (const part of key.split(".")) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" ? current : undefined;
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr" as const,
    setLanguage: vi.fn(),
    t: (key: string, params?: Record<string, string | number>) => {
      const resolved = lookupKey(coreEn as unknown as Record<string, unknown>, key);
      const template =
        resolved ?? (typeof params?.defaultValue === "string" ? params.defaultValue : key);
      if (!params) return template;
      return template.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (match, doubleKey, singleKey) => {
        const paramKey = doubleKey ?? singleKey;
        return Object.prototype.hasOwnProperty.call(params, paramKey) &&
          params[paramKey] !== undefined
          ? String(params[paramKey])
          : match;
      });
    },
    registerBothLanguages: vi.fn(),
    markModuleLoaded: vi.fn(),
    isModuleLoaded: () => true,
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
    isSuperAdmin: true,
  }),
  PermissionGate: ({ children }: { children: unknown }) => children,
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
  usePermissions: () => ({
    has: () => true,
    hasAny: () => true,
    hasAll: () => true,
  }),
}));

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

interface DealRow {
  id: string;
  name: string;
  account: string;
  amount: number;
}

function makeViewModel(overrides: Record<string, unknown> = {}) {
  return {
    items: [
      { id: "opp-1", name: "Academy Expansion", account: "Riyadh Sports", amount: 450000 },
      { id: "opp-2", name: "Venue Booking Platform", account: "Arena Group", amount: 1200000 },
    ] as DealRow[],
    loading: false,
    error: null,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
    editingItem: null,
    selectedItems: [],
    pagination: { page: 1, pageSize: 25, itemsCount: 2, pagesCount: 1 },
    changePage: vi.fn(),
    changePageSize: vi.fn(),
    searchValue: "",
    handleSearchChange: vi.fn(),
    setIsCreateModalOpen: vi.fn(),
    setSelectedItems: vi.fn(),
    openEditModal: vi.fn(),
    closeEditModal: vi.fn(),
    openViewModal: vi.fn(),
    closeViewModal: vi.fn(),
    refresh: vi.fn(),
    refreshItems: vi.fn(),
    createItem: vi.fn(),
    updateItem: vi.fn(),
    ...overrides,
  };
}

describe("Wave A4 Unified Workbench Shell & Server-Sort Propagation", () => {
  beforeEach(() => {
    mockPathname = "/crm/opportunities";
    capturedTableProps.length = 0;
    vi.clearAllMocks();
  });

  it("supports initialSortBy, initialSortDirection, handleSortChange refetch on page 1, and clearSort() in useCrudViewModel", async () => {
    useAppStore.setState({ _hasHydrated: true });
    const getAll = vi.fn().mockResolvedValue({
      items: [{ id: "1", name: "Alpha" }],
      pagination: { itemsCount: 40, pageSize: 10, page: 1, pagesCount: 4 },
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () =>
        useCrudViewModel<{ id: string; name: string }>(
          ["deals", "sort-test"],
          { getAll },
          {
            initialPageSize: 10,
            initialSortBy: "createdAt",
            initialSortDirection: "desc",
          },
        ),
      { wrapper },
    );

    await waitFor(() => {
      expect(getAll).toHaveBeenCalledWith({
        page: 1,
        pageSize: 10,
        search: "",
        sortBy: "createdAt",
        sortDirection: "desc",
      });
    });
    expect(result.current.sortBy).toBe("createdAt");
    expect(result.current.sortDirection).toBe("desc");

    act(() => {
      result.current.changePage(3);
    });
    await waitFor(() => {
      expect(getAll).toHaveBeenLastCalledWith({
        page: 3,
        pageSize: 10,
        search: "",
        sortBy: "createdAt",
        sortDirection: "desc",
      });
    });

    act(() => {
      result.current.handleSortChange("amount", "asc");
    });
    await waitFor(() => {
      expect(getAll).toHaveBeenLastCalledWith({
        page: 1,
        pageSize: 10,
        search: "",
        sortBy: "amount",
        sortDirection: "asc",
      });
    });
    expect(result.current.page).toBe(1);
    expect(result.current.sortBy).toBe("amount");
    expect(result.current.sortDirection).toBe("asc");

    act(() => {
      result.current.clearSort();
    });
    await waitFor(() => {
      expect(getAll).toHaveBeenLastCalledWith({
        page: 1,
        pageSize: 10,
        search: "",
      });
    });
    expect(result.current.sortBy).toBeUndefined();
    expect(result.current.sortDirection).toBeUndefined();
  });

  it("automatically forwards server sort props to TanStackCrudTable unless clientSideSorting is true", () => {
    const handleSortChange = vi.fn();
    const vm = makeViewModel({
      sortBy: "name",
      sortDirection: "asc",
      handleSortChange,
    });

    const { rerender } = render(
      <GenericCrudView<DealRow>
        title="Opportunities"
        viewModel={vm as any}
        config={{
          titleKey: "Opportunities",
          subtitleKey: "Manage pipeline",
          columns: [
            { key: "name", label: "Opportunity", sortable: true },
            { key: "amount", label: "Value", sortable: true, numeric: true },
          ],
        }}
      />,
    );

    const amountHeader = screen.getByRole("columnheader", { name: /value/i });
    const nameHeader = screen.getByRole("columnheader", { name: /opportunity/i });
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");

    fireEvent.click(amountHeader);
    expect(handleSortChange).toHaveBeenCalledWith("amount", "asc");

    // When clientSideSorting is true, server sort forwarding is disabled
    handleSortChange.mockClear();
    rerender(
      <GenericCrudView<DealRow>
        title="Opportunities"
        viewModel={vm as any}
        config={{
          titleKey: "Opportunities",
          subtitleKey: "Manage pipeline",
          clientSideSorting: true,
          columns: [
            { key: "name", label: "Opportunity", sortable: true },
            { key: "amount", label: "Value", sortable: true, numeric: true },
          ],
        }}
      />,
    );

    const latestProps = capturedTableProps[capturedTableProps.length - 1];
    expect(latestProps.onSortChange).toBeUndefined();
    expect(latestProps.sortColumn).toBeUndefined();
    fireEvent.click(screen.getByRole("columnheader", { name: /value/i }));
    expect(handleSortChange).not.toHaveBeenCalled();
  });

  it("derives automatic stable tableId from pathname and entityName/title, and honors explicit config.tableId", () => {
    expect(
      resolveCrudTableId({
        pathname: "/crm/leads",
        entityName: "Lead",
        title: "Leads",
      }),
    ).toBe("/crm/leads:Lead");

    expect(
      resolveCrudTableId({
        pathname: "/crm/leads",
        title: "Leads",
      }),
    ).toBe("/crm/leads:Leads");

    expect(
      resolveCrudTableId({
        tableId: "custom-leads-grid",
        pathname: "/crm/leads",
        entityName: "Lead",
        title: "Leads",
      }),
    ).toBe("custom-leads-grid");

    const { rerender } = render(
      <GenericCrudView<DealRow>
        title="Opportunities"
        viewModel={makeViewModel() as any}
        config={{
          titleKey: "Opportunities",
          subtitleKey: "Pipeline",
          entityName: "Opportunity",
          columns: [{ key: "name", label: "Opportunity" }],
        }}
      />,
    );
    expect(capturedTableProps[capturedTableProps.length - 1].tableId).toBe(
      "/crm/opportunities:Opportunity",
    );

    rerender(
      <GenericCrudView<DealRow>
        title="Opportunities"
        viewModel={makeViewModel() as any}
        config={{
          titleKey: "Opportunities",
          subtitleKey: "Pipeline",
          tableId: "explicit-opps-table",
          columns: [{ key: "name", label: "Opportunity" }],
        }}
      />,
    );
    expect(capturedTableProps[capturedTableProps.length - 1].tableId).toBe("explicit-opps-table");
  });

  it("opens right-side Detail Inspector Drawer on row click without operational-split, forwards getRowHref, and wires More + lime Edit footer", async () => {
    const onRowClick = vi.fn();
    const onDuplicate = vi.fn();
    const openEditModal = vi.fn();
    const getRowHref = vi.fn((item: DealRow) => `/crm/opportunities/${item.id}`);

    render(
      <GenericCrudView<DealRow>
        title="Opportunities"
        viewModel={makeViewModel({ openEditModal }) as any}
        config={{
          titleKey: "Opportunities",
          subtitleKey: "Pipeline",
          columns: [
            { key: "name", label: "Opportunity" },
            { key: "account", label: "Account" },
          ],
          editFields: [{ name: "name", label: "Opportunity", type: "text" }],
          onRowClick,
          getRowHref,
          detailDrawerTitle: (item) => `${item.name} — Inspector`,
          detailDrawerSubtitle: (item) => `${item.account} · ${item.id}`,
          getActions: () => [
            {
              label: "View activity",
              icon: <Eye className="size-3.5" />,
              onClick: onDuplicate,
            },
          ],
          renderDetailDrawer: (item, helpers) => (
            <div data-testid="drawer-body-content">
              <div>Overview</div>
              <div>Account: {item.account}</div>
              <button type="button" onClick={helpers.close}>
                Dismiss inline
              </button>
            </div>
          ),
        }}
      />,
    );

    const latestProps = capturedTableProps[capturedTableProps.length - 1];
    const forwardedGetRowHref = latestProps.getRowHref as
      | ((item: DealRow) => string | null | undefined)
      | undefined;
    expect(typeof forwardedGetRowHref).toBe("function");
    expect(
      forwardedGetRowHref?.({
        id: "opp-2",
        name: "Venue Booking Platform",
        account: "Arena Group",
        amount: 25000,
      }),
    ).toBe("/crm/opportunities/opp-2");
    expect(getRowHref).toHaveBeenCalledWith(
      expect.objectContaining({ id: "opp-2", name: "Venue Booking Platform" }),
    );
    expect(typeof latestProps.onRowClick).toBe("function");

    const table = screen.getByRole("table");
    const row = within(table).getByText("Venue Booking Platform").closest("tr")!;
    fireEvent.click(row);

    expect(onRowClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: "opp-2", name: "Venue Booking Platform" }),
    );

    const drawer = await screen.findByTestId("crud-detail-drawer");
    expect(drawer).toBeInTheDocument();
    expect(drawer.className).toContain("w-full");
    expect(drawer.className).toContain("sm:max-w-lg");
    expect(within(drawer).getByText("Venue Booking Platform — Inspector")).toBeInTheDocument();
    expect(within(drawer).getByText("Arena Group · opp-2")).toBeInTheDocument();
    expect(within(drawer).getByTestId("drawer-body-content")).toBeInTheDocument();

    // More menu exposes row actions
    const moreBtn = within(drawer).getByTestId("crud-detail-drawer-more");
    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    const activityItem = await screen.findByRole("menuitem", { name: /View activity/i });
    fireEvent.click(activityItem);
    await waitFor(() => {
      expect(onDuplicate).toHaveBeenCalledWith(
        expect.objectContaining({ id: "opp-2", name: "Venue Booking Platform" }),
      );
    });

    // Bright Signal-Lime Edit button closes drawer and opens edit modal
    const editBtn = within(drawer).getByTestId("crud-detail-drawer-edit");
    expect(editBtn.className).toContain("bg-nx-accent-fill");
    fireEvent.click(editBtn);

    expect(openEditModal).toHaveBeenCalledWith(
      expect.objectContaining({ id: "opp-2", name: "Venue Booking Platform" }),
    );
    await waitFor(() => {
      expect(screen.queryByTestId("crud-detail-drawer")).not.toBeInTheDocument();
    });
  });

  it("supports defaultSummaryCollapsed, Summary v toggle on underline bar, mobile Saved Views bottom sheet, and Signal-Lime active view switcher", async () => {
    const onStatusTabChange = vi.fn();
    const onKpiCollapsedChange = vi.fn();
    const savedViews: CrudSavedView[] = [
      { id: "all", label: "All opportunities", count: 12, isDefault: true },
      { id: "mine", label: "My pipeline", count: 3 },
    ];

    render(
      <GenericCrudView<DealRow>
        title="Opportunities"
        viewModel={makeViewModel() as any}
        config={{
          titleKey: "Opportunities",
          subtitleKey: "Manage your sales pipeline and follow-ups.",
          columns: [{ key: "name", label: "Opportunity" }],
          integratedToolbar: true,
          kpiStyle: "compact",
          kpiCollapsible: true,
          defaultSummaryCollapsed: true,
          onKpiCollapsedChange,
          kpiCards: [
            { label: "Open value", value: "SAR 8.30M", icon: Coins },
            { label: "Open deals", value: 9, icon: Handshake },
            { label: "Weighted value", value: "SAR 5.03M", icon: BarChart3 },
            { label: "Won", value: "SAR 4.18M", icon: Target },
          ],
          statusTabs: [
            { key: "all", label: "All opportunities", count: 12 },
            { key: "mine", label: "My pipeline", count: 3 },
            { key: "open", label: "Open", count: 9 },
          ],
          activeStatusTab: "all",
          onStatusTabChange,
          statusTabsVariant: "underline",
          savedViews,
          activeSavedViewId: "all",
          viewModes: ["Table", "Kanban"],
        }}
      />,
    );

    // Starts collapsed when defaultSummaryCollapsed: true -> Summary v toggle lives on underline bar
    expect(screen.queryByTestId("kpi-compact-strip")).not.toBeInTheDocument();
    const summaryToggle = screen.getByTestId("crud-summary-toggle");
    expect(summaryToggle).toHaveAttribute("aria-expanded", "false");

    // Expand Summary strip into ultra-slim single-row inline strip
    fireEvent.click(summaryToggle);
    expect(onKpiCollapsedChange).toHaveBeenCalledWith(false);
    const strip = screen.getByTestId("kpi-compact-strip");
    expect(strip).toBeInTheDocument();
    expect(screen.getByText("SAR 8.30M")).toBeInTheDocument();
    expect(screen.queryByTestId("crud-summary-toggle")).not.toBeInTheDocument();

    // Collapse back via strip chevron
    fireEvent.click(screen.getByRole("button", { name: "Collapse key figures" }));
    expect(onKpiCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.queryByTestId("kpi-compact-strip")).not.toBeInTheDocument();
    expect(screen.getByTestId("crud-summary-toggle")).toBeInTheDocument();

    // Segmented View Switcher active highlight uses Signal-Lime wash + accent ink
    const tableViewBtn = screen.getByTestId("toggle-table-view");
    const kanbanViewBtn = screen.getByTestId("toggle-kanban-view");
    expect(tableViewBtn.className).toContain("bg-nx-accent-wash");
    expect(tableViewBtn.className).toContain("text-nx-accent");
    expect(kanbanViewBtn.className).not.toContain("bg-nx-accent-wash");

    // Mobile (< md) compact [All opportunities · 12 v] trigger + mobile [Table v] view trigger
    expect(screen.getByTestId("crud-mobile-view-trigger")).toBeInTheDocument();
    const mobileTrigger = screen.getByTestId("crud-status-mobile-trigger");
    expect(mobileTrigger).toHaveTextContent("All opportunities");
    expect(mobileTrigger).toHaveTextContent("· 12");

    fireEvent.click(mobileTrigger);
    const mobileSheet = await screen.findByTestId("crud-status-mobile-sheet");
    expect(mobileSheet).toBeInTheDocument();

    const mineOption = within(mobileSheet).getByTestId("crud-status-mobile-option-mine");
    fireEvent.click(mineOption);
    expect(onStatusTabChange).toHaveBeenCalledWith("mine");
    await waitFor(() => {
      expect(screen.queryByTestId("crud-status-mobile-sheet")).not.toBeInTheDocument();
    });
  });

  it("supports collapsible summaryContent, forwards filter/refresh/density props, and hides view-switcher labels < xl", () => {
    const refreshItems = vi.fn().mockResolvedValue(undefined);
    const onKpiCollapsedChange = vi.fn();

    const { rerender } = render(
      <GenericCrudView<DealRow>
        title="Receivables"
        viewModel={makeViewModel({ refreshItems }) as any}
        config={{
          tableId: "venue.money.receivables",
          titleKey: "Receivables",
          subtitleKey: "Invoices",
          integratedToolbar: true,
          enableDensityToggle: true,
          defaultSummaryCollapsed: true,
          onKpiCollapsedChange,
          summaryContent: <div data-testid="currency-summary-cards">GBP 4,250 · EUR 800</div>,
          toolbarFilters: (
            <button type="button" data-testid="filters-drawer-trigger">
              Filters
            </button>
          ),
          toolbarActiveFilterCount: 2,
          toolbarAppliedFilters: <span data-testid="active-filter-chip">Stage: Proposal</span>,
          statusTabsVariant: "underline",
          statusTabs: [
            { key: "all", label: "All", count: 21 },
            { key: "open", label: "Outstanding", count: 10 },
          ],
          activeStatusTab: "all",
          viewModes: ["Table", "Kanban"],
          columns: [{ key: "name", label: "Invoice #" }],
        }}
      />,
    );

    // Custom summaryContent starts collapsed under Summary v on underline bar
    expect(screen.queryByTestId("crud-summary-panel")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("crud-summary-toggle"));
    expect(onKpiCollapsedChange).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("crud-summary-panel")).toBeInTheDocument();
    expect(screen.getByTestId("currency-summary-cards")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("crud-summary-collapse"));
    expect(onKpiCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.queryByTestId("crud-summary-panel")).not.toBeInTheDocument();

    // Standalone desktop density button is absent; props forward cleanly to TanStackCrudTable
    expect(screen.queryByTestId("crud-density-toggle")).not.toBeInTheDocument();
    const latestProps = capturedTableProps[capturedTableProps.length - 1];
    expect(latestProps.enableDensityToggle).toBe(true);
    expect(latestProps.toolbarActiveFilterCount).toBe(2);
    expect(latestProps.toolbarFilters).toBeDefined();
    expect(latestProps.toolbarAppliedFilters).toBeDefined();
    expect(typeof latestProps.onRefresh).toBe("function");
    (latestProps.onRefresh as () => void)();
    expect(refreshItems).toHaveBeenCalledTimes(1);

    // View switcher labels use hidden xl:inline so < 1280px renders compact icon-only tabs
    const kanbanBtn = screen.getByTestId("toggle-kanban-view");
    expect(kanbanBtn).toHaveAttribute("aria-label", "Kanban");
    expect(kanbanBtn.querySelector("span")?.className).toContain("hidden");
    expect(kanbanBtn.querySelector("span")?.className).toContain("xl:inline");

    // Non-underline screens also render built-in collapsible summary header
    rerender(
      <GenericCrudView<DealRow>
        title="Tenants"
        viewModel={makeViewModel({ refreshItems }) as any}
        defaultSummaryCollapsed={true}
        summaryContent={<div data-testid="tenant-summary-metrics">12 Tenants</div>}
        config={{
          titleKey: "Tenants",
          subtitleKey: "Hierarchy",
          columns: [{ key: "name", label: "Tenant" }],
        }}
      />,
    );
    expect(screen.queryByTestId("tenant-summary-metrics")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("crud-summary-toggle"));
    expect(screen.getByTestId("tenant-summary-metrics")).toBeInTheDocument();
  });
});
