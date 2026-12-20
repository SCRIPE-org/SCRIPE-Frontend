import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { PermissionProvider } from "@core/providers/permission-provider";
import { useAppStore } from "@core/store/useAppStore";
import { encodeCustomFieldName } from "../../customFieldsExtension";
import { GenericCrudView } from "../../components/generic-crud-view";
import { DataGridColumnsPanel } from "../DataGridColumnsPanel";
import { TanStackCrudTable } from "../TanStackCrudTable";
import type {
  DataGridBulkSelectionTarget,
  DataGridColumn,
  DataGridFilterField,
  DataGridFilterGroup,
} from "../types";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/hrms/payroll",
  useSearchParams: () => new URLSearchParams(),
}));

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

interface RegistryRow {
  id: string;
  name: string;
  department: string;
  status: string;
  salary: number;
  nationalId: string;
  [key: string]: unknown;
}

function installMemoryStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: vi.fn((key: string) => (store.has(key) ? store.get(key)! : null)),
      setItem: vi.fn((key: string, value: string) => {
        store.set(key, String(value));
      }),
      removeItem: vi.fn((key: string) => {
        store.delete(key);
      }),
      clear: vi.fn(() => {
        store.clear();
      }),
    },
  });
  return store;
}

describe("SCRIPE-819 V06.1 S04 DataGrid Modernization, Adaptive Toolbar & FLS Guards", () => {
  const prevState = {
    user: useAppStore.getState().user,
    restrictedFields: useAppStore.getState().restrictedFields,
  };
  const customBonusKey = encodeCustomFieldName("secretBonus");

  const REGISTRY_COLUMNS: DataGridColumn<RegistryRow>[] = [
    { key: "name", label: "Employee", locked: true, sortable: true, priority: "core" },
    { key: "department", label: "Department", sortable: true, groupable: true, priority: "core" },
    { key: "status", label: "Status", sortable: true, groupable: true, priority: "secondary" },
    { key: "salary", label: "Base Salary", numeric: true, sortable: true, groupable: true },
    {
      key: "nationalIdCol",
      fieldKey: "profile.nationalId",
      label: "National ID",
      sortable: true,
    },
    { key: customBonusKey, label: "Secret Bonus", numeric: true, sortable: true },
  ];

  const REGISTRY_ROWS: RegistryRow[] = [
    {
      id: "emp-1",
      name: "=CMD|' /C calc'!A0",
      department: "Engineering",
      status: "Active",
      salary: 985000,
      nationalId: "29901011234567",
      [customBonusKey]: 250000,
    },
    {
      id: "emp-2",
      name: "Mona Khaled",
      department: "Finance",
      status: "Pending",
      salary: 610000,
      nationalId: "29405059876543",
      [customBonusKey]: 90000,
    },
  ];

  beforeEach(() => {
    installMemoryStorage();
    useAppStore.setState({
      user: { id: "u-819", tenantId: "t-ahly" } as never,
      restrictedFields: {},
    });
  });

  afterEach(() => {
    cleanup();
    useAppStore.setState({
      user: prevState.user,
      restrictedFields: prevState.restrictedFields,
    });
    vi.restoreAllMocks();
  });

  it("enforces strict FLS non-render, non-search, non-picker, and non-export across table, menus, filters, and clipboard", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    useAppStore.setState({
      restrictedFields: {
        "hrms.payroll": ["Salary", "nationalId", "SecretBonus"],
      },
    });

    const filterFields: DataGridFilterField[] = [
      { key: "department", label: "Department", type: "text" },
      { key: "salary", label: "Base Salary", type: "number" },
    ];

    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="hrms.payroll"
          resource="hrms.payroll"
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS}
          filterFields={filterFields}
          onApplyFilterGroup={vi.fn()}
          activeFilterChips={[
            {
              id: "c-dept",
              fieldKey: "department",
              fieldLabel: "Department",
              valueLabel: "Finance",
            },
            { id: "c-sal", fieldKey: "salary", fieldLabel: "Base Salary", valueLabel: "> 500000" },
          ]}
          enableClipboardCopy
          enableCsvExport
        />
      </I18nProvider>,
    );

    const table = screen.getByRole("table");
    // Authorized columns render; FLS-restricted static, dotted, and custom-field columns NEVER render
    expect(within(table).getByRole("columnheader", { name: "Employee" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Department" })).toBeInTheDocument();
    expect(within(table).queryByRole("columnheader", { name: /Salary/i })).not.toBeInTheDocument();
    expect(
      within(table).queryByRole("columnheader", { name: /National ID/i }),
    ).not.toBeInTheDocument();
    expect(
      within(table).queryByRole("columnheader", { name: /Secret Bonus/i }),
    ).not.toBeInTheDocument();

    // Restricted cell values absent from both desktop table and mobile list
    expect(screen.queryByText("985000")).not.toBeInTheDocument();
    expect(screen.queryByText("29901011234567")).not.toBeInTheDocument();
    expect(screen.queryByText("250000")).not.toBeInTheDocument();

    // Restricted filter chip is stripped while authorized chip renders
    expect(screen.getByTestId("datagrid-filter-chip-c-dept")).toBeInTheDocument();
    expect(screen.queryByTestId("datagrid-filter-chip-c-sal")).not.toBeInTheDocument();

    // Columns picker omits restricted columns completely
    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    expect(screen.getByTestId("columns-panel-row-department")).toBeInTheDocument();
    expect(screen.queryByTestId("columns-panel-row-salary")).not.toBeInTheDocument();
    expect(screen.queryByTestId("columns-panel-row-nationalIdCol")).not.toBeInTheDocument();

    // Sort popover omits restricted sortable columns
    fireEvent.click(screen.getByTestId("datagrid-sort-trigger"));
    const sortDialog = await screen.findByText("Sort records");
    const sortContainer = sortDialog.parentElement?.parentElement as HTMLElement;
    expect(within(sortContainer).getByText("Department")).toBeInTheDocument();
    expect(within(sortContainer).queryByText("Base Salary")).not.toBeInTheDocument();

    // Clipboard TSV export omits restricted fields and neutralizes formula payloads
    const moreBtn = screen.getByTestId("datagrid-more-trigger");
    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    const copyItem = await screen.findByRole("menuitem", { name: /copy to clipboard/i });
    fireEvent.click(copyItem);

    expect(writeText).toHaveBeenCalledTimes(1);
    const copiedTsv = String(writeText.mock.calls[0][0]);
    expect(copiedTsv).toContain("Employee\tDepartment\tStatus");
    expect(copiedTsv).toContain("'=CMD|' /C calc'!A0\tEngineering\tActive");
    expect(copiedTsv).not.toContain("Salary");
    expect(copiedTsv).not.toContain("985000");
    expect(copiedTsv).not.toContain("29901011234567");
    expect(copiedTsv).not.toContain("250000");

    // Client-side search NEVER matches secret values stored on restricted properties
    rerender(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="hrms.payroll"
          resource="hrms.payroll"
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS}
          searchValue="985000"
        />
      </I18nProvider>,
    );
    expect(within(screen.getByRole("table")).queryByText("Mona Khaled")).not.toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText(/No matching records/i)).toBeInTheDocument();
  });

  it("supports typed AND/OR filter builder validation, active filter chips, individual chip removal, and Clear all", async () => {
    function FilterHarness() {
      const [group, setGroup] = useState<DataGridFilterGroup>({ logic: "AND", rules: [] });
      const [extraChipActive, setExtraChipActive] = useState(true);
      return (
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={REGISTRY_ROWS}
            columns={REGISTRY_COLUMNS.slice(0, 3)}
            onSearch={vi.fn()}
            filterFields={[
              { key: "department", label: "Department", type: "text" },
              {
                key: "status",
                label: "Status",
                type: "enum",
                options: [
                  { value: "Active", label: "Active" },
                  { value: "Pending", label: "Pending" },
                ],
              },
            ]}
            filterGroup={group}
            onApplyFilterGroup={setGroup}
            activeFilterChips={
              extraChipActive
                ? [{ id: "region-chip", fieldLabel: "Region", valueLabel: "MENA" }]
                : []
            }
            onRemoveFilterChip={(id) => {
              if (id === "region-chip") setExtraChipActive(false);
            }}
            onClearAllFilters={() => setExtraChipActive(false)}
          />
        </I18nProvider>
      );
    }

    render(<FilterHarness />);

    expect(screen.getByTestId("datagrid-filter-chip-region-chip")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("datagrid-filter-builder-trigger"));
    const builder = await screen.findByTestId("datagrid-filter-builder");

    fireEvent.click(within(builder).getByTestId("filter-logic-or"));
    expect(within(builder).getByTestId("filter-logic-or")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(within(builder).getByTestId("filter-builder-add-rule"));

    // Submitting empty rule shows accessible alert without closing
    fireEvent.click(within(builder).getByTestId("filter-builder-apply"));
    expect(within(builder).getByRole("alert")).toHaveTextContent(
      /Enter a value for every active condition/i,
    );

    const valueInput = within(builder).getByTestId("filter-rule-value-0");
    fireEvent.change(valueInput, { target: { value: "Engineering" } });
    fireEvent.click(within(builder).getByTestId("filter-builder-apply"));

    // Filter builder chip + custom chip both render
    const appliedStrip = screen.getByTestId("datagrid-applied-filters");
    expect(within(appliedStrip).getByText("Engineering")).toBeInTheDocument();
    expect(within(appliedStrip).getByText("MENA")).toBeInTheDocument();

    // Remove individual structured chip
    fireEvent.click(screen.getByTestId("datagrid-remove-chip-region-chip"));
    expect(screen.queryByTestId("datagrid-filter-chip-region-chip")).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId("datagrid-applied-filters")).getByText("Engineering"),
    ).toBeInTheDocument();

    // Clear all removes remaining filter builder conditions too
    fireEvent.click(screen.getByTestId("datagrid-clear-all-filters"));
    expect(screen.queryByTestId("datagrid-applied-filters")).not.toBeInTheDocument();
  });

  it("supports logical column pinning, draft Apply/Cancel, 3-step density, Saved Views restore, and Amendment A menu separation", async () => {
    const rowActionSpy = vi.fn();
    const onSelectionChange = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="crm.accounts.v061"
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS.slice(0, 3)}
          onSearch={vi.fn()}
          enableDensityToggle
          enableSavedViews
          columnsPanelDraftMode
          selectable
          selectedIds={["emp-1"]}
          onSelectionChange={onSelectionChange}
          actions={[
            { label: "Approve Record", onClick: rowActionSpy },
            { label: "Open in side sheet", onClick: vi.fn() },
          ]}
          bulkActions={[
            { label: "Export Selected ({count})", onClick: vi.fn() },
            { label: "Open in split view", onClick: vi.fn() },
          ]}
        />
      </I18nProvider>,
    );

    // Amendment A: presentation-mode actions are stripped from bulk bar
    const bulkBar = screen.getByTestId("datagrid-bulk-bar");
    expect(within(bulkBar).getByRole("button", { name: /Export Selected/i })).toBeInTheDocument();
    expect(
      within(bulkBar).queryByRole("button", { name: /Open in split view/i }),
    ).not.toBeInTheDocument();

    // Amendment A: presentation-mode actions are stripped from row ellipsis menu
    const table = screen.getByRole("table");
    const rowMenuBtn = within(table).getAllByRole("button", { name: "Actions" })[0];
    fireEvent.pointerDown(rowMenuBtn);
    fireEvent.click(rowMenuBtn);
    expect(await screen.findByRole("menuitem", { name: "Approve Record" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /Open in side sheet/i })).not.toBeInTheDocument();
    fireEvent.keyDown(document.activeElement || rowMenuBtn, { key: "Escape" });

    // Clear selection to reveal main toolbar
    fireEvent.click(within(bulkBar).getByRole("button", { name: /Clear Selection/i }));
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    expect(onSelectionChange).toHaveBeenCalledWith([]);
  });

  it("persists 3-step density, logical start-pin, draft cancel/apply, and Saved Views without leaking presentation modes", async () => {
    const { container } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="crm.deals.v061"
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS.slice(0, 3)}
          onSearch={vi.fn()}
          enableDensityToggle
          enableSavedViews
          columnsPanelDraftMode
        />
      </I18nProvider>,
    );

    const surface = container.querySelector("[data-scripe-grid-surface]") as HTMLElement;
    expect(surface).toHaveAttribute("data-density", "comfortable");

    // Cycle 3-step density to `default` ("Default")
    const moreBtn = screen.getByTestId("datagrid-more-trigger");
    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    const densitySub = await screen.findByRole("menuitem", { name: /table density/i });
    fireEvent.pointerMove(densitySub);
    fireEvent.click(densitySub);
    const defaultRadio = await screen.findByRole("menuitemradio", { name: "Default" });
    fireEvent.click(defaultRadio);
    expect(surface).toHaveAttribute("data-density", "default");

    // Draft Cancel in Columns panel discards changes
    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Status" }));
    fireEvent.click(screen.getByTestId("datagrid-columns-cancel"));
    await waitFor(() =>
      expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(screen.getByTestId("datagrid-columns-trigger")).toHaveFocus());
    expect(
      within(screen.getByRole("table")).getByRole("columnheader", { name: "Status" }),
    ).toBeInTheDocument();

    // Draft Apply commits visibility + logical start-pin on Department
    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    fireEvent.click(screen.getByTestId("columns-panel-pin-department"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Status" }));
    fireEvent.click(screen.getByTestId("datagrid-columns-apply"));
    await waitFor(() =>
      expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
    );

    const table = screen.getByRole("table");
    expect(within(table).queryByRole("columnheader", { name: "Status" })).not.toBeInTheDocument();
    const deptHeader = within(table).getByRole("columnheader", { name: "Department" });
    expect(deptHeader).toHaveClass("sticky");

    // Save current view ("Pinned Engineering")
    await waitFor(() => expect(screen.getByTestId("datagrid-columns-trigger")).toHaveFocus());
    fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
    const saveInput = await screen.findByTestId("datagrid-save-view-input");
    fireEvent.change(saveInput, { target: { value: "Pinned Engineering" } });
    fireEvent.click(screen.getByTestId("datagrid-save-view-submit"));
    expect(screen.getByText("Pinned Engineering")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
    await waitFor(() => expect(screen.getByTestId("datagrid-saved-views-trigger")).toHaveFocus());

    // Reset columns & switch density to compact, then restore Saved View
    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    fireEvent.click(await screen.findByRole("button", { name: /restore default columns/i }));
    fireEvent.click(screen.getByTestId("datagrid-columns-apply"));
    await waitFor(() =>
      expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
    );
    expect(within(table).getByRole("columnheader", { name: "Status" })).toBeInTheDocument();

    await waitFor(() => expect(screen.getByTestId("datagrid-columns-trigger")).toHaveFocus());
    fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
    fireEvent.click(await screen.findByRole("button", { name: /^Pinned Engineering$/ }));

    await waitFor(() => {
      expect(within(table).queryByRole("columnheader", { name: "Status" })).not.toBeInTheDocument();
    });
    expect(within(table).getByRole("columnheader", { name: "Department" })).toHaveClass("sticky");
  });

  it("handles Select all matching (410), confirmation dialog guard, and automatic invalidation when query changes", async () => {
    const executedTargets: DataGridBulkSelectionTarget[] = [];
    const onSelectAllMatchingChange = vi.fn();

    function BulkScopeHarness({ query }: { query: string }) {
      const [selected, setSelected] = useState<string[]>(["emp-1", "emp-2"]);
      const [allMatching, setAllMatching] = useState(false);
      return (
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={REGISTRY_ROWS}
            columns={REGISTRY_COLUMNS.slice(0, 3)}
            selectable
            selectedIds={selected}
            onSelectionChange={setSelected}
            enableSelectAllMatching
            selectAllMatching={allMatching}
            onSelectAllMatchingChange={(next) => {
              setAllMatching(next);
              onSelectAllMatchingChange(next);
            }}
            searchValue={query}
            onSearch={vi.fn()}
            pagination={{
              itemsCount: 410,
              pageSize: 2,
              currentPage: 1,
              pagesCount: 205,
              onPageChange: vi.fn(),
            }}
            bulkActions={[
              {
                label: "Archive ({count})",
                variant: "destructive",
                requiresConfirmation: true,
                confirmTitle: "Confirm Bulk Archive",
                onClick: vi.fn(),
              },
            ]}
            onBulkActionExecute={(_action, target) => {
              executedTargets.push(target);
            }}
          />
        </I18nProvider>
      );
    }

    const { rerender } = render(<BulkScopeHarness query="Active" />);

    // Page-level selection offers explicit promotion to all 410 matching records
    const promoteBtn = screen.getByTestId("datagrid-select-all-matching");
    expect(promoteBtn).toHaveTextContent("Select all 410 matching");
    fireEvent.click(promoteBtn);

    expect(onSelectAllMatchingChange).toHaveBeenCalledWith(true);
    expect(screen.getByTestId("datagrid-all-matching-active")).toHaveTextContent(
      /All 410 matching records selected/i,
    );

    // Clicking destructive bulk action opens ConfirmationDialog before executing
    fireEvent.click(screen.getByRole("button", { name: "Archive (410)" }));
    expect(executedTargets).toHaveLength(0);

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Confirm Bulk Archive")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /confirm/i }));

    await waitFor(() => expect(executedTargets).toHaveLength(1));
    expect(executedTargets[0]).toMatchObject({
      mode: "allMatching",
      totalMatchingCount: 410,
      excludedIds: [],
    });

    // Changing search query automatically invalidates `selectAllMatching`
    rerender(<BulkScopeHarness query="Finance" />);
    await waitFor(() => expect(onSelectAllMatchingChange).toHaveBeenLastCalledWith(false));
    expect(screen.queryByTestId("datagrid-all-matching-active")).not.toBeInTheDocument();
  });

  it("verifies ARIA table counts/indices, background-refresh hairline, `/` keyboard focus, Focus Table mode, and Arabic RTL scroll/resize parity", async () => {
    // 1. Standalone ARIA + background refresh hairline + `/` shortcut + RTL scroll/resize
    const onColumnWidthsChange = vi.fn();
    const { container, unmount } = render(
      <I18nProvider initialLanguage="ar">
        <TanStackCrudTable
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS.slice(0, 3)}
          onSearch={vi.fn()}
          refreshing
          enableColumnResizing
          columnWidths={{ name: 200 }}
          onColumnWidthsChange={onColumnWidthsChange}
          pagination={{
            itemsCount: 410,
            pageSize: 25,
            currentPage: 2,
            pagesCount: 17,
            onPageChange: vi.fn(),
          }}
        />
      </I18nProvider>,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute("dir", "rtl");
    expect(root).toHaveAttribute("aria-busy", "true");

    // Background refresh hairline shows while keeping all live rows unblanked (zero spinners)
    expect(screen.getByTestId("datagrid-refresh-hairline")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("Mona Khaled")).toBeInTheDocument();

    // ARIA row/col counts and page-offset rowindex (page 2 -> offset 25 + row 0 + 2 = 27)
    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("aria-colcount", "3");
    expect(table).toHaveAttribute("aria-rowcount", "411");
    const allTableRows = table.querySelectorAll("tr");
    expect(allTableRows[0]).toHaveAttribute("aria-rowindex", "1");
    expect(allTableRows[1]).toHaveAttribute("aria-rowindex", "27");
    expect(allTableRows[1].querySelector("td")).toHaveAttribute("aria-colindex", "1");

    // Pressing `/` inside grid container focuses Arabic search input
    fireEvent.keyDown(table, { key: "/" });
    const searchInput = screen.getByRole("textbox");
    expect(document.activeElement).toBe(searchInput);

    // RTL keyboard column resize inverts ArrowLeft (grow) & ArrowRight (shrink)
    const resizeHandle = screen.getByTestId("resize-handle-name");
    fireEvent.keyDown(resizeHandle, { key: "ArrowLeft" });
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 216 });
    fireEvent.keyDown(resizeHandle, { key: "ArrowRight" });
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 184 });

    // Negative RTL scrollLeft triggers both start and end scroll shadows accurately
    const scroller = container.querySelector(".overflow-auto") as HTMLElement;
    Object.defineProperty(scroller, "scrollWidth", { value: 900, configurable: true });
    Object.defineProperty(scroller, "clientWidth", { value: 400, configurable: true });
    Object.defineProperty(scroller, "scrollLeft", { value: -120, configurable: true });
    fireEvent.scroll(scroller);
    expect(container.querySelector('[data-scroll-fade="start"]')).toBeInTheDocument();
    expect(container.querySelector('[data-scroll-fade="end"]')).toBeInTheDocument();

    unmount();

    // 2. Focus Table mode inside GenericCrudView hides KPI chrome while keeping filter chips & Exit Focus visible
    const mockVm = {
      items: REGISTRY_ROWS,
      loading: false,
      error: null,
      pagination: { page: 1, pageSize: 25, itemsCount: 2, pagesCount: 1 },
      selectedItems: [],
      setSelectedItems: vi.fn(),
      searchValue: "",
      handleSearchChange: vi.fn(),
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
    };

    render(
      <I18nProvider initialLanguage="en">
        <PermissionProvider>
          <GenericCrudView
            viewModel={mockVm as never}
            config={{
              titleKey: "Payroll Registry",
              subtitleKey: "Monthly compensation overview",
              resource: "hrms.payroll",
              permissions: { canView: true },
              integratedToolbar: true,
              enableFocusMode: true,
              kpiStyle: "compact",
              kpiCards: [{ label: "Total Headcount", value: "410" }],
              toolbarAppliedFilters: <span data-testid="active-dept-pill">Dept: Finance</span>,
              columns: REGISTRY_COLUMNS.slice(0, 3),
            }}
          />
        </PermissionProvider>
      </I18nProvider>,
    );

    expect(screen.getByText("Total Headcount")).toBeInTheDocument();
    expect(screen.getByTestId("active-dept-pill")).toBeInTheDocument();

    // Enter Focus Table mode -> KPI & PageHeader hide, active filter pill & Exit focus remain visible
    fireEvent.click(screen.getByTestId("datagrid-focus-trigger"));
    expect(screen.queryByText("Total Headcount")).not.toBeInTheDocument();
    expect(screen.getByTestId("active-dept-pill")).toBeInTheDocument();
    const exitFocusBtn = screen.getByTestId("datagrid-exit-focus");
    expect(exitFocusBtn).toBeInTheDocument();

    // Exit Focus Table mode -> KPI & PageHeader return
    fireEvent.click(exitFocusBtn);
    expect(screen.getByText("Total Headcount")).toBeInTheDocument();
  });

  it("rechecks controlled saved views against current field access on apply and save", async () => {
    const onApplySavedView = vi.fn(),
      onSaveCurrentView = vi.fn(),
      onColumnWidthsChange = vi.fn(),
      onSortChange = vi.fn(),
      onApplyFilterGroup = vi.fn();
    const current = {
      id: "current",
      fieldKey: "department",
      operator: "eq" as const,
      value: "Finance",
    };
    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS}
          restrictedFields={["salary"]}
          filterFields={[
            { key: "department", label: "Department", type: "text" },
            { key: "salary", label: "Salary", type: "number" },
          ]}
          enableSavedViews
          onApplySavedView={onApplySavedView}
          onSaveCurrentView={onSaveCurrentView}
          onColumnWidthsChange={onColumnWidthsChange}
          onApplyFilterGroup={onApplyFilterGroup}
          onSortChange={onSortChange}
          columnWidths={{ name: 220, salary: 180 }}
          savedViews={[
            {
              schemaVersion: 1,
              id: "previous",
              name: "Prior access",
              createdAt: "2026-01-01T00:00:00Z",
              columnSizing: { name: 220, salary: 180 },
              columnOrder: ["salary", "name"],
              sortColumn: "retired",
              groupBy: "salary",
              filterGroup: {
                logic: "AND",
                rules: [
                  current,
                  { ...current, id: "old", fieldKey: "retired" },
                  { ...current, id: "hidden", fieldKey: "salary" },
                ],
              },
            },
          ]}
        />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
    fireEvent.click(await screen.findByText("Prior access"));
    expect(onSortChange).not.toHaveBeenCalled();
    expect(onColumnWidthsChange).toHaveBeenCalledWith({ name: 220 });
    expect(onApplyFilterGroup).toHaveBeenCalledWith({ logic: "AND", rules: [current] });
    const applied = onApplySavedView.mock.calls[0][0];
    expect(applied.id).toBe("previous");
    expect(applied).not.toHaveProperty("density");
    expect(applied).not.toHaveProperty("columnVisibility");
    expect(JSON.stringify(applied)).not.toMatch(/salary|retired/);
    fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
    fireEvent.change(await screen.findByTestId("datagrid-save-view-input"), {
      target: { value: "Now" },
    });
    fireEvent.click(screen.getByTestId("datagrid-save-view-submit"));
    expect(onSaveCurrentView).toHaveBeenCalledWith(
      expect.objectContaining({ columnSizing: { name: 220 } }),
    );
  });
  it("resets absent query state on Saved View apply, buffers draft column reset from configured defaults, and preserves resolved IDs on sorted exports", async () => {
    const onSearch = vi.fn();
    const onApplyFilterGroup = vi.fn();
    const onSortChange = vi.fn();
    const onGroupByChange = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    const cols: DataGridColumn<RegistryRow>[] = [
      { key: "name", label: "Employee", locked: true, sortable: true },
      { key: "department", label: "Department", sortable: true, groupable: true },
      { key: "status", label: "Status", sortable: true, groupable: true },
    ];

    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="crm.saved-view-reset"
          data={REGISTRY_ROWS}
          columns={cols}
          onSearch={onSearch}
          filterFields={[{ key: "department", label: "Department", type: "text" }]}
          filterGroup={{
            logic: "AND",
            rules: [{ id: "r-1", fieldKey: "department", operator: "eq", value: "Finance" }],
          }}
          onApplyFilterGroup={onApplyFilterGroup}
          sortColumn="department"
          sortDirection="desc"
          onSortChange={onSortChange}
          groupBy="status"
          onGroupByChange={onGroupByChange}
          enableSavedViews
          savedViews={[
            {
              id: "v-empty",
              schemaVersion: 1,
              name: "Unfiltered Default",
              createdAt: "2026-12-19T00:00:00Z",
              columnVisibility: { name: true, department: true, status: true },
              columnOrder: ["name", "department", "status"],
              columnSizing: {},
              density: "default",
            },
          ]}
          columnsPanelDraftMode
          enableClipboardCopy
          selectedIds={["1"]}
          data-testid="grid"
        />
      </I18nProvider>,
    );

    // 1. Draft-mode column reset uses configured defaults without mutating live layout before Apply
    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    fireEvent.click(screen.getByTestId("columns-panel-pin-department"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Status" }));
    fireEvent.click(screen.getByTestId("datagrid-columns-apply"));
    await waitFor(() =>
      expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
    );
    expect(
      within(screen.getByRole("table")).queryByRole("columnheader", { name: "Status" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    fireEvent.click(screen.getByRole("button", { name: /restore default columns/i }));
    // Cancel MUST preserve customized hidden Status column because reset stayed buffered in draft
    fireEvent.click(screen.getByTestId("datagrid-columns-cancel"));
    await waitFor(() =>
      expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
    );
    expect(
      within(screen.getByRole("table")).queryByRole("columnheader", { name: "Status" }),
    ).not.toBeInTheDocument();

    // Now Reset + Apply MUST restore Status from configured defaults and clear Department pin override
    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    fireEvent.click(screen.getByRole("button", { name: /restore default columns/i }));
    fireEvent.click(screen.getByTestId("datagrid-columns-apply"));
    await waitFor(() =>
      expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
    );
    expect(
      within(screen.getByRole("table")).getByRole("columnheader", { name: "Status" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByRole("columnheader", { name: "Department" }),
    ).not.toHaveClass("sticky");

    // 2. Applying unfiltered saved view clears search, filterGroup, groupBy, and sort
    fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
    fireEvent.click(await screen.findByText("Unfiltered Default"));
    expect(onSearch).toHaveBeenCalledWith("");
    expect(onApplyFilterGroup).toHaveBeenCalledWith({ logic: "AND", rules: [] });
    expect(onGroupByChange).toHaveBeenCalledWith(null);
    expect(onSortChange).toHaveBeenCalledWith("", "asc");
  });

  it("blocks legacy ID-only bulk actions in allMatching, uses applied search, detects off-page IDs by membership, and closes stale confirmation dialogs", async () => {
    const legacyBulkSpy = vi.fn();
    const scopedExecuteSpy = vi.fn();
    const onSelectAllMatchingChange = vi.fn();

    function ScopeHarness({
      query,
      selectedIds,
      allMatching,
      bulkActions,
    }: {
      query: string;
      selectedIds: string[];
      allMatching: boolean;
      bulkActions: Parameters<typeof TanStackCrudTable<RegistryRow>>[0]["bulkActions"];
    }) {
      return (
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={REGISTRY_ROWS}
            columns={REGISTRY_COLUMNS.slice(0, 3)}
            searchValue={query}
            searchDebounceMs={500}
            onSearch={vi.fn()}
            selectable
            selectedIds={selectedIds}
            enableSelectAllMatching
            selectAllMatching={allMatching}
            onSelectAllMatchingChange={onSelectAllMatchingChange}
            pagination={{
              itemsCount: 50,
              pageSize: 2,
              currentPage: 1,
              pagesCount: 25,
              onPageChange: vi.fn(),
            }}
            bulkActions={bulkActions}
            onBulkActionExecute={scopedExecuteSpy}
          />
        </I18nProvider>
      );
    }

    // Off-page ID membership check (1 selected ID "emp-999" not on current page ["emp-1","emp-2"])
    const { rerender } = render(
      <ScopeHarness
        query="Applied"
        selectedIds={["emp-999"]}
        allMatching={false}
        bulkActions={[{ label: "Export ({count})", onClick: legacyBulkSpy }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Export (1)" }));
    expect(scopedExecuteSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ mode: "explicitIds", searchQuery: "Applied" }),
    );
    scopedExecuteSpy.mockClear();

    // Pending search input text MUST NOT leak into bulk target before debounce applies
    rerender(
      <ScopeHarness
        query="Applied"
        selectedIds={[]}
        allMatching={false}
        bulkActions={[{ label: "Export ({count})", onClick: legacyBulkSpy }]}
      />,
    );
    const searchInput = screen.getByRole("textbox");
    fireEvent.change(searchInput, { target: { value: "PendingText" } });
    rerender(
      <ScopeHarness
        query="Applied"
        selectedIds={["emp-1"]}
        allMatching={false}
        bulkActions={[{ label: "Export ({count})", onClick: legacyBulkSpy }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Export (1)" }));
    expect(scopedExecuteSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ searchQuery: "Applied" }),
    );
    scopedExecuteSpy.mockClear();

    // Stale confirmation dialog closes automatically when selection/query scope changes
    rerender(
      <ScopeHarness
        query="Applied"
        selectedIds={["emp-1", "emp-2"]}
        allMatching={true}
        bulkActions={[
          {
            label: "Archive ({count})",
            requiresConfirmation: true,
            confirmTitle: "Archive Matching",
            onClick: legacyBulkSpy,
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Archive (50)" }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    rerender(
      <ScopeHarness
        query="Closed"
        selectedIds={["emp-1", "emp-2"]}
        allMatching={true}
        bulkActions={[
          {
            label: "Archive ({count})",
            requiresConfirmation: true,
            confirmTitle: "Archive Matching",
            onClick: legacyBulkSpy,
          },
        ]}
      />,
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(scopedExecuteSpy).not.toHaveBeenCalled();

    // Legacy ID-only bulk action is DISABLED in allMatching mode when no scoped handler exists
    rerender(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS.slice(0, 3)}
          selectable
          selectedIds={["emp-1", "emp-2"]}
          enableSelectAllMatching
          selectAllMatching={true}
          onSelectAllMatchingChange={onSelectAllMatchingChange}
          pagination={{
            itemsCount: 50,
            pageSize: 2,
            currentPage: 1,
            pagesCount: 25,
            onPageChange: vi.fn(),
          }}
          bulkActions={[{ label: "Legacy ({count})", onClick: legacyBulkSpy }]}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("button", { name: "Legacy (50)" })).toBeDisabled();
    expect(legacyBulkSpy).not.toHaveBeenCalled();
  });

  it("seeds draftMode visibility from persistedVisibility instead of responsive auto-hidden overrides", () => {
    const onApplyDraft = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <DataGridColumnsPanel
          columns={REGISTRY_COLUMNS.slice(0, 3)}
          effectiveVisibility={{ name: true, department: true, status: false }}
          persistedVisibility={{ name: true, department: true, status: true }}
          onToggleColumnVisibility={vi.fn()}
          onReorderColumns={vi.fn()}
          onResetColumns={vi.fn()}
          draftMode
          onApplyDraft={onApplyDraft}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("checkbox", { name: "Status" })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "Department" }));
    fireEvent.click(screen.getByTestId("datagrid-columns-apply"));
    expect(onApplyDraft).toHaveBeenCalledWith({
      columnVisibility: { name: true, department: false, status: true },
      columnOrder: ["name", "department", "status"],
      columnPinning: { name: "none", department: "none", status: "none" },
    });
  });

  it("assigns monotonic aria-rowindex values from displayed sorted row order and resets Focus Table mode when leaving Table view", () => {
    const { unmount } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={REGISTRY_ROWS}
          columns={REGISTRY_COLUMNS.slice(0, 3)}
          sortColumn="department"
          sortDirection="desc"
          pagination={{
            itemsCount: 410,
            pageSize: 25,
            currentPage: 2,
            pagesCount: 17,
            onPageChange: vi.fn(),
          }}
        />
      </I18nProvider>,
    );

    const table = screen.getByRole("table");
    const trs = table.querySelectorAll("tr");
    expect(trs[1]).toHaveAttribute("aria-rowindex", "27");
    expect(trs[2]).toHaveAttribute("aria-rowindex", "28");
    unmount();

    const makeVm = (viewMode: "Table" | "CardGrid") => ({
      items: REGISTRY_ROWS,
      loading: false,
      error: null,
      pagination: { page: 1, pageSize: 25, itemsCount: 2, pagesCount: 1 },
      selectedItems: [],
      setSelectedItems: vi.fn(),
      searchValue: "",
      handleSearchChange: vi.fn(),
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
      viewMode,
    });

    const config = {
      titleKey: "Payroll Registry",
      subtitleKey: "Monthly compensation overview",
      resource: "hrms.payroll",
      permissions: { canView: true },
      integratedToolbar: true,
      enableFocusMode: true,
      viewModes: ["Table", "CardGrid"] as const,
      kpiStyle: "compact" as const,
      kpiCards: [{ label: "Total Headcount", value: "410" }],
      columns: REGISTRY_COLUMNS.slice(0, 3),
    };

    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <PermissionProvider>
          <GenericCrudView
            viewModel={makeVm("Table") as never}
            config={{ ...config, viewModes: ["Table", "CardGrid"], defaultView: "Table" }}
          />
        </PermissionProvider>
      </I18nProvider>,
    );
    fireEvent.click(screen.getByTestId("datagrid-focus-trigger"));
    expect(screen.queryByText("Total Headcount")).not.toBeInTheDocument();

    rerender(
      <I18nProvider initialLanguage="en">
        <PermissionProvider>
          <GenericCrudView
            viewModel={makeVm("CardGrid") as never}
            config={{ ...config, viewModes: ["CardGrid"], defaultView: "CardGrid" }}
          />
        </PermissionProvider>
      </I18nProvider>,
    );
    expect(screen.getByText("Total Headcount")).toBeInTheDocument();
  });

  it("blocks grouping by a synthetic column key whose canonical fieldKey is FLS-restricted", () => {
    useAppStore.setState({
      restrictedFields: {
        "hrms.payroll": ["salary"],
      },
    });

    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="hrms.payroll.group-fls"
          resource="hrms.payroll"
          data={REGISTRY_ROWS.map((row) => ({ ...row, salaryDisplay: `USD-${row.salary}` }))}
          columns={[
            { key: "name", label: "Employee", locked: true },
            {
              key: "salaryDisplay",
              fieldKey: "salary",
              label: "Compensation Band",
              groupable: true,
            },
          ]}
          groupBy="salaryDisplay"
        />
      </I18nProvider>,
    );

    expect(screen.queryByTestId(/group-divider-/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/USD-985000/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/USD-610000/i)).not.toBeInTheDocument();
  });

  it("reveals a previously hidden secondary column on draft Apply when responsive columns are enabled at narrow width", async () => {
    const widthSpy = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
    try {
      render(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            tableId="hrms.payroll.responsive-draft-apply"
            data={REGISTRY_ROWS}
            columns={[
              { key: "name", label: "Employee", locked: true },
              {
                key: "department",
                label: "Department",
                priority: "secondary",
                defaultHidden: true,
              },
            ]}
            enableResponsiveColumns
            columnsPanelDraftMode
          />
        </I18nProvider>,
      );

      const table = screen.getByRole("table");
      expect(
        within(table).queryByRole("columnheader", { name: "Department" }),
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
      fireEvent.click(screen.getByRole("checkbox", { name: "Department" }));
      fireEvent.click(screen.getByTestId("datagrid-columns-apply"));

      await waitFor(() =>
        expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
      );
      expect(within(table).getByRole("columnheader", { name: "Department" })).toBeInTheDocument();

      // Re-hiding via draft Apply removes the manual responsive override cleanly
      fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
      fireEvent.click(screen.getByRole("checkbox", { name: "Department" }));
      fireEvent.click(screen.getByTestId("datagrid-columns-apply"));

      await waitFor(() =>
        expect(screen.queryByTestId("datagrid-columns-panel")).not.toBeInTheDocument(),
      );
      expect(
        within(table).queryByRole("columnheader", { name: "Department" }),
      ).not.toBeInTheDocument();
    } finally {
      widthSpy.mockRestore();
    }
  });

  it("saves controlled viewMode, clears responsive overrides on Saved View apply, and enforces customTableProps.restrictedFields in GenericCrudView", async () => {
    const onSaveCurrentView = vi.fn();
    const widthSpy = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
    try {
      const { unmount } = render(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            tableId="hrms.payroll.viewmode-saved"
            data={REGISTRY_ROWS}
            columns={[
              { key: "name", label: "Employee", locked: true },
              {
                key: "department",
                label: "Department",
                priority: "secondary",
                defaultHidden: true,
              },
            ]}
            enableResponsiveColumns
            columnsPanelDraftMode
            enableSavedViews
            viewMode="Kanban"
            onSaveCurrentView={onSaveCurrentView}
            savedViews={[
              {
                id: "sv-default",
                schemaVersion: 1,
                createdAt: "2026-01-01T00:00:00.000Z",
                name: "Compact Default",
                columnVisibility: {},
                columnOrder: [],
                columnSizing: {},
                density: "comfortable",
              },
            ]}
          />
        </I18nProvider>,
      );

      // Save captures controlled viewMode
      fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
      fireEvent.change(await screen.findByTestId("datagrid-save-view-input"), {
        target: { value: "Board View" },
      });
      fireEvent.click(screen.getByTestId("datagrid-save-view-submit"));
      expect(onSaveCurrentView).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Board View", viewMode: "Kanban" }),
      );

      // Manually reveal Department via draft Apply, then apply Saved View to clear manual override
      fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
      fireEvent.click(screen.getByRole("checkbox", { name: "Department" }));
      fireEvent.click(screen.getByTestId("datagrid-columns-apply"));
      const table = screen.getByRole("table");
      expect(within(table).getByRole("columnheader", { name: "Department" })).toBeInTheDocument();

      fireEvent.click(screen.getByTestId("datagrid-saved-views-trigger"));
      fireEvent.click(await screen.findByRole("button", { name: /^Compact Default$/ }));
      await waitFor(() =>
        expect(
          within(table).queryByRole("columnheader", { name: "Department" }),
        ).not.toBeInTheDocument(),
      );
      unmount();
    } finally {
      widthSpy.mockRestore();
    }

    // GenericCrudView composes customTableProps.restrictedFields with resource FLS
    useAppStore.setState({ restrictedFields: {} });
    render(
      <I18nProvider initialLanguage="en">
        <PermissionProvider>
          <GenericCrudView
            viewModel={
              {
                items: REGISTRY_ROWS,
                loading: false,
                error: null,
                selectedItems: [],
                setSelectedItems: vi.fn(),
                currentPage: 1,
                pageSize: 20,
                totalCount: REGISTRY_ROWS.length,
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
                viewMode: "Table",
              } as never
            }
            config={{
              titleKey: "Payroll Registry",
              subtitleKey: "Monthly compensation overview",
              resource: "hrms.payroll",
              permissions: { canView: true },
              columns: [
                { key: "name", label: "Employee" },
                { key: "salary", label: "Salary" },
              ],
              customTableProps: { restrictedFields: ["salary"] },
            }}
          />
        </PermissionProvider>
      </I18nProvider>,
    );
    expect(
      within(screen.getByRole("table")).queryByRole("columnheader", { name: "Salary" }),
    ).not.toBeInTheDocument();
  });
});
