import React from "react";
import { describe, it, expect, vi } from "vitest";
import { act, render, screen, fireEvent, waitFor, within, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { GenericCrudView } from "./generic-crud-view";
import { CrudSplitPaneSection } from "../views/CrudSplitPaneSection";
import { getActiveToasts, toast as sileoToast } from "@core/ui/sileo-toast";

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

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

interface FacilityRow {
  id: string;
  name: string;
  capacity?: number;
}

function makeViewModel(overrides: Record<string, unknown> = {}) {
  return {
    items: [
      { id: "1", name: "Pitch A", capacity: 22 },
      { id: "2", name: "Pitch B", capacity: 14 },
    ],
    loading: false,
    error: null,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
    editingItem: null,
    selectedItems: [],
    pagination: { page: 1, pageSize: 10, total: 2, totalPages: 1 },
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

describe("GenericCrudView & CrudSplitPaneSection error recovery, view modes & CSV import", () => {
  it("keeps rows visible and shows retry banner when error occurs with existing items", () => {
    const refresh = vi.fn();
    render(
      <GenericCrudView<FacilityRow>
        title="Facilities"
        viewModel={makeViewModel({ error: "Background sync failed", refresh }) as any}
        columns={[{ key: "name", label: "Name" }]}
      />,
    );

    expect(screen.getAllByText("Pitch A").length).toBeGreaterThan(0);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Background sync failed");

    const retryBtn = screen.getByRole("button", { name: /retry/i });
    fireEvent.click(retryBtn);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("keeps page header and view switcher mounted on empty error state for recovery", () => {
    const refresh = vi.fn();
    render(
      <GenericCrudView<FacilityRow>
        title="Facilities"
        viewModel={makeViewModel({ items: [], error: "Initial fetch failed", refresh }) as any}
        columns={[{ key: "name", label: "Name" }]}
        config={{
          titleKey: "facilities.title",
          subtitleKey: "facilities.subtitle",
          columns: [{ key: "name", label: "Name" }],
          viewModes: ["Table", "CardGrid"],
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "facilities.title" })).toBeInTheDocument();
    expect(screen.getByTestId("toggle-table-view")).toBeInTheDocument();
    expect(screen.getByTestId("toggle-cardgrid-view")).toBeInTheDocument();
    expect(screen.getByText("Initial fetch failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("propagates pagination and background-refresh marker to CardGrid collection mode", () => {
    const changePage = vi.fn();
    render(
      <GenericCrudView<FacilityRow>
        title="Facilities"
        viewModel={
          makeViewModel({
            isFetching: true,
            pagination: { page: 1, pageSize: 2, itemsCount: 4, pagesCount: 2 },
            changePage,
          }) as any
        }
        columns={[{ key: "name", label: "Name" }]}
        config={{
          titleKey: "facilities.title",
          subtitleKey: "facilities.subtitle",
          columns: [{ key: "name", label: "Name" }],
          defaultView: "CardGrid",
          viewModes: ["Table", "CardGrid"],
        }}
      />,
    );

    expect(screen.getByTestId("crud-collection-cardgrid")).toHaveAttribute(
      "data-refreshing",
      "true",
    );
    expect(screen.getByTestId("datagrid-footer")).toBeInTheDocument();
  });

  it("wires accessible view switcher with aria-pressed and passes emptyState to CardGrid and SplitPane", () => {
    render(
      <GenericCrudView<FacilityRow>
        title="Facilities"
        viewModel={makeViewModel({ items: [] }) as any}
        columns={[{ key: "name", label: "Name" }]}
        config={{
          titleKey: "facilities.title",
          subtitleKey: "facilities.subtitle",
          columns: [{ key: "name", label: "Name" }],
          viewModes: ["Table", "CardGrid", "SplitPane"],
        }}
        emptyState={<div data-testid="custom-crud-empty">Nothing matches filter</div>}
      />,
    );

    const tableToggle = screen.getByTestId("toggle-table-view");
    const cardToggle = screen.getByTestId("toggle-cardgrid-view");
    const splitToggle = screen.getByTestId("toggle-splitpane-view");
    expect(tableToggle).toHaveAttribute("aria-pressed", "true");
    expect(cardToggle).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(cardToggle);
    expect(cardToggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("custom-crud-empty")).toBeInTheDocument();

    fireEvent.click(splitToggle);
    expect(splitToggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByTestId("custom-crud-empty").length).toBeGreaterThan(0);
  });

  it("renders a single view switcher in header mode even with toolbarContent and moves it cleanly in toolbar mode", () => {
    const baseConfig = {
      titleKey: "sessions.title",
      subtitleKey: "sessions.subtitle",
      columns: [{ key: "name", label: "Name" }],
      viewModes: ["Table", "Calendar"] as ("Table" | "Calendar")[],
      toolbarContent: <div data-testid="custom-toolbar-slot">Filter controls</div>,
    };

    const { rerender } = render(
      <GenericCrudView<FacilityRow>
        title="Sessions"
        viewModel={makeViewModel() as any}
        columns={[{ key: "name", label: "Name" }]}
        config={baseConfig}
      />,
    );

    const headerSwitchers = screen.getAllByRole("group", { name: /view mode switcher/i });
    expect(headerSwitchers).toHaveLength(1);
    const toolbarSlotWrapper = screen.getByTestId("custom-toolbar-slot").parentElement!;
    expect(toolbarSlotWrapper).toHaveClass("basis-full", "sm:basis-auto", "sm:flex-1", "min-w-0");
    expect(
      within(toolbarSlotWrapper.parentElement!).queryByRole("group", {
        name: /view mode switcher/i,
      }),
    ).toBeNull();

    rerender(
      <GenericCrudView<FacilityRow>
        title="Sessions"
        viewModel={makeViewModel() as any}
        columns={[{ key: "name", label: "Name" }]}
        config={{ ...baseConfig, viewSwitchPosition: "toolbar" }}
      />,
    );

    const toolbarSwitchers = screen.getAllByRole("group", { name: /view mode switcher/i });
    expect(toolbarSwitchers).toHaveLength(1);
    expect(
      within(screen.getByTestId("custom-toolbar-slot").parentElement!.parentElement!).getByRole(
        "group",
        { name: /view mode switcher/i },
      ),
    ).toBeInTheDocument();

    rerender(
      <GenericCrudView<FacilityRow>
        title="Sessions"
        viewModel={makeViewModel() as any}
        columns={[{ key: "name", label: "Name" }]}
        config={{ ...baseConfig, viewSwitchPosition: "both" }}
      />,
    );
    expect(screen.getAllByRole("group", { name: /view mode switcher/i })).toHaveLength(2);
  });

  it("renders CrudSplitPaneSection list items without nested interactive elements", () => {
    const onSelectId = vi.fn();
    const onAction = vi.fn();
    render(
      <CrudSplitPaneSection<FacilityRow>
        items={[{ id: "row-1", name: "Court 1" }]}
        columns={[{ key: "name", label: "Name" }]}
        selectedId="row-1"
        onSelectId={onSelectId}
        renderSplitListItem={(item) => (
          <div className="flex items-center justify-between p-2">
            <span>{item.name}</span>
            <button type="button" onClick={() => onAction(item.id)}>
              Inspect {item.id}
            </button>
          </div>
        )}
      />,
    );

    const selectBtn = screen.getByRole("button", { name: "Court 1" });
    const inspectBtn = screen.getByRole("button", { name: "Inspect row-1" });
    expect(selectBtn).toHaveAttribute("aria-pressed", "true");
    expect(selectBtn.contains(inspectBtn)).toBe(false);

    fireEvent.click(inspectBtn);
    expect(onAction).toHaveBeenCalledWith("row-1");
    expect(onSelectId).not.toHaveBeenCalled();

    fireEvent.click(selectBtn);
    expect(onSelectId).toHaveBeenCalledWith("row-1");
  });

  it("disables global shortcuts on access loss, during editing and in embedded screens", () => {
    const vm = makeViewModel();
    const onCreateClick = vi.fn();
    const page = (canView: boolean, embedded = false) => (
      <GenericCrudView<FacilityRow>
        viewModel={vm}
        onCreateClick={onCreateClick}
        config={{
          titleKey: "facilities.title",
          subtitleKey: "facilities.subtitle",
          columns: [{ key: "name", label: "Name" }],
          viewModes: ["CardGrid"],
          integratedToolbar: true,
          embedded,
          permissions: { canView, canCreate: true },
          searchConfig: { placeholder: "Find a pitch" },
        }}
      />
    );
    const { rerender } = render(page(true));
    const add = { code: "KeyN", key: "ى", altKey: true };
    const refresh = { code: "KeyR", key: "ق", altKey: true };
    fireEvent.keyDown(window, { code: "KeyK", key: "ن", ctrlKey: true });
    const input = screen.getByLabelText("Find a pitch");
    expect(input).toHaveFocus();
    fireEvent.keyDown(input, add);
    fireEvent.keyDown(window, { ...add, ctrlKey: true });
    fireEvent.keyDown(window, { ...add, isComposing: true });
    expect(onCreateClick).not.toHaveBeenCalled();
    fireEvent.keyDown(window, add);
    expect(onCreateClick).toHaveBeenCalledOnce();
    fireEvent.keyDown(window, refresh);
    expect(vm.refresh).toHaveBeenCalledOnce();
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "alertdialog");
    dialog.dataset.state = "open";
    document.body.append(dialog);
    try {
      fireEvent.keyDown(window, refresh);
    } finally {
      dialog.remove();
    }
    rerender(page(false));
    fireEvent.keyDown(window, add);
    fireEvent.keyDown(window, refresh);
    rerender(page(true, true));
    fireEvent.keyDown(window, add);
    fireEvent.keyDown(window, refresh);
    expect(onCreateClick).toHaveBeenCalledOnce();
    expect(vm.refresh).toHaveBeenCalledOnce();
    rerender(page(true));
    fireEvent.keyDown(window, refresh);
    expect(vm.refresh).toHaveBeenCalledTimes(2);
  });

  it("removes both CSV entry points when create permission is revoked", () => {
    const vm = makeViewModel({ createItem: vi.fn() });
    const page = (canCreate: boolean) => (
      <GenericCrudView<FacilityRow>
        title="Facilities"
        viewModel={vm}
        config={{
          titleKey: "facilities.title",
          subtitleKey: "facilities.subtitle",
          columns: [{ key: "name", label: "Name" }],
          bulkOptions: { enableCsvImport: true },
          permissions: { canCreate },
        }}
      />
    );
    const { rerender } = render(page(true));
    expect(screen.getByLabelText("Import CSV")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import CSV" })).toBeInTheDocument();
    rerender(page(false));
    expect(screen.queryByLabelText("Import CSV")).toBeNull();
    expect(screen.queryByRole("button", { name: "Import CSV" })).toBeNull();
  });

  it.each(["permission", "resource", "unmount", "same scope"])(
    "checks CSV import scope between writes after %s",
    async (change) => {
      let finish!: () => void;
      const first = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const createItem = vi.fn().mockReturnValueOnce(first).mockResolvedValue({});
      const refreshItems = vi.fn();
      const page = (canCreate = true, resource = "facilities") => (
        <GenericCrudView<FacilityRow>
          title="Facilities"
          viewModel={makeViewModel({ createItem, refreshItems })}
          config={{
            titleKey: "facilities.title",
            subtitleKey: "facilities.subtitle",
            resource,
            columns: [{ key: "name", label: "Name" }],
            bulkOptions: { enableCsvImport: true },
            permissions: { canView: true, canCreate },
          }}
        />
      );
      const { rerender, unmount } = render(page());
      fireEvent.change(screen.getByLabelText("Import CSV"), {
        target: { files: [{ text: async () => "Name\nOne\nTwo" }] },
      });
      await waitFor(() => expect(createItem).toHaveBeenCalledWith({ name: "One" }));
      if (change === "unmount") unmount();
      else rerender(page(change !== "permission", change === "resource" ? "venues" : "facilities"));
      await act(async () => {
        finish();
        await first;
      });
      expect(createItem).toHaveBeenCalledTimes(change === "same scope" ? 2 : 1);
      expect(refreshItems).toHaveBeenCalledTimes(change === "same scope" ? 1 : 0);
    },
  );

  it("ignores prototype-polluting headers during CSV import", async () => {
    const createItem = vi.fn().mockResolvedValue({});
    render(
      <GenericCrudView<FacilityRow>
        title="Facilities"
        viewModel={makeViewModel({ createItem }) as any}
        columns={[{ key: "name", label: "Name" }]}
        config={{
          titleKey: "facilities.title",
          subtitleKey: "facilities.subtitle",
          columns: [{ key: "name", label: "Name" }],
          bulkOptions: { enableCsvImport: true },
        }}
      />,
    );

    const csvInput = screen.getByLabelText("Import CSV") as HTMLInputElement;
    const csvContent = "__proto__,constructor,prototype,name\nbad,bad2,bad3,Safe Pitch";
    const file = new File([csvContent], "facilities.csv", { type: "text/csv" });
    if (typeof file.text !== "function") {
      Object.defineProperty(file, "text", { value: async () => csvContent });
    }

    fireEvent.change(csvInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(createItem).toHaveBeenCalledTimes(1);
    });
    const payload = createItem.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).toEqual({ name: "Safe Pitch" });
    expect(Object.prototype.hasOwnProperty.call(payload, "__proto__")).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(payload, "constructor")).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(payload, "prototype")).toBe(false);
  });

  it("executes confirmed custom row action with dynamic description without emitting a Delete toast", async () => {
    sileoToast.clear();
    const resendAction = vi.fn().mockResolvedValue(undefined);
    const deleteService = vi.fn().mockResolvedValue(undefined);
    const refreshItems = vi.fn().mockResolvedValue(undefined);

    try {
      render(
        <GenericCrudView<{ id: string; name: string; email: string }>
          title="Administrators"
          viewModel={
            makeViewModel({
              items: [{ id: "adm-1", name: "Remon Ezzat", email: "rezoezzat@gmail.com" }],
              refreshItems,
            }) as any
          }
          columns={[{ key: "name", label: "Name" }]}
          config={{
            titleKey: "admin.title",
            subtitleKey: "admin.description",
            columns: [{ key: "name", label: "Name" }],
            viewModes: ["CardGrid"],
            deleteService,
            getActions: () => [
              {
                label: "Resend Setup Email",
                onClick: resendAction,
                confirmTitle: "Resend Setup Email",
                confirmDescription: (item) =>
                  `Resend account setup email to ${item.name} (${item.email})?`,
                confirmVariant: "default",
                confirmButtonText: "Send",
              },
            ],
          }}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /resend setup email/i }));

      expect(
        await screen.findByText("Resend account setup email to Remon Ezzat (rezoezzat@gmail.com)?"),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /^send$/i }));

      await waitFor(() => {
        expect(resendAction).toHaveBeenCalledTimes(1);
        expect(refreshItems).toHaveBeenCalledTimes(1);
      });

      expect(resendAction).toHaveBeenCalledWith({
        id: "adm-1",
        name: "Remon Ezzat",
        email: "rezoezzat@gmail.com",
      });
      expect(deleteService).not.toHaveBeenCalled();
      expect(getActiveToasts()).toEqual([]);
    } finally {
      sileoToast.clear();
    }
  });

  it("executes real delete action and emits single Delete Successful toast with grammatical description", async () => {
    sileoToast.clear();
    const deleteService = vi.fn().mockResolvedValue(undefined);
    const refreshItems = vi.fn().mockResolvedValue(undefined);

    try {
      render(
        <GenericCrudView<{ id: string; name: string }>
          title="Administrators"
          viewModel={
            makeViewModel({
              items: [{ id: "adm-1", name: "Remon Ezzat" }],
              refreshItems,
            }) as any
          }
          columns={[{ key: "name", label: "Name" }]}
          config={{
            titleKey: "admin.title",
            subtitleKey: "admin.description",
            columns: [{ key: "name", label: "Name" }],
            viewModes: ["CardGrid"],
            deleteService,
            getActions: (_vm, _t, handleDeleteFn) => [
              {
                label: "Delete",
                onClick: (item) => handleDeleteFn?.(item),
                variant: "destructive",
              },
            ],
          }}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));

      const deleteButtons = await screen.findAllByRole("button", { name: /^delete$/i });
      fireEvent.click(deleteButtons[deleteButtons.length - 1]);

      await waitFor(() => {
        expect(deleteService).toHaveBeenCalledWith("adm-1");
        expect(refreshItems).toHaveBeenCalledTimes(1);
      });

      const activeToasts = getActiveToasts();
      expect(activeToasts).toHaveLength(1);
      expect(activeToasts[0].title).toBe("Delete Successful");
      expect(activeToasts[0].description).toBe("Delete completed successfully for Remon Ezzat.");
    } finally {
      sileoToast.clear();
    }
  });

  it("renders opt-in kpiCards, statusTabs, and calendarLayout='month-grid' while preserving PascalCase CrudViewMode", () => {
    const onStatusTabChange = vi.fn();
    render(
      <GenericCrudView<{ id: string; name: string; startUtc: string }>
        title="Sessions"
        viewModel={
          makeViewModel({
            items: [{ id: "s-1", name: "U14 Tactical", startUtc: "2026-11-15T10:00:00Z" }],
          }) as any
        }
        columns={[
          { key: "name", label: "Name" },
          { key: "startUtc", label: "Date" },
        ]}
        config={{
          titleKey: "sessions.title",
          subtitleKey: "sessions.subtitle",
          columns: [
            { key: "name", label: "Name" },
            { key: "startUtc", label: "Date" },
          ],
          viewModes: ["Table", "Calendar"],
          calendarLayout: "month-grid",
          calendarDateField: "startUtc",
          calendarMonth: new Date(2026, 10, 1),
          kpiCards: [
            { label: "Total Sessions", value: 14, featured: true },
            { label: "Completed", value: 8, tone: "success" },
          ],
          statusTabs: [
            { key: "all", label: "All", count: 12 },
            { key: "Scheduled", label: "Scheduled", count: 4, tone: "info" },
          ],
          activeStatusTab: "all",
          onStatusTabChange,
        }}
      />,
    );

    expect(screen.getByText("Total Sessions")).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /all.*12/i })).toBeInTheDocument();

    const scheduledTab = screen.getByRole("tab", { name: /scheduled/i });
    fireEvent.click(scheduledTab);
    expect(onStatusTabChange).toHaveBeenCalledWith("Scheduled");

    fireEvent.click(screen.getByTestId("toggle-calendar-view"));
    expect(screen.getByRole("button", { name: /today/i })).toBeInTheDocument();
  });

  it("supports layoutPreset='operational-split' on desktop and opens DetailSheet on < lg viewports", async () => {
    const onRowSelect = vi.fn();
    const originalMatchMedia = window.matchMedia;

    try {
      // Desktop viewport (>= lg): 8/4 split, zero DetailSheet portal
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      const { unmount } = render(
        <GenericCrudView<FacilityRow>
          title="Fees"
          viewModel={makeViewModel() as any}
          columns={[
            { key: "name", label: "Name" },
            { key: "capacity", label: "Capacity", hideWhenSplit: true },
          ]}
          config={{
            titleKey: "fees.title",
            subtitleKey: "fees.subtitle",
            columns: [
              { key: "name", label: "Name" },
              { key: "capacity", label: "Capacity", hideWhenSplit: true },
            ],
            layoutPreset: "operational-split",
            onRowSelect,
            renderSplitDetail: (item) => (
              <div data-testid="split-inspector-panel">Inspecting {item.name}</div>
            ),
          }}
        />,
      );

      const table = screen.getByRole("table");
      expect(within(table).getByText("Name")).toBeInTheDocument();
      expect(within(table).queryByText("Capacity")).not.toBeInTheDocument();
      expect(screen.getByTestId("split-inspector-panel")).toHaveTextContent("Inspecting Pitch A");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      fireEvent.click(within(table).getByText("Pitch B").closest("tr")!);
      expect(onRowSelect).toHaveBeenCalledWith({ id: "2", name: "Pitch B", capacity: 14 });
      expect(screen.getByTestId("split-inspector-panel")).toHaveTextContent("Inspecting Pitch B");
      unmount();

      // Below-lg viewport (tablet/mobile): clicking a row opens DetailSheet side='end'
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("1023px"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      render(
        <GenericCrudView<FacilityRow>
          title="Fees"
          viewModel={makeViewModel() as any}
          columns={[{ key: "name", label: "Name" }]}
          config={{
            titleKey: "fees.title",
            subtitleKey: "fees.subtitle",
            columns: [{ key: "name", label: "Name" }],
            layoutPreset: "operational-split",
            renderSplitDetail: (item) => (
              <div data-testid="sheet-inspector-panel">Sheet {item.name}</div>
            ),
          }}
        />,
      );

      // Should NOT auto-open DetailSheet before explicit row activation
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      const mobileTable = screen.getByRole("table");
      fireEvent.click(within(mobileTable).getByText("Pitch B").closest("tr")!);
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByTestId("sheet-inspector-panel")).toHaveTextContent(
        "Sheet Pitch B",
      );

      // Default operational-split inspector: loading skeleton on desktop & non-duplicate header in DetailSheet
      cleanup();
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      const { unmount: unmountLoading } = render(
        <GenericCrudView<FacilityRow>
          title="Fees"
          viewModel={makeViewModel({ items: [], loading: true }) as any}
          columns={[{ key: "name", label: "Name" }]}
          config={{
            titleKey: "fees.title",
            subtitleKey: "fees.subtitle",
            columns: [{ key: "name", label: "Name" }],
            layoutPreset: "operational-split",
          }}
        />,
      );
      expect(screen.queryByText("Select a record to inspect")).not.toBeInTheDocument();
      unmountLoading();

      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("1023px"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      render(
        <GenericCrudView<FacilityRow>
          title="Fees"
          viewModel={makeViewModel() as any}
          columns={[
            { key: "name", label: "Name" },
            { key: "capacity", label: "Capacity" },
          ]}
          config={{
            titleKey: "fees.title",
            subtitleKey: "fees.subtitle",
            columns: [
              { key: "name", label: "Name" },
              { key: "capacity", label: "Capacity" },
            ],
            layoutPreset: "operational-split",
          }}
        />,
      );
      fireEvent.click(within(screen.getByRole("table")).getByText("Pitch B").closest("tr")!);
      const defaultDialog = await screen.findByRole("dialog");
      expect(within(defaultDialog).getAllByRole("heading", { level: 3 })).toHaveLength(1);
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("preserves customTableProps compatibility for CRM (onSearch/emptyMessage) and HRMS (server sort)", () => {
    const onSortChange = vi.fn();
    render(
      <GenericCrudView<FacilityRow>
        title="Staff"
        viewModel={makeViewModel() as any}
        columns={[{ key: "name", label: "Name", sortable: true }]}
        config={{
          titleKey: "staff.title",
          subtitleKey: "staff.subtitle",
          columns: [{ key: "name", label: "Name", sortable: true }],
          customTableProps: {
            onSearch: undefined,
            emptyMessage: <div data-testid="custom-empty-node">Custom Empty</div>,
            sortColumn: "name",
            sortDirection: "asc",
            onSortChange,
          },
        }}
      />,
    );

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    const nameHeader = screen.getByRole("columnheader", { name: /name/i });
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    fireEvent.click(nameHeader);
    expect(onSortChange).toHaveBeenCalledWith("name", "desc");
  });
});
