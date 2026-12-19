import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { GenericCrudView } from "./generic-crud-view";
import { Skeleton } from "@core/ui/skeleton";
import { LoadingRegion } from "@core/ui/loading-region";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/deals",
  useSearchParams: () => new URLSearchParams(),
}));

const permissionMock = {
  permissions: [],
  hasPermission: () => true,
  hasAnyPermission: () => true,
  hasAllPermissions: () => true,
  canAccessPage: () => true,
  roleNames: [],
  isSuperAdmin: true,
};

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => permissionMock,
  PermissionGate: ({ children }: { children: unknown }) => children,
}));

vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => permissionMock,
}));

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

interface DealItem {
  id: string;
  name: string;
  status: string;
  dueDate: string;
}

function makeViewModel(overrides: Record<string, unknown> = {}) {
  return {
    items: [] as DealItem[],
    loading: false,
    error: null,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
    editingItem: null,
    viewItem: null,
    selectedItems: [],
    pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
    changePage: vi.fn(),
    changePageSize: vi.fn(),
    searchValue: "",
    handleSearchChange: vi.fn(),
    setIsCreateModalOpen: vi.fn(),
    setSelectedItems: vi.fn(),
    refresh: vi.fn(),
    refreshItems: vi.fn(),
    createItem: vi.fn(),
    updateItem: vi.fn(),
    closeEditModal: vi.fn(),
    closeViewModal: vi.fn(),
    ...overrides,
  };
}

const COLUMNS = [
  { key: "name", label: "Deal" },
  { key: "status", label: "Status" },
  { key: "dueDate", label: "Due Date" },
];

const KANBAN_CONFIG = {
  groupByField: "status" as const,
  stages: [
    { stageKey: "open", label: "Open" },
    { stageKey: "won", label: "Won" },
  ],
};

describe("GenericCrudView 5-mode canonical skeleton & zero-fabrication integration", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-reduced-motion");
    cleanup();
    vi.clearAllMocks();
  });

  it("renders TableSkeleton and suppresses fabricated 0s across KPIs, status tabs, and footer on initial Table load", () => {
    const vm = makeViewModel({ loading: true, items: [] });

    const { container } = render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Pipeline Deals",
          subtitleKey: "Track active opportunities",
          defaultView: "Table",
          viewModes: ["Table", "Kanban", "CardGrid", "Calendar", "SplitPane"],
          columns: COLUMNS,
          kpiCards: [
            { label: "Total Deals", value: 0 },
            { label: "Open Value", value: 0 },
          ],
          kpiStyle: "compact",
          statusTabs: [
            { key: "all", label: "All", count: 0 },
            { key: "open", label: "Open", count: 0 },
          ],
          activeStatusTab: "all",
          onStatusTabChange: vi.fn(),
        }}
      />,
    );

    // Header remains mounted without being hijacked by a full-page spinner
    expect(screen.getByRole("heading", { name: "Pipeline Deals" })).toBeInTheDocument();
    expect(container.querySelectorAll(".animate-spin")).toHaveLength(0);

    // Real table headers + KPI compact strip labels remain mounted, with Skeleton bodies and 0 fabricated "0" figures
    expect(screen.getByRole("columnheader", { name: "Deal" })).toBeInTheDocument();
    const tableBody = screen.getByRole("table").querySelector("tbody");
    expect(tableBody?.querySelectorAll("tr")).toHaveLength(5);
    const kpiStrip = screen.getByTestId("kpi-compact-strip");
    expect(within(kpiStrip).getByText("Total Deals")).toBeInTheDocument();
    expect(within(kpiStrip).queryByText("0")).toBeNull();

    // Zero fabricated "0" values in status tabs or footer pagination ("0–0 of 0")
    const tablist = screen.getByRole("tablist");
    expect(within(tablist).queryByText("0")).toBeNull();
    expect(screen.queryByText(/0[–-]0 of 0/)).toBeNull();
    expect(screen.queryByText(/No data available/i)).toBeNull();
  });

  it("suppresses fabricated 0s on savedViews underline tabs and replaces custom ReactNode KPIs with KpiRowSkeleton during initial load", () => {
    const vm = makeViewModel({ loading: true, items: [] });

    render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Pipeline Deals",
          subtitleKey: "Track active opportunities",
          defaultView: "Table",
          columns: COLUMNS,
          kpiCards: <div data-testid="custom-kpi-node">Custom KPI 0</div>,
          statusTabsVariant: "underline",
          savedViews: [
            { id: "v-all", label: "All Deals", count: 0 },
            { id: "v-hot", label: "Hot Leads", count: 0 },
          ],
          activeSavedViewId: "v-all",
          onSavedViewChange: vi.fn(),
        }}
      />,
    );

    const tablist = screen.getByRole("tablist");
    expect(within(tablist).queryByText("0")).toBeNull();
    expect(screen.getByTestId("kpi-row-skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("custom-kpi-node")).toBeNull();
    const tableBody = screen.getByRole("table").querySelector("tbody");
    expect(tableBody?.querySelectorAll("tr")).toHaveLength(5);
  });

  it("renders KanbanSkeleton during initial Kanban load with zero '0 deals' or 'Drop here' premature states", () => {
    const vm = makeViewModel({ loading: true, items: [] });

    const { container } = render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Pipeline Deals",
          subtitleKey: "Kanban pipeline",
          defaultView: "Kanban",
          viewModes: ["Table", "Kanban"],
          columns: COLUMNS,
          workflowKanbanConfig: KANBAN_CONFIG,
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Pipeline Deals" })).toBeInTheDocument();
    expect(container.querySelectorAll(".animate-spin")).toHaveLength(0);
    expect(screen.getByTestId("kanban-skeleton")).toBeInTheDocument();
    expect(screen.queryByText(/0 deals/i)).toBeNull();
    expect(screen.queryByText(/Drop here/i)).toBeNull();
  });

  it("renders CardGridSkeleton inside LoadingRegion on initial CardGrid load", () => {
    const vm = makeViewModel({ loading: true, items: [] });

    const { container } = render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Pipeline Deals",
          subtitleKey: "Cards",
          defaultView: "CardGrid",
          viewModes: ["Table", "CardGrid"],
          columns: COLUMNS,
        }}
      />,
    );

    expect(screen.getByTestId("crud-card-grid-loading")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByTestId("card-grid-skeleton")).toBeInTheDocument();
    expect(container.querySelectorAll(".animate-spin")).toHaveLength(0);
    expect(screen.queryByText(/No data available/i)).toBeNull();
  });

  it.each(["agenda-cards", "month-grid"] as const)(
    "renders CalendarSkeleton for %s layout on initial Calendar load without premature empty copy",
    (calendarLayout) => {
      const vm = makeViewModel({ loading: true, items: [] });

      const { container } = render(
        <GenericCrudView
          viewModel={vm}
          config={{
            titleKey: "Pipeline Deals",
            subtitleKey: "Calendar schedule",
            defaultView: "Calendar",
            viewModes: ["Table", "Calendar"],
            calendarLayout,
            calendarDateField: "dueDate",
            columns: COLUMNS,
          }}
        />,
      );

      expect(screen.getByTestId("calendar-skeleton")).toBeInTheDocument();
      expect(container.querySelectorAll(".animate-spin")).toHaveLength(0);
      expect(screen.queryByText(/No data available/i)).toBeNull();
    },
  );

  it("renders SplitPaneSkeleton inside LoadingRegion on initial SplitPane load", () => {
    const vm = makeViewModel({ loading: true, items: [] });

    const { container } = render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Pipeline Deals",
          subtitleKey: "Split view",
          defaultView: "SplitPane",
          viewModes: ["Table", "SplitPane"],
          columns: COLUMNS,
        }}
      />,
    );

    expect(screen.getByTestId("crud-split-pane-loading")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByTestId("split-pane-skeleton")).toBeInTheDocument();
    expect(container.querySelectorAll(".animate-spin")).toHaveLength(0);
    expect(screen.queryByText(/No data available/i)).toBeNull();
  });

  it("preserves existing rows behind a non-destructive background-refresh hairline and transitions cleanly to confirmed empty", () => {
    const items: DealItem[] = [
      { id: "deal-1", name: "Club Alpha Sponsorship", status: "open", dueDate: "2026-12-18" },
    ];
    const config = {
      titleKey: "Pipeline Deals",
      subtitleKey: "Track active opportunities",
      defaultView: "Table" as const,
      columns: COLUMNS,
    };

    const { rerender } = render(
      <GenericCrudView
        viewModel={makeViewModel({
          loading: true,
          items,
          pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
        })}
        config={config}
      />,
    );

    // Background refresh keeps real rows mounted (table + mobile cards) and shows non-blocking hairline
    expect(screen.getAllByText("Club Alpha Sponsorship").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId("background-refresh-hairline")).toBeInTheDocument();
    expect(screen.getByText("Refreshing...")).toBeInTheDocument();

    // Confirmed empty transitions cleanly with zero hairline and real empty copy
    rerender(
      <GenericCrudView viewModel={makeViewModel({ loading: false, items: [] })} config={config} />,
    );
    expect(screen.queryByTestId("background-refresh-hairline")).toBeNull();
    expect(screen.getAllByText(/No data available/i).length).toBeGreaterThanOrEqual(1);
  });

  it("keeps persistent output live region across loading transitions and honors html[data-reduced-motion=true]", () => {
    document.documentElement.setAttribute("data-reduced-motion", "true");

    const { rerender } = render(
      <LoadingRegion loading={true} testId="crud-live-region">
        <Skeleton data-testid="motion-aware-skeleton" shape="text" className="w-32" />
      </LoadingRegion>,
    );

    const skeleton = screen.getByTestId("motion-aware-skeleton");
    expect(skeleton.className).toContain("[html[data-reduced-motion='true']_&]:animate-none");

    const region = screen.getByTestId("crud-live-region");
    const liveStatus = within(region).getByRole("status");
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(liveStatus).toHaveTextContent(/Loading/i);

    rerender(
      <LoadingRegion loading={false} testId="crud-live-region">
        <div>Ready content</div>
      </LoadingRegion>,
    );

    expect(screen.getByTestId("crud-live-region")).not.toHaveAttribute("aria-busy", "true");
    expect(
      within(screen.getByTestId("crud-live-region")).getByRole("status"),
    ).toBeEmptyDOMElement();
  });
});
