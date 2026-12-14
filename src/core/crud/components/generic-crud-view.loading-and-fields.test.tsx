import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { GenericCrudView } from "./generic-crud-view";
import {
  registerCustomFieldsExtension,
  type CustomFieldsExtensionApi,
} from "@core/crud/customFieldsExtension";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/leads",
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

function makeViewModel(overrides: Record<string, unknown> = {}) {
  return {
    items: [],
    loading: false,
    error: null,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
    editingItem: null,
    viewItem: null,
    selectedItems: [],
    pagination: {},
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

describe("GenericCrudView loading containment, lazy custom fields, and row labels", () => {
  afterEach(() => {
    cleanup();
    registerCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([]),
      saveValues: vi.fn().mockResolvedValue(undefined),
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
    });
    vi.clearAllMocks();
  });

  it("bypasses full-screen LoadingSpinner when customHeaderContent is provided (unblocking /data-exchange)", () => {
    const vm = makeViewModel({ loading: true, items: [] });

    render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Data Exchange",
          subtitleKey: "Data Exchange Subtitle",
          columns: [{ key: "name", label: "Entity" }],
          customHeaderContent: <div data-testid="exchange-header-tabs">Catalog | Jobs</div>,
        }}
      />,
    );

    expect(screen.getByTestId("exchange-header-tabs")).toBeInTheDocument();
  });

  it("defers useCustomFieldsFormFields fetches while Create/Edit/View modals are closed", async () => {
    const getFormFields = vi.fn().mockResolvedValue([]);
    const fake: CustomFieldsExtensionApi = {
      getFormFields,
      saveValues: vi.fn().mockResolvedValue(undefined),
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
    };
    registerCustomFieldsExtension(fake);

    const { rerender } = render(
      <GenericCrudView
        viewModel={makeViewModel()}
        config={{
          titleKey: "Leads",
          subtitleKey: "Leads Subtitle",
          entityTypeKey: "crm.lead",
          columns: [{ key: "name", label: "Name" }],
        }}
      />,
    );

    expect(getFormFields).not.toHaveBeenCalled();

    rerender(
      <GenericCrudView
        viewModel={makeViewModel({ isCreateModalOpen: true })}
        config={{
          titleKey: "Leads",
          subtitleKey: "Leads Subtitle",
          entityTypeKey: "crm.lead",
          columns: [{ key: "name", label: "Name" }],
        }}
      />,
    );

    await waitFor(() => expect(getFormFields).toHaveBeenCalledTimes(1));
  });

  it("forwards config.getItemDisplayName so selection checkboxes announce readable names instead of encrypted IDs", () => {
    const vm = makeViewModel({
      items: [{ id: "enc_id_9a8f", displayName: "Ada Lovelace" }],
    });

    render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Admins",
          subtitleKey: "Admins Subtitle",
          enableBulkActions: true,
          getItemDisplayName: (item: any) => item.displayName,
          columns: [{ key: "displayName", label: "Name" }],
        }}
      />,
    );

    const checkboxes = screen.getAllByRole("checkbox", { name: "Select row Ada Lovelace" });
    expect(checkboxes.length).toBeGreaterThan(0);
    expect(screen.queryByRole("checkbox", { name: "Select row enc_id_9a8f" })).toBeNull();
  });
});
