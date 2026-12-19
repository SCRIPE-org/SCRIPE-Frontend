import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { GenericCrudView } from "./generic-crud-view";
import {
  registerCustomFieldsExtension,
  type CustomFieldsExtensionApi,
} from "@core/crud/customFieldsExtension";

vi.mock("@core/routing/navigation", () => ({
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

  it("blocks Create submission while custom-field discovery is pending/failed and recovers on retry", async () => {
    let rejectFirst!: (err: Error) => void;
    const getFormFields = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, rej) => {
            rejectFirst = rej;
          }),
      )
      .mockResolvedValue([
        {
          name: "__cf__licenseCode",
          label: "License Code",
          type: "text",
          required: true,
          section: "Custom Fields",
        },
      ]);
    const saveValues = vi.fn().mockResolvedValue(undefined);
    registerCustomFieldsExtension({
      getFormFields,
      saveValues,
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
    });

    const createItem = vi.fn().mockResolvedValue({ id: "lead-new-1" });
    const vm = makeViewModel({ isCreateModalOpen: true, createItem });

    render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Leads",
          subtitleKey: "Leads Subtitle",
          entityTypeKey: "crm.lead",
          columns: [{ key: "name", label: "Name" }],
          createFields: [{ name: "name", label: "Name", type: "text" }],
        }}
      />,
    );

    // Pending initial discovery: Save cannot fire before required custom fields arrive and exposes role=status
    expect(within(screen.getByRole("dialog")).getByRole("status")).toHaveTextContent("Loading...");
    expect(screen.queryByText("common.save")).toBeNull();
    expect(createItem).not.toHaveBeenCalled();

    // Failed discovery: shows recoverable Retry UI and still blocks creation
    rejectFirst(new Error("Custom field definitions offline"));
    await waitFor(() =>
      expect(screen.getByText("Custom field definitions offline")).toBeInTheDocument(),
    );
    expect(screen.queryByText("common.save")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    const licenseInput = await screen.findByLabelText(/License Code/i);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Club Alpha" } });
    fireEvent.change(licenseInput, { target: { value: "LIC-99" } });
    fireEvent.click(screen.getByText("common.save"));

    await waitFor(() => expect(createItem).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(saveValues).toHaveBeenCalledWith("crm.lead", "lead-new-1", { licenseCode: "LIC-99" }),
    );
  });

  it("clears previous Edit record custom-field defaults before initializing next edited record", async () => {
    const getFormFields = vi.fn(async (_entityKey: string, ownerId?: string) => [
      {
        name: "__cf__badgeCode",
        label: "Badge Code",
        type: "text" as const,
        defaultValue: ownerId === "rec-a" ? "Alpha" : "Beta",
        section: "Custom Fields",
      },
    ]);
    const saveValues = vi.fn().mockResolvedValue(undefined);
    registerCustomFieldsExtension({
      getFormFields,
      saveValues,
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
    });

    const updateItem = vi.fn().mockResolvedValue({});
    const config = {
      titleKey: "Leads",
      subtitleKey: "Leads Subtitle",
      entityTypeKey: "crm.lead",
      columns: [{ key: "name", label: "Name" }],
      createFields: [{ name: "name", label: "Name", type: "text" as const }],
    };

    const { rerender } = render(
      <GenericCrudView
        viewModel={makeViewModel({
          isEditModalOpen: true,
          editingItem: { id: "rec-a", name: "Record A" },
          updateItem,
        })}
        config={config}
      />,
    );

    const badgeInputA = (await screen.findByLabelText("Badge Code")) as HTMLInputElement;
    expect(badgeInputA.value).toBe("Alpha");

    // Close Edit modal
    rerender(
      <GenericCrudView
        viewModel={makeViewModel({
          isEditModalOpen: false,
          editingItem: null,
          updateItem,
        })}
        config={config}
      />,
    );

    // Open Edit modal on Record B
    rerender(
      <GenericCrudView
        viewModel={makeViewModel({
          isEditModalOpen: true,
          editingItem: { id: "rec-b", name: "Record B" },
          updateItem,
        })}
        config={config}
      />,
    );

    const badgeInputB = (await screen.findByLabelText("Badge Code")) as HTMLInputElement;
    expect(badgeInputB.value).toBe("Beta");

    fireEvent.click(screen.getByText("common.save"));
    await waitFor(() =>
      expect(updateItem).toHaveBeenCalledWith(
        "rec-b",
        expect.objectContaining({ name: "Record B" }),
      ),
    );
    await waitFor(() =>
      expect(saveValues).toHaveBeenCalledWith("crm.lead", "rec-b", { badgeCode: "Beta" }),
    );
  });

  it("keeps View base record visible during custom-field discovery pending/error, recovers on retry, and hides status on empty success", async () => {
    let rejectFirst!: (err: Error) => void;
    const getFormFields = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((_, rej) => {
            rejectFirst = rej;
          }),
      )
      .mockResolvedValueOnce([]);
    registerCustomFieldsExtension({
      getFormFields,
      saveValues: vi.fn().mockResolvedValue(undefined),
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
    });

    const vm = makeViewModel({
      viewModalOpen: true,
      viewItem: { id: "rec-view-1", name: "Club Horizon" },
    });

    render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Leads",
          subtitleKey: "Leads Subtitle",
          entityTypeKey: "crm.lead",
          columns: [{ key: "name", label: "Name" }],
          createFields: [{ name: "name", label: "Name", type: "text" }],
        }}
      />,
    );

    // Base record remains visible with accessible status while custom fields load
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Club Horizon");
    expect(within(screen.getByRole("dialog")).getByRole("status")).toHaveTextContent("Loading...");

    // Failed discovery surfaces recoverable Retry without hiding base record fields
    rejectFirst(new Error("View fields unavailable"));
    await waitFor(() => expect(screen.getByText("View fields unavailable")).toBeInTheDocument());
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Club Horizon");

    // Retry resolves with empty custom fields -> both loading and error vanish cleanly
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    await waitFor(() => expect(screen.queryByText("View fields unavailable")).toBeNull());
    expect(within(screen.getByRole("dialog")).queryByRole("status")).toBeNull();
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Club Horizon");
  });

  it("preserves customTableProps.getItemDisplayName when config.getItemDisplayName is omitted", () => {
    const vm = makeViewModel({
      items: [{ id: "enc_id_77c", customLabel: "Al Ahly Club" }],
    });

    render(
      <GenericCrudView
        viewModel={vm}
        config={{
          titleKey: "Teams",
          subtitleKey: "Teams Subtitle",
          enableBulkActions: true,
          columns: [{ key: "customLabel", label: "Team" }],
          customTableProps: {
            getItemDisplayName: (item: any) => item.customLabel,
          },
        }}
      />,
    );

    const checkboxes = screen.getAllByRole("checkbox", { name: "Select row Al Ahly Club" });
    expect(checkboxes.length).toBeGreaterThan(0);
    expect(screen.queryByRole("checkbox", { name: "Select row enc_id_77c" })).toBeNull();
  });
});
