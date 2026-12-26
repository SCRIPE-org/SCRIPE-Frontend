import { useAppStore } from "@core/store/useAppStore";
import React, { createRef } from "react";
import { describe, it, expect, vi } from "vitest";
import { act, render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { TanStackCrudTable } from "./TanStackCrudTable";
import type { CrudColumn } from "../components/generic-crud-view";

interface TestRow {
  id: string;
  name: string;
  role: string;
  status: string;
}

const mockColumns: CrudColumn<TestRow>[] = [
  { key: "name", label: "Name", sortable: true },
  { key: "role", label: "Role", sortable: true },
  { key: "status", label: "Status", sortable: false, hideOnMobile: true },
];

const mockData: TestRow[] = [
  { id: "1", name: "Alice", role: "Admin", status: "Active" },
  { id: "2", name: "Bob", role: "Coach", status: "Pending" },
  { id: "3", name: "Charlie", role: "Athlete", status: "Active" },
];

describe("TanStackCrudTable", () => {
  it("renders desktop table headers/rows and hides hideOnMobile columns in mobile cards", () => {
    const { container } = render(<TanStackCrudTable data={mockData} columns={mockColumns} />);

    const table = screen.getByRole("table");
    expect(within(table).getByText("Name")).toBeInTheDocument();
    expect(within(table).getByText("Role")).toBeInTheDocument();
    expect(within(table).getByText("Status")).toBeInTheDocument();

    expect(within(table).getByText("Alice")).toBeInTheDocument();
    expect(within(table).getByText("Bob")).toBeInTheDocument();
    expect(within(table).getByText("Charlie")).toBeInTheDocument();

    // Mobile sleek 3-line cards omit `hideOnMobile` ("Status") while displaying primary & subtitle lines
    const mobileList = screen.getByTestId("datagrid-mobile-list");
    expect(within(mobileList).getByText("Alice")).toBeInTheDocument();
    expect(within(mobileList).getByText("Admin")).toBeInTheDocument();
    expect(within(mobileList).getByText("Bob")).toBeInTheDocument();
    expect(within(mobileList).getByText("Coach")).toBeInTheDocument();
    expect(within(mobileList).queryByText("Active")).not.toBeInTheDocument();
    expect(within(mobileList).queryByText("Pending")).not.toBeInTheDocument();

    // Verify no Tailwind v4 border-nx-line/60 utility remains
    expect(container.innerHTML).not.toContain("border-nx-line/60");
  });

  it("handles server sorting (onSort & onSortChange) and pure client-side sorting", () => {
    const onSort = vi.fn();
    const { unmount } = render(
      <TanStackCrudTable data={mockData} columns={mockColumns} onSort={onSort} />,
    );

    const nameHeader = screen.getByRole("columnheader", { name: /name/i });
    const nameHeaderButton = within(nameHeader).getByRole("button", { name: /name/i });
    expect(nameHeader).not.toHaveAttribute("tabindex");
    fireEvent.click(nameHeaderButton);
    expect(onSort).toHaveBeenCalledWith("name");
    fireEvent.click(nameHeaderButton);
    expect(onSort).toHaveBeenCalledTimes(2);
    fireEvent.click(nameHeaderButton);
    expect(onSort).toHaveBeenCalledTimes(3);
    unmount();

    // Server-driven onSortChange preserves row order (manualSorting) and computes next direction
    const onSortChange = vi.fn();
    const { unmount: unmountServer } = render(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        sortColumn="name"
        sortDirection="asc"
        onSortChange={onSortChange}
      />,
    );
    fireEvent.click(
      within(screen.getByRole("columnheader", { name: /name/i })).getByRole("button", {
        name: /name/i,
      }),
    );
    expect(onSortChange).toHaveBeenCalledWith("name", "desc");
    unmountServer();

    // Client-side sorting via header button click: none -> ascending -> descending
    render(<TanStackCrudTable data={mockData} columns={mockColumns} />);
    const clientNameHeader = screen.getByRole("columnheader", { name: /name/i });
    const clientNameButton = within(clientNameHeader).getByRole("button", { name: /name/i });
    const statusHeader = screen.getByRole("columnheader", { name: /status/i });
    expect(clientNameHeader).toHaveAttribute("aria-sort", "none");
    expect(statusHeader).not.toHaveAttribute("aria-sort");

    fireEvent.click(clientNameButton);
    expect(clientNameHeader).toHaveAttribute("aria-sort", "ascending");
    fireEvent.click(clientNameButton);
    expect(clientNameHeader).toHaveAttribute("aria-sort", "descending");
  });

  it("handles row selection checkboxes for both TanStack and GenericTable callbacks", () => {
    const onSelectItem = vi.fn();
    const onSelectAll = vi.fn();
    const onSelectionChange = vi.fn();

    render(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        selectable
        selectedIds={["1"]}
        onSelectItem={onSelectItem}
        onSelectAll={onSelectAll}
        onSelectionChange={onSelectionChange}
      />,
    );

    const selectAllCheckbox = screen.getByLabelText("Select all rows");
    expect(selectAllCheckbox).toBeInTheDocument();
    fireEvent.click(selectAllCheckbox);
    expect(onSelectAll).toHaveBeenCalledWith(true);
    expect(onSelectionChange).toHaveBeenCalledWith(["1", "2", "3"]);

    const rowCheckboxes = screen.getAllByLabelText("Select row Alice");
    expect(rowCheckboxes.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(rowCheckboxes[0]);
    expect(onSelectItem).toHaveBeenCalledWith("1", false);
    expect(onSelectionChange).toHaveBeenCalledWith([]);
  });

  it("defaults stickyActions to true, supports custom renderActions, and omits mobile action footer when actions are hidden", () => {
    const { rerender, container } = render(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        renderRowActionButtons={(row) => (
          <button type="button" data-testid={`action-${row.id}`}>
            Edit
          </button>
        )}
      />,
    );

    const table = screen.getByRole("table");
    const actionsHeader = within(table).getByText("Actions").closest("th");
    expect(actionsHeader).toBeInTheDocument();
    expect(actionsHeader).toHaveClass("sticky", "end-0");
    expect(within(table).getByTestId("action-1")).toBeInTheDocument();
    expect(within(table).getByTestId("action-2")).toBeInTheDocument();
    expect(within(table).getByTestId("action-3")).toBeInTheDocument();

    rerender(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        stickyActions={false}
        renderRowActionButtons={(row) => (
          <button type="button" data-testid={`action-${row.id}`}>
            Edit
          </button>
        )}
      />,
    );
    expect(within(screen.getByRole("table")).getByText("Actions").closest("th")).not.toHaveClass(
      "sticky",
    );

    rerender(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        actions={[
          {
            label: "Hidden Action",
            onClick: vi.fn(),
            show: () => false,
          },
        ]}
      />,
    );
    expect(container.querySelectorAll('button[aria-label="Actions"]')).toHaveLength(0);
  });

  it("respects editable children, cancelled clicks and IME composition on rows and cards", () => {
    const onRowClick = vi.fn();
    const child = (
      <div>
        <span contentEditable suppressContentEditableWarning>
          Editable
        </span>
        <span>Handled</span>
      </div>
    );
    render(
      <TanStackCrudTable
        data={[mockData[0]]}
        columns={[{ key: "name", label: "Name", render: () => child }]}
        renderMobileCard={() => child}
        onRowClick={onRowClick}
      />,
    );
    const row = within(screen.getByRole("table")).getByText("Editable").closest("tr")!;
    const card = screen.getByTestId("mobile-row-card-" + mockData[0].id);
    for (const surface of [row, card]) {
      onRowClick.mockClear();
      fireEvent.click(within(surface).getByText("Editable"));
      fireEvent.keyDown(within(surface).getByText("Editable"), { key: " " });
      const cancelled = new MouseEvent("click", { bubbles: true, cancelable: true });
      cancelled.preventDefault();
      fireEvent(within(surface).getByText("Handled"), cancelled);
      fireEvent.keyDown(surface, { key: "Enter", isComposing: true });
      expect(onRowClick).not.toHaveBeenCalled();
      fireEvent.keyDown(surface, { key: "Enter" });
      expect(onRowClick).toHaveBeenCalledExactlyOnceWith(mockData[0]);
    }
  });
  it("revokes permission-gated row actions for desktop and custom mobile cards without remounting", () => {
    const before = useAppStore.getState().permissions;
    const permission = "crm.opportunities.delete" as const;
    const actions = [{ label: "Delete item", requiredPermission: permission, onClick: vi.fn() }];
    try {
      useAppStore.setState({ permissions: [permission] });
      const { unmount } = render(
        <TanStackCrudTable
          data={[mockData[0]]}
          columns={mockColumns}
          actions={actions}
          renderMobileCard={(_, visible) => (
            <span data-testid="mobile-actions">{visible?.map((a) => a.label).join(",")}</span>
          )}
        />,
      );
      const desktop = within(screen.getByRole("table"));
      expect(desktop.getByRole("button", { name: "Actions" })).toBeVisible();
      expect(screen.getByTestId("mobile-actions")).toHaveTextContent("Delete item");
      act(() => useAppStore.setState({ permissions: [] }));
      expect(desktop.queryByRole("button", { name: "Actions" })).toBeNull();
      expect(screen.getByTestId("mobile-actions")).toBeEmptyDOMElement();
      expect(actions[0].onClick).not.toHaveBeenCalled();
      unmount();
    } finally {
      act(() => useAppStore.setState({ permissions: before }));
    }
  });
  it("renders Radix DropdownMenu row actions and executes visible enabled items", async () => {
    const onInspect = vi.fn();
    render(
      <TanStackCrudTable
        data={[mockData[0]]}
        columns={mockColumns}
        actions={[
          { label: "Inspect Record", onClick: onInspect },
          { label: "Disabled Record", onClick: vi.fn(), disabled: () => true },
        ]}
      />,
    );

    const table = screen.getByRole("table");
    const menuTrigger = within(table).getByRole("button", { name: "Actions" });
    fireEvent.pointerDown(menuTrigger);
    fireEvent.click(menuTrigger);

    const inspectItem = await screen.findByRole("menuitem", { name: /inspect record/i });
    const disabledItem = await screen.findByRole("menuitem", { name: /disabled record/i });
    expect(disabledItem).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(inspectItem);
    expect(onInspect).toHaveBeenCalledWith(mockData[0]);
  });

  it("sets sticky thead, dynamic aria-sort, pin/width styles, data-table-style, and tabular-nums", () => {
    const numericCols: CrudColumn<{ id: string; name: string; count: number }>[] = [
      { key: "name", label: "Name", sortable: true, width: "12rem", pin: "left" },
      { key: "count", label: "Count", sortable: false },
    ];
    const numericData = [
      { id: "1", name: "Alpha", count: 42 },
      { id: "2", name: "Beta", count: 99 },
    ];

    const { rerender, container } = render(
      <TanStackCrudTable
        data={numericData}
        columns={numericCols}
        sortColumn="name"
        sortDirection="asc"
        overrideTableStyle="zebra"
      />,
    );

    const rootWithSkin = container.querySelector('[data-table-style="zebra"]');
    expect(rootWithSkin).toBeInTheDocument();

    const table = screen.getByRole("table");
    const thead = table.querySelector("thead");
    expect(thead).toHaveClass("sticky", "top-0");

    const nameHeader = within(table).getByRole("columnheader", { name: /name/i });
    const countHeader = within(table).getByRole("columnheader", { name: /count/i });
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    expect(nameHeader.style.width).toBe("12rem");
    expect(nameHeader).toHaveClass("sticky", "start-0");
    expect(countHeader).not.toHaveAttribute("aria-sort");

    const countCell = within(table).getByText("42").closest("td");
    expect(countCell).toHaveClass("tabular-nums");

    rerender(
      <TanStackCrudTable
        data={numericData}
        columns={numericCols}
        sortColumn="name"
        sortDirection="desc"
        overrideTableStyle="zebra"
      />,
    );
    expect(within(table).getByRole("columnheader", { name: /name/i })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("renders concise workbench pagination controls with aria-disabled boundary guards and page size options", () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={mockData}
          columns={mockColumns}
          pagination={{
            itemsCount: 120,
            pageSize: 20,
            currentPage: 1,
            pagesCount: 6,
            onPageChange,
            onPageSizeChange,
            pageSizeOptions: [10, 25, 50],
          }}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();

    expect(
      screen.getByText(
        (_, node) => node?.tagName === "P" && /1–20\s+of\s+120/.test(node.textContent ?? ""),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("1–20")).toHaveAttribute("dir", "ltr");
    expect(screen.getByText("Rows per page")).toBeInTheDocument();

    const currentPageLink = screen.getByRole("button", { name: "1" });
    expect(currentPageLink).toHaveAttribute("aria-current", "page");
    fireEvent.click(currentPageLink);
    expect(onPageChange).not.toHaveBeenCalled();

    const prevBtn = screen.getByRole("button", { name: /previous page/i });
    expect(prevBtn).toHaveAttribute("aria-disabled", "true");
    expect(prevBtn).toBeDisabled();
    fireEvent.click(prevBtn);
    expect(onPageChange).not.toHaveBeenCalled();

    const page4Link = screen.getByRole("button", { name: "4" });
    fireEvent.click(page4Link);
    expect(onPageChange).toHaveBeenCalledWith(4);

    rerender(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={mockData}
          columns={mockColumns}
          hidePagination
          pagination={{
            itemsCount: 120,
            pageSize: 20,
            currentPage: 1,
            pagesCount: 6,
            onPageChange,
          }}
        />
      </I18nProvider>,
    );
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });

  it("discards a pending Arabic query on tenant change with storage disabled", () => {
    const prev = useAppStore.getState().user;
    vi.useFakeTimers();
    try {
      const first = vi.fn(),
        second = vi.fn();
      const table = (onSearch: (q: string) => void) => (
        <TanStackCrudTable
          data={mockData}
          columns={mockColumns}
          tableId="people"
          persistPreferences={false}
          searchPlaceholder="Filter rows..."
          onSearch={onSearch}
        />
      );
      useAppStore.setState({ user: { id: "same-user", tenantId: "first" } as never });
      const { rerender, unmount } = render(table(first));
      const input = screen.getByPlaceholderText("Filter rows...");
      fireEvent.change(input, { target: { value: "فريق" } });
      act(() => useAppStore.setState({ user: { id: "same-user", tenantId: "second" } as never }));
      rerender(table(second));
      act(() => vi.advanceTimersByTime(600));
      expect(second).not.toHaveBeenCalled();
      expect(first).not.toHaveBeenCalled();
      expect(screen.getByPlaceholderText("Filter rows...")).toHaveValue("");
      unmount();
    } finally {
      act(() => useAppStore.setState({ user: prev }));
      vi.useRealTimers();
    }
  });
  it("debounces inline search input, attaches searchInputRef, and supports custom renderMobileCard + row click", () => {
    vi.useFakeTimers();
    try {
      const onSearch = vi.fn();
      const onRowClick = vi.fn();
      const searchRef = createRef<HTMLInputElement>();

      render(
        <TanStackCrudTable
          data={mockData}
          columns={mockColumns}
          searchValue=""
          onSearch={onSearch}
          searchInputRef={searchRef}
          searchPlaceholder="Filter rows..."
          selectedRowId="2"
          onRowClick={onRowClick}
          renderMobileCard={(item) => (
            <div data-testid={`mobile-card-${item.id}`}>{item.name} Card</div>
          )}
        />,
      );

      const input = screen.getByPlaceholderText("Filter rows...") as HTMLInputElement;
      expect(searchRef.current).toBe(input);
      expect(screen.queryByTestId("datagrid-search-clear")).not.toBeInTheDocument();

      fireEvent.change(input, { target: { value: "Bob" } });
      expect(onSearch).not.toHaveBeenCalled();
      const clearBtn = screen.getByTestId("datagrid-search-clear");
      vi.advanceTimersByTime(500);
      expect(onSearch).toHaveBeenCalledWith("Bob");

      // Typing a custom-debounced query and clicking Clear cancels pending debounce and emits "" immediately
      fireEvent.change(input, { target: { value: "Alice" } });
      expect(onSearch).toHaveBeenCalledTimes(1);
      fireEvent.click(clearBtn);
      expect(input.value).toBe("");
      expect(onSearch).toHaveBeenCalledTimes(2);
      expect(onSearch).toHaveBeenLastCalledWith("");
      vi.advanceTimersByTime(600);
      expect(onSearch).toHaveBeenCalledTimes(2);
      expect(screen.queryByTestId("datagrid-search-clear")).not.toBeInTheDocument();

      expect(screen.getByTestId("mobile-card-1")).toHaveTextContent("Alice Card");

      const table = screen.getByRole("table");
      const bobRow = within(table).getByText("Bob").closest("tr");
      expect(bobRow).toHaveAttribute("data-state", "selected");
      expect(bobRow).toHaveClass("bg-nx-accent-wash");
      const firstCell = bobRow?.querySelector("td");
      expect(firstCell?.className).toContain("before:bg-nx-accent");
      fireEvent.click(bobRow!);
      expect(onRowClick).toHaveBeenCalledWith(mockData[1]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("separates empty groups from literal group keys and keeps selection and page offsets after collapse", () => {
    const rows = [
      { ...mockData[0], role: "", status: "" },
      { ...mockData[1], role: "__ungrouped__", status: "Active" },
      { ...mockData[2], role: "Engineer", status: "Active" },
    ];
    const table = (groupBy: string) => (
      <TanStackCrudTable
        data={rows}
        columns={mockColumns}
        groupBy={groupBy}
        selectedIds={[rows[1].id]}
        selectable
        page={2}
        pageSize={25}
        totalCount={28}
        enableVirtualization
        virtualizationThreshold={1}
      />
    );
    const { rerender } = render(table("role"));
    const desktop = within(screen.getByRole("table"));
    expect(desktop.getAllByTestId(/^group-divider-/)).toHaveLength(3);
    const empty = desktop.getByTestId("group-divider-__ungrouped__");
    const selected = () => desktop.getByText(rows[1].name).closest("tr")!;
    expect(selected()).toHaveAttribute("aria-rowindex", "28");
    fireEvent.click(within(empty).getByRole("button"));
    expect(desktop.queryByText(rows[0].name)).toBeNull();
    expect(selected()).toHaveAttribute("aria-rowindex", "27");
    expect(within(selected()).getByRole("checkbox")).toBeChecked();
    rerender(table("status"));
    expect(desktop.getByText(rows[0].name)).toBeVisible();
    expect(selected()).toHaveAttribute("aria-rowindex", "28");
  });
  it("measures the current virtual row index while keeping its identity after reordering", async () => {
    const restoreLayout = mockGridLayout();
    try {
      const grid = (data: TestRow[]) => (
        <TanStackCrudTable
          data={data}
          columns={mockColumns}
          enableVirtualization
          virtualizationThreshold={1}
        />
      );
      const { rerender } = render(grid(mockData));
      const table = within(screen.getByRole("table"));
      const alice = (await table.findByText("Alice")).closest("tr");
      expect(alice).toHaveAttribute("data-index", "0");
      rerender(grid([...mockData].reverse()));
      expect(table.getByText("Alice").closest("tr")).toBe(alice);
      expect(alice).toHaveAttribute("data-index", "2");
      expect(alice).toHaveAttribute("aria-rowindex", "4");
    } finally {
      restoreLayout();
    }
  });

  it("supports optional virtualization, inline error retry, and filtered empty clear action", () => {
    const onRetry = vi.fn();
    const onClearFilters = vi.fn();
    const largeData: TestRow[] = Array.from({ length: 65 }, (_, idx) => ({
      id: String(idx + 1),
      name: `Athlete ${idx + 1}`,
      role: "Athlete",
      status: "Active",
    }));

    const { rerender } = render(
      <TanStackCrudTable
        data={largeData}
        columns={mockColumns}
        enableVirtualization
        virtualizationThreshold={50}
        error="Partial sync failure"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Partial sync failure");
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <TanStackCrudTable
        data={[]}
        columns={mockColumns}
        hasActiveFilters
        onClearFilters={onClearFilters}
      />,
    );

    const clearButtons = screen.getAllByRole("button", { name: /clear filters/i });
    expect(clearButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(clearButtons[0]);
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });

  it("auto-enables selection checkboxes when onSelectItem is passed without explicit selectable prop", () => {
    const onSelectItem = vi.fn();
    render(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        selectedIds={[]}
        onSelectItem={onSelectItem}
      />,
    );

    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("checkbox")).toHaveLength(4);
    fireEvent.click(within(table).getByLabelText("Select row Alice"));
    expect(onSelectItem).toHaveBeenCalledWith("1", true);
  });

  it("discards pending confirmation after permission, selection or grid ownership changes", async () => {
    const before = useAppStore.getState().permissions;
    const permission = "crm.opportunities.delete" as const;
    const onClick = vi.fn();
    function grid(tableId = "contacts", id = "1") {
      return (
        <TanStackCrudTable
          tableId={tableId}
          data={mockData}
          columns={mockColumns}
          selectable
          selectedIds={[id]}
          selectionScopeKey="same-query"
          bulkActions={[
            {
              label: "Archive",
              requiresConfirmation: true,
              requiredPermission: permission,
              onClick,
            },
          ]}
        />
      );
    }
    try {
      useAppStore.setState({ permissions: [permission] });
      const { rerender } = render(grid());
      async function open() {
        fireEvent.click(screen.getByRole("button", { name: "Archive" }));
        expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
      }
      await open();
      act(() => useAppStore.setState({ permissions: [] }));
      expect(screen.queryByRole("alertdialog")).toBeNull();
      act(() => useAppStore.setState({ permissions: [permission] }));
      expect(screen.queryByRole("alertdialog")).toBeNull();
      await open();
      rerender(grid("contacts", "2"));
      rerender(grid());
      expect(screen.queryByRole("alertdialog")).toBeNull();
      await open();
      rerender(grid("customers"));
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(onClick).not.toHaveBeenCalled();
    } finally {
      act(() => useAppStore.setState({ permissions: before }));
    }
  });

  it("clears internal expansion across grid owners while keeping controlled expansion authoritative", () => {
    const changes = vi.fn();
    const grid = (tableId: string, expandedRowIds?: string[]) => (
      <TanStackCrudTable
        tableId={tableId}
        data={mockData}
        columns={mockColumns}
        renderExpandedRow={(item) => <span>{item.role}</span>}
        onExpandedRowIdsChange={changes}
        expandedRowIds={expandedRowIds}
      />
    );
    const { rerender } = render(grid("employees"));
    const toggle = () =>
      fireEvent.click(
        within(screen.getByRole("table")).getAllByRole("button", { name: /expand|collapse/i })[0],
      );
    toggle();
    expect(screen.getByTestId("expanded-row-1")).toBeInTheDocument();
    rerender(grid("suppliers"));
    expect(screen.queryByTestId("expanded-row-1")).toBeNull();
    rerender(grid("employees"));
    expect(screen.queryByTestId("expanded-row-1")).toBeNull();
    expect(changes).toHaveBeenCalledTimes(1);
    rerender(grid("suppliers", ["1"]));
    toggle();
    expect(changes).toHaveBeenLastCalledWith([]);
    expect(screen.getByTestId("expanded-row-1")).toBeInTheDocument();
  });
  it("reserves keyboard sorting for the header when focus is on its resize handle", () => {
    const onSort = vi.fn();
    render(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        sortColumn="name"
        sortDirection="asc"
        onSort={onSort}
        enableColumnResizing
      />,
    );
    const handle = screen.getByTestId("resize-handle-name");
    for (const key of ["Enter", " "]) fireEvent.keyDown(handle, { key });
    expect(onSort).not.toHaveBeenCalled();
    const header = handle.closest("th")!;
    const sortButton = within(header).getByRole("button", { name: /name/i });
    expect(header).not.toHaveAttribute("tabindex");
    fireEvent.click(sortButton);
    expect(onSort).toHaveBeenCalledTimes(1);
  });

  it("mounts a bounded virtual window on first paint and returns to regular rows", () => {
    const restoreLayout = mockGridLayout();
    try {
      const data = Array.from({ length: 100 }, (_, i) => ({
        ...mockData[0],
        id: String(i),
        name: "Employee " + i,
      }));
      const { rerender } = render(
        <TanStackCrudTable data={data} columns={mockColumns} enableVirtualization />,
      );
      const desktop = () => within(screen.getByRole("table"));
      expect(desktop().getByText("Employee 0")).toBeInTheDocument();
      expect(desktop().queryByText("Employee 99")).toBeNull();
      expect(desktop().getAllByRole("row").length).toBeLessThan(30);
      rerender(<TanStackCrudTable data={data} columns={mockColumns} />);
      expect(desktop().getByText("Employee 99")).toBeInTheDocument();
    } finally {
      restoreLayout();
    }
  });

  it("stacks sticky thead above sticky body action cells inside an isolated container", () => {
    const { container } = render(
      <TanStackCrudTable
        data={mockData}
        columns={mockColumns}
        stickyActions
        renderRowActionButtons={(row) => (
          <button type="button" data-testid={`action-${row.id}`}>
            View
          </button>
        )}
      />,
    );

    const table = screen.getByRole("table");
    const thead = table.querySelector("thead")!;
    const actionsHeader = within(table).getByText("Actions").closest("th")!;
    const firstActionsCell = within(table).getByTestId("action-1").closest("td")!;
    const desktopContainer = container.querySelector(".isolate")!;

    expect(desktopContainer).toBeInTheDocument();
    expect(desktopContainer.contains(table)).toBe(true);
    expect(thead).toHaveClass("sticky", "top-0", "z-20");
    expect(thead).not.toHaveClass("z-10");
    expect(actionsHeader).toHaveClass("sticky", "end-0", "z-20");
    expect(firstActionsCell).toHaveClass("sticky", "end-0", "z-raised");
  });
});

function mockGridLayout() {
  const viewportHeight = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(240);
  const viewportWidth = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
  const rowHeight = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(44);
  return () => {
    rowHeight.mockRestore();
    viewportWidth.mockRestore();
    viewportHeight.mockRestore();
  };
}
