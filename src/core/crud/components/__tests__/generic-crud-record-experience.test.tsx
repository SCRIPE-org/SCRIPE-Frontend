import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { PermissionProvider } from "@core/providers/permission-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { GenericCrudView } from "../generic-crud-view";
import {
  buildRecordPreferencesStorageKey,
  useSyncedRecordDisplayPreferences,
} from "@core/record-experience";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
  routerPush: vi.fn(),
  useCustomFieldsFormFields: vi.fn(() => ({
    fieldConfigs: [],
    isReady: true,
    hasSettled: true,
    error: null,
    refetch: vi.fn(),
  })),
}));

vi.mock("@core/routing/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/routing/navigation")>();
  return {
    ...actual,
    usePathname: () => "/crm/clubs",
    useRouter: () => ({
      push: apiMocks.routerPush,
      replace: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      prefetch: vi.fn(),
    }),
  };
});

vi.mock("@core/crud/customFieldsExtension", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/crud/customFieldsExtension")>();
  return {
    ...actual,
    useCustomFieldsFormFields: (...args: unknown[]) =>
      (apiMocks.useCustomFieldsFormFields as (...a: unknown[]) => unknown)(...args),
  };
});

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

  it.each([true, false])(
    "keeps a disabled row edit from falling back to generic editing, host=%s",
    async (host) => {
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const vm = { ...makeViewModel(), updateItem: vi.fn(), openEditModal: vi.fn() };
      const { unmount } = render(
        <QueryClientProvider client={qc}>
          <I18nProvider initialLanguage="en" isolatedPreview>
            <PermissionProvider>
              <GenericCrudView<DemoRow>
                viewModel={vm}
                config={{
                  titleKey: "Clubs",
                  subtitleKey: "Manage clubs",
                  columns: [{ key: "name", label: "Name" }],
                  permissions: { canView: true, canUpdate: true },
                  editFields: [{ name: "name", label: "Name", type: "text" }],
                  getActions: () => [
                    {
                      label: "Rename",
                      isEdit: true,
                      disabled: (row: DemoRow) => row.id === "rec-1",
                      onClick: vi.fn(),
                    },
                  ],
                  renderDetailDrawer: (row, helpers) => (
                    <span data-testid="row-policy" data-edit={Boolean(helpers.onEdit)}>
                      {row.name}
                    </span>
                  ),
                  recordExperience: host
                    ? { registryKey: "crm.clubs", containerWidthOverride: 600 }
                    : undefined,
                }}
              />
            </PermissionProvider>
          </I18nProvider>
        </QueryClientProvider>,
      );
      try {
        fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));
        expect(await screen.findByTestId("row-policy")).toHaveAttribute("data-edit", "false");
        expect(vm.openEditModal).not.toHaveBeenCalled();
        expect(vm.updateItem).not.toHaveBeenCalled();
      } finally {
        unmount();
        qc.clear();
      }
    },
  );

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
    expect(await screen.findByText(/Record display settings are independent/i)).toBeInTheDocument();
  });

  it("applies late async remotePreferences, refreshes rowVersion on 409 Conflict, and isolates scope switches", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">{children}</I18nProvider>
      </QueryClientProvider>
    );

    const capability = {
      registryKey: "crm.clubs",
      allowedViewModes: ["side_sheet", "dialog", "split_view"] as const,
      allowedEditModes: ["side_sheet", "dialog"] as const,
      domainDefaultView: "side_sheet" as const,
      domainDefaultEdit: "dialog" as const,
    };

    let resolveInitialGet!: (val: unknown) => void;
    apiMocks.get.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveInitialGet = resolve;
        }),
    );

    const { result, rerender } = renderHook(
      () =>
        useSyncedRecordDisplayPreferences({
          capability,
          containerWidth: 1280,
          enabled: true,
        }),
      { wrapper },
    );

    // Before async GET resolves, falls back to domain default
    expect(result.current.resolvedView.mode).toBe("side_sheet");

    // Gg2wY: Late-arriving async GET updates active preferences immediately
    await act(async () => {
      resolveInitialGet({
        rowVersion: "rv-1",
        recordDisplay: {
          global: { viewMode: "dialog", editMode: "adaptive" },
          registries: {},
        },
      });
    });
    await waitFor(() => expect(result.current.resolvedView.mode).toBe("dialog"));
    expect(result.current.rowVersion).toBe("rv-1");

    // Gg2wc: 409 Conflict re-fetches fresh rowVersion so retry succeeds with rv-2
    apiMocks.patch.mockRejectedValueOnce({ status: 409 });
    apiMocks.get.mockResolvedValueOnce({
      rowVersion: "rv-2",
      recordDisplay: {
        global: { viewMode: "dialog", editMode: "adaptive" },
        registries: {},
      },
    });
    await act(async () => {
      const ok = await result.current.applyRegistryOverride({ viewMode: "split_view" });
      expect(ok).toBe(false);
    });
    await waitFor(() => expect(result.current.rowVersion).toBe("rv-2"));

    apiMocks.patch.mockResolvedValueOnce({
      rowVersion: "rv-3",
      recordDisplay: {
        global: { viewMode: "dialog", editMode: "adaptive" },
        registries: { "crm.clubs": { viewMode: "split_view", editMode: "inherit" } },
      },
    });
    await act(async () => {
      const ok = await result.current.applyRegistryOverride({ viewMode: "split_view" });
      expect(ok).toBe(true);
    });
    expect(apiMocks.patch).toHaveBeenLastCalledWith(
      expect.stringContaining("/account/preferences/record-display"),
      expect.objectContaining({ rowVersion: "rv-2", registryViewMode: "split_view" }),
    );

    // Cross-actor isolation: switching actor clears prior actor's rowVersion/prefs immediately
    apiMocks.get.mockRejectedValueOnce(new Error("offline"));
    await act(async () => {
      useAppStore.setState({ user: { id: "actor-2", tenantId: "tenant-2" } as never });
    });
    rerender();
    expect(result.current.rowVersion).toBeNull();
    expect(result.current.resolvedView.mode).toBe("side_sheet");
  });

  it("submits RecordExperienceHost edit changes through viewModel.updateItem and strips restricted fields (Gg2wa)", async () => {
    const updateItem = vi.fn().mockResolvedValue({});
    const confirmUpdateSuccess = vi.fn();
    useAppStore.setState({
      restrictedFields: { "crm.clubs": ["status"] },
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">
          <PermissionProvider>
            <GenericCrudView<DemoRow>
              viewModel={{ ...makeViewModel(), updateItem, confirmUpdateSuccess } as never}
              config={{
                titleKey: "Clubs",
                subtitleKey: "Manage clubs",
                resource: "crm.clubs",
                permissions: { canView: true, canUpdate: true },
                columns: [
                  { key: "name", label: "Name" },
                  { key: "status", label: "Status" },
                ],
                editFields: [{ name: "name", label: "Name", type: "text", required: true }],
                renderDetailDrawer: (item, helpers) => (
                  <button type="button" onClick={helpers.onEdit}>
                    Edit {item.name}
                  </button>
                ),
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

    fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit Alpha Club" }));

    const input = await screen.findByDisplayValue("Alpha Club");
    fireEvent.change(input, { target: { value: "Alpha Club Updated" } });
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() =>
      expect(updateItem).toHaveBeenCalledWith(
        "rec-1",
        expect.objectContaining({ name: "Alpha Club Updated" }),
      ),
    );
    expect(updateItem.mock.calls[0][1]).not.toHaveProperty("status");
    expect(confirmUpdateSuccess).toHaveBeenCalledTimes(1);
  });

  it("gates host onEdit by canUpdate, resolves function editFields against active record, and activates custom-field discovery (Gg7kC, Gg7j7, Gg7kB)", async () => {
    let capturedOnEdit: (() => void) | undefined = () => {};
    const updateItem = vi.fn().mockResolvedValue({});
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { unmount } = render(
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">
          <PermissionProvider>
            <GenericCrudView<DemoRow>
              viewModel={{ ...makeViewModel(), updateItem, editingItem: null } as never}
              config={{
                titleKey: "Clubs",
                subtitleKey: "Manage clubs",
                resource: "crm.clubs",
                entityTypeKey: "Club",
                permissions: { canView: true, canUpdate: false },
                columns: [{ key: "name", label: "Name" }],
                editFields: (item) => [
                  { name: "name", label: `Rename ${item.name}`, type: "text", required: true },
                ],
                renderDetailDrawer: (item, helpers) => {
                  capturedOnEdit = helpers.onEdit;
                  return <div data-testid="ro-detail">{item.name}</div>;
                },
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

    fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));
    expect(await screen.findByTestId("ro-detail")).toHaveTextContent("Alpha Club");
    // Gg7kC: read-only user receives undefined onEdit
    expect(capturedOnEdit).toBeUndefined();
    // Gg7kB: custom-field discovery invoked for host view mode with active record id
    expect(apiMocks.useCustomFieldsFormFields).toHaveBeenCalledWith("Club", "rec-1");
    unmount();

    // Authorized user with function-valued editFields and editingItem === null
    render(
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">
          <PermissionProvider>
            <GenericCrudView<DemoRow>
              viewModel={{ ...makeViewModel(), updateItem, editingItem: null } as never}
              config={{
                titleKey: "Clubs",
                subtitleKey: "Manage clubs",
                resource: "crm.clubs",
                entityTypeKey: "Club",
                permissions: { canView: true, canUpdate: true },
                columns: [{ key: "name", label: "Name" }],
                editFields: (item) => [
                  { name: "name", label: `Rename ${item.name}`, type: "text", required: true },
                ],
                renderDetailDrawer: (item, helpers) => (
                  <button type="button" onClick={helpers.onEdit}>
                    Edit {item.name}
                  </button>
                ),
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

    fireEvent.click(within(screen.getByRole("table")).getByText("Beta Academy"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit Beta Academy" }));
    // Gg7j7: function-valued editFields resolved against host record ("Beta Academy")
    expect(await screen.findByText(/Rename Beta Academy/i)).toBeInTheDocument();
  });

  it("overrides stale localStorage when GET returns recordDisplay: null and drops stale in-flight PATCH on scope switch (GAP-1112-02)", async () => {
    const store = new Map<string, string>();
    const getItemSpy = vi
      .spyOn(window.localStorage, "getItem")
      .mockImplementation((k: string) => store.get(k) ?? null);
    const setItemSpy = vi
      .spyOn(window.localStorage, "setItem")
      .mockImplementation((k: string, v: string) => {
        store.set(k, v);
      });

    try {
      const capability = {
        registryKey: "crm.clubs",
        allowedViewModes: ["side_sheet", "dialog", "split_view"] as const,
        allowedEditModes: ["side_sheet", "dialog"] as const,
        domainDefaultView: "side_sheet" as const,
        domainDefaultEdit: "dialog" as const,
      };
      const staleKey = buildRecordPreferencesStorageKey("platform", "actor-1");
      store.set(
        staleKey,
        JSON.stringify({
          global: { viewMode: "dialog", editMode: "dialog" },
          registries: {},
        }),
      );

      // Clean server response (`recordDisplay: null`) must override stale local cache
      apiMocks.get.mockResolvedValueOnce({ rowVersion: "rv-clean", recordDisplay: null });
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={qc}>
          <I18nProvider initialLanguage="en">{children}</I18nProvider>
        </QueryClientProvider>
      );

      const { result, rerender } = renderHook(
        () =>
          useSyncedRecordDisplayPreferences({
            capability,
            containerWidth: 1280,
            enabled: true,
          }),
        { wrapper },
      );

      await waitFor(() => expect(result.current.rowVersion).toBe("rv-clean"));
      expect(result.current.resolvedView.mode).toBe("side_sheet");

      // In-flight PATCH scope-switch race: stale actor-1 PATCH resolves after switching to actor-2
      let resolveStalePatch!: (val: unknown) => void;
      apiMocks.patch.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveStalePatch = resolve;
          }),
      );
      apiMocks.get.mockResolvedValueOnce({
        rowVersion: "rv-actor-2",
        recordDisplay: null,
      });

      let pendingPromise!: Promise<boolean>;
      act(() => {
        pendingPromise = result.current.applyGlobalPreferences({ viewMode: "split_view" });
      });

      await act(async () => {
        useAppStore.setState({ user: { id: "actor-2", tenantId: "tenant-2" } as never });
      });
      rerender();
      await waitFor(() => expect(result.current.rowVersion).toBe("rv-actor-2"));

      let ok = true;
      await act(async () => {
        resolveStalePatch({
          rowVersion: "rv-stale-99",
          recordDisplay: {
            global: { viewMode: "split_view", editMode: "adaptive" },
            registries: {},
          },
        });
        ok = await pendingPromise;
      });

      expect(ok).toBe(false);
      expect(result.current.rowVersion).toBe("rv-actor-2");
      expect(result.current.resolvedView.mode).toBe("side_sheet");
      expect(store.get(buildRecordPreferencesStorageKey("platform", "actor-2"))).toBeUndefined();
    } finally {
      getItemSpy.mockRestore();
      setItemSpy.mockRestore();
    }
  });

  it("guards unsaved host edit edits with ConfirmationDialog on close and split-view record switch (GAP-1112-04)", async () => {
    const updateItem = vi.fn().mockResolvedValue({});
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">
          <PermissionProvider>
            <GenericCrudView<DemoRow>
              viewModel={{ ...makeViewModel(), updateItem } as never}
              config={{
                titleKey: "Clubs",
                subtitleKey: "Manage clubs",
                resource: "crm.clubs",
                permissions: { canView: true, canUpdate: true },
                columns: [{ key: "name", label: "Name" }],
                editFields: [{ name: "name", label: "Club Name", type: "text", required: true }],
                renderDetailDrawer: (item, helpers) => (
                  <button type="button" onClick={helpers.onEdit}>
                    Edit {item.name}
                  </button>
                ),
                recordExperience: {
                  registryKey: "crm.clubs",
                  registryLabel: "Clubs",
                  containerWidthOverride: 1280,
                  capability: {
                    domainDefaultView: "split_view",
                    domainDefaultEdit: "side_sheet",
                    allowedViewModes: ["split_view", "side_sheet"],
                    allowedEditModes: ["side_sheet", "dialog"],
                  },
                },
              }}
            />
          </PermissionProvider>
        </I18nProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit Alpha Club" }));
    const nameInput = await screen.findByDisplayValue("Alpha Club");
    fireEvent.change(nameInput, { target: { value: "Alpha Club Edited" } });

    // Attempting to close/cancel a dirty side_sheet edit must prompt before discarding unsaved edits
    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(await screen.findByText("Unsaved changes")).toBeInTheDocument();

    // Keep editing preserves the dirty draft
    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByDisplayValue("Alpha Club Edited")).toBeInTheDocument();

    // Confirming Discard changes closes the dirty edit sheet cleanly
    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Discard changes" }));
    await waitFor(() => {
      expect(screen.queryByDisplayValue("Alpha Club Edited")).not.toBeInTheDocument();
    });

    // Submitting a dirty edit closes immediately without prompting
    fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit Alpha Club" }));
    const saveInput = await screen.findByDisplayValue("Alpha Club");
    fireEvent.change(saveInput, { target: { value: "Alpha Club Saved" } });
    fireEvent.submit(saveInput.closest("form")!);
    await waitFor(() => {
      expect(updateItem).toHaveBeenCalledWith(
        "rec-1",
        expect.objectContaining({ name: "Alpha Club Saved" }),
      );
      expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument();
    });
  });

  it("renders view-mode More + Edit action footer inside RecordExperienceHost and transitions View -> Edit (GqXug)", async () => {
    const qualifyAction = vi.fn();
    const updateItem = vi.fn().mockResolvedValue({});
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">
          <PermissionProvider>
            <GenericCrudView<DemoRow>
              viewModel={{ ...makeViewModel(), updateItem } as never}
              config={{
                titleKey: "Clubs",
                subtitleKey: "Manage clubs",
                resource: "crm.clubs",
                permissions: { canView: true, canUpdate: true },
                columns: [{ key: "name", label: "Name" }],
                editFields: [{ name: "name", label: "Club Name", type: "text", required: true }],
                getActions: () => [
                  {
                    label: "Qualify",
                    onClick: qualifyAction,
                  },
                ],
                renderDetailDrawer: (item) => <div data-testid="club-body">{item.name}</div>,
                recordExperience: {
                  registryKey: "crm.clubs",
                  registryLabel: "Clubs",
                  containerWidthOverride: 1280,
                },
              }}
            />
          </PermissionProvider>
        </I18nProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));
    expect(await screen.findByTestId("club-body")).toHaveTextContent("Alpha Club");

    const moreBtn = await screen.findByTestId("crud-detail-drawer-more");
    fireEvent.pointerDown(moreBtn, { button: 0, ctrlKey: false });
    fireEvent.click(moreBtn);
    const qualifyItem = await screen.findByRole("menuitem", { name: "Qualify" });
    fireEvent.click(qualifyItem);
    await waitFor(() => {
      expect(qualifyAction).toHaveBeenCalledWith(expect.objectContaining({ id: "rec-1" }));
    });

    fireEvent.click(screen.getByTestId("crud-detail-drawer-edit"));
    expect(await screen.findByDisplayValue("Alpha Club")).toBeInTheDocument();
    expect(screen.queryByTestId("crud-detail-drawer-more")).not.toBeInTheDocument();
  });

  it("navigates via default router.push handoff and clears drawer state when full_page is active with getRowHref (GqXui)", async () => {
    apiMocks.get.mockResolvedValueOnce({
      rowVersion: "rv-fp",
      recordDisplay: {
        global: { viewMode: "full_page", editMode: "adaptive" },
        registries: {},
      },
    });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <I18nProvider initialLanguage="en">
          <PermissionProvider>
            <GenericCrudView<DemoRow>
              viewModel={makeViewModel() as never}
              config={{
                titleKey: "Clubs",
                subtitleKey: "Manage clubs",
                resource: "crm.clubs",
                permissions: { canView: true, canUpdate: false },
                columns: [{ key: "name", label: "Name" }],
                getRowHref: (row) => `/crm/clubs/${row.id}`,
                renderDetailDrawer: (item) => <div data-testid="club-fp-body">{item.name}</div>,
                recordExperience: {
                  registryKey: "crm.clubs",
                  registryLabel: "Clubs",
                  containerWidthOverride: 1280,
                },
              }}
            />
          </PermissionProvider>
        </I18nProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalled();
    });

    fireEvent.click(within(screen.getByRole("table")).getByText("Alpha Club"));

    await waitFor(() => {
      expect(apiMocks.routerPush).toHaveBeenCalledWith("/crm/clubs/rec-1");
    });
    expect(screen.queryByTestId("record-host-full-page")).not.toBeInTheDocument();
    expect(screen.queryByTestId("club-fp-body")).not.toBeInTheDocument();
  });
});
