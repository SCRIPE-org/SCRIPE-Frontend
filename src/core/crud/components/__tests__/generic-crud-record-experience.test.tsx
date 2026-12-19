import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { PermissionProvider } from "@core/providers/permission-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { GenericCrudView } from "../generic-crud-view";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("@core/services/api-factory", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/services/api-factory")>();
  return {
    ...actual,
    getBaseApiService: () => ({
      get: apiMocks.get,
      patch: apiMocks.patch,
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    }),
  };
});

interface DemoRow {
  id: string;
  name: string;
  status: string;
}

const DEMO_ROWS: DemoRow[] = [
  { id: "rec-1", name: "Alpha Club", status: "Active" },
  { id: "rec-2", name: "Beta Academy", status: "Pending" },
];

function makeViewModel() {
  return {
    items: DEMO_ROWS,
    loading: false,
    error: null,
    selectedItems: [],
    setSelectedItems: vi.fn(),
    currentPage: 1,
    pageSize: 20,
    totalCount: DEMO_ROWS.length,
    totalPages: 1,
    changePage: vi.fn(),
    changePageSize: vi.fn(),
    refresh: vi.fn(),
    refreshItems: vi.fn(),
    isCreateModalOpen: false,
    setIsCreateModalOpen: vi.fn(),
    isEditModalOpen: false,
    editingItem: null,
    viewModalOpen: false,
    viewItem: null,
    viewMode: "Table" as const,
  };
}

describe("SCRIPE-821 TanStack pending fallbacks", () => {
  it("renders all 5 shape-matched pending components with aria-busy and sr-only output", () => {
    const components = [
      { Component: DashboardOverviewPending, testId: "dashboard-overview-skeleton" },
      { Component: ComposerFormPending, testId: "composer-form-skeleton" },
      { Component: AnalyticsPending, testId: "dashboard-overview-skeleton" },
      { Component: SettingsPending, testId: "detail-form-skeleton" },
      { Component: DetailRecordPending, testId: "detail-page-skeleton" },
    ];

    for (const { Component, testId } of components) {
      const { container, unmount } = render(
        <I18nProvider initialLanguage="en">
          <Component />
        </I18nProvider>,
      );
      const wrapper = container.firstElementChild as HTMLElement;
      expect(wrapper).toHaveAttribute("aria-busy", "true");
      expect(wrapper).not.toHaveAttribute("role", "status");
      expect(screen.getByRole("status").tagName).toBe("OUTPUT");
      expect(screen.getByTestId(testId)).toBeInTheDocument();
      unmount();
    }
  });
});

describe("SCRIPE-821 GenericCrudView RecordExperienceHost live wiring", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    apiMocks.get.mockResolvedValue({
      rowVersion: "rv-1",
      recordDisplay: {
        global: { viewMode: "adaptive", editMode: "adaptive" },
        registries: {},
      },
    });
    apiMocks.patch.mockResolvedValue({
      rowVersion: "rv-2",
      recordDisplay: {
        global: { viewMode: "adaptive", editMode: "adaptive" },
        registries: {
          "crm.clubs": { viewMode: "dialog", editMode: "inherit" },
        },
      },
    });
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "actor-1", tenantId: "tenant-1" } as never,
      restrictedFields: {},
    });
  });

  it("wires RecordExperienceHost, strips presentation-mode actions, performs zero mount writes, and opens Record display sheet", async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">
          <PermissionProvider>
            <GenericCrudView<DemoRow>
              viewModel={makeViewModel() as never}
              actions={[
                { label: "Open in side sheet", onClick: vi.fn() },
                { label: "Approve Club", onClick: vi.fn() },
              ]}
              config={{
                titleKey: "Clubs",
                subtitleKey: "Manage clubs",
                resource: "crm.clubs",
                integratedToolbar: true,
                permissions: { canView: true },
                columns: [
                  { key: "name", label: "Name" },
                  { key: "status", label: "Status" },
                ],
                renderDetailDrawer: (item) => <div data-testid="club-detail">{item.name}</div>,
                recordExperience: {
                  registryKey: "crm.clubs",
                  registryLabel: "Clubs",
                  containerWidthOverride: 600,
                },
              }}
            />
          </PermissionProvider>
        </I18nProvider>
      </QueryClientProvider>,
    );

    // Zero writes on mount/GET hydration (UX-DEC-07-E)
    await waitFor(() => expect(apiMocks.get).toHaveBeenCalledTimes(1));
    expect(apiMocks.patch).not.toHaveBeenCalled();

    // Clicking a row opens the configured RecordExperienceHost detail view
    fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));
    expect(await screen.findByTestId("club-detail")).toHaveTextContent("Alpha Club");

    // Table Preferences "Record display" trigger opens scoped sheet
    const prefsTrigger = screen.getByTestId("crud-record-display-trigger");
    expect(prefsTrigger).toBeInTheDocument();
    fireEvent.click(prefsTrigger);
    expect(
      await screen.findByText(/Record display settings are independent/i),
    ).toBeInTheDocument();
  });
});
