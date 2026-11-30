import React, { createRef } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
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
    const { container } = render(
      <TanStackCrudTable data={mockData} columns={mockColumns} />
    );

    const table = screen.getByRole("table");
    expect(within(table).getByText("Name")).toBeInTheDocument();
    expect(within(table).getByText("Role")).toBeInTheDocument();
    expect(within(table).getByText("Status")).toBeInTheDocument();

    expect(within(table).getByText("Alice")).toBeInTheDocument();
    expect(within(table).getByText("Bob")).toBeInTheDocument();
    expect(within(table).getByText("Charlie")).toBeInTheDocument();

    // Mobile cards omit `hideOnMobile` ("Status") while preserving non-wrapping labels
    const mobileLabels = screen.getAllByText("Name:");
    expect(mobileLabels).toHaveLength(3);
    for (const label of mobileLabels) {
      expect(label).toHaveClass("shrink-0", "whitespace-nowrap");
    }
    expect(screen.queryByText("Status:")).not.toBeInTheDocument();

    // Verify no Tailwind v4 border-nx-line/60 utility remains
    expect(container.innerHTML).not.toContain("border-nx-line/60");
  });

  it("handles server sorting (onSort & onSortChange) and pure client-side sorting", () => {
    const onSort = vi.fn();
    const { unmount } = render(
      <TanStackCrudTable data={mockData} columns={mockColumns} onSort={onSort} />
    );

    const nameHeaderTrigger = screen.getByRole("columnheader", { name: /name/i });
    fireEvent.click(nameHeaderTrigger);
    expect(onSort).toHaveBeenCalledWith("name");
    fireEvent.keyDown(nameHeaderTrigger, { key: "Enter" });
    expect(onSort).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(nameHeaderTrigger, { key: " " });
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
      />
    );
    fireEvent.click(screen.getByRole("columnheader", { name: /name/i }));
    expect(onSortChange).toHaveBeenCalledWith("name", "desc");
    unmountServer();

    // Client-side sorting via <th> click: none -> ascending -> descending
    render(<TanStackCrudTable data={mockData} columns={mockColumns} />);
    const nameHeader = screen.getByRole("columnheader", { name: /name/i });
    const statusHeader = screen.getByRole("columnheader", { name: /status/i });
    expect(nameHeader).toHaveAttribute("aria-sort", "none");
    expect(statusHeader).not.toHaveAttribute("aria-sort");

    fireEvent.click(nameHeader);
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    fireEvent.click(nameHeader);
    expect(nameHeader).toHaveAttribute("aria-sort", "descending");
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
      />
    );

    const selectAllCheckbox = screen.getByLabelText("Select all rows");
    expect(selectAllCheckbox).toBeInTheDocument();
    fireEvent.click(selectAllCheckbox);
    expect(onSelectAll).toHaveBeenCalledWith(true);
    expect(onSelectionChange).toHaveBeenCalledWith(["1", "2", "3"]);

    const rowCheckboxes = screen.getAllByLabelText("Select row 1");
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
      />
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
      />
    );
    expect(within(screen.getByRole("table")).getByText("Actions").closest("th")).not.toHaveClass(
      "sticky"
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
      />
    );
    expect(
      container.querySelectorAll('button[aria-label="Actions"]')
    ).toHaveLength(0);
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
      />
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
      />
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
      />
    );
    expect(within(table).getByRole("columnheader", { name: /name/i })).toHaveAttribute(
      "aria-sort",
      "descending"
    );
  });

  it("renders pagination controls with aria-disabled boundary guards, page size options, and Enter-to-jump", () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    const { rerender } = render(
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
    );

    expect(
      screen.getByText(
        (_, node) => node?.tagName === "P" && /Showing 1–20 of 120 results/.test(node.textContent ?? "")
      )
    ).toBeInTheDocument();
    expect(screen.getByText("1–20")).toHaveAttribute("dir", "ltr");

    const currentPageLink = screen.getByRole("link", { name: "1" });
    expect(currentPageLink).toHaveAttribute("aria-current", "page");
    fireEvent.click(currentPageLink);
    expect(onPageChange).not.toHaveBeenCalled();

    const firstBtn = screen.getByRole("link", { name: /first page/i });
    expect(firstBtn).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(firstBtn);
    expect(onPageChange).not.toHaveBeenCalled();

    const jumpInput = screen.getByLabelText(/go to page/i) as HTMLInputElement;
    fireEvent.change(jumpInput, { target: { value: "4" } });
    fireEvent.keyDown(jumpInput, { key: "Enter" });
    expect(onPageChange).toHaveBeenCalledWith(4);

    rerender(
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
    );
    expect(screen.queryByRole("navigation", { name: "pagination" })).not.toBeInTheDocument();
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
        />
      );

      const input = screen.getByPlaceholderText("Filter rows...");
      expect(searchRef.current).toBe(input);

      fireEvent.change(input, { target: { value: "Bob" } });
      expect(onSearch).not.toHaveBeenCalled();
      vi.advanceTimersByTime(500);
      expect(onSearch).toHaveBeenCalledWith("Bob");

      expect(screen.getByTestId("mobile-card-1")).toHaveTextContent("Alice Card");

      const table = screen.getByRole("table");
      const bobRow = within(table).getByText("Bob").closest("tr");
      expect(bobRow).toHaveAttribute("data-state", "selected");
      expect(bobRow?.className).toContain("shadow-[inset_2px_0_0_var(--nx-accent)]");
      fireEvent.click(bobRow!);
      expect(onRowClick).toHaveBeenCalledWith(mockData[1]);
    } finally {
      vi.useRealTimers();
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
      />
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
      />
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
      />
    );

    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("checkbox")).toHaveLength(4);
    fireEvent.click(within(table).getByLabelText("Select row 1"));
    expect(onSelectItem).toHaveBeenCalledWith("1", true);
  });
});
