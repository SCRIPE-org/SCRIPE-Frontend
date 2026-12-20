import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { TanStackCrudTable } from "./TanStackCrudTable";
import type { CrudColumn } from "../components/generic-crud-view";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

interface Row {
  id: string;
  name: string;
  amount: number;
}

const COLUMNS: CrudColumn<Row>[] = [
  { key: "name", label: "Name", sortable: true },
  { key: "amount", label: "Amount", sortable: false },
];

const ROWS: Row[] = [
  { id: "r-1", name: "Alpha", amount: 120 },
  { id: "r-2", name: "Beta", amount: 240 },
];

describe("TanStackCrudTable accessibility, sorting, pagination & mobile card parity", () => {
  it("renders sticky thead, dynamic aria-sort, checkbox labels, and tabular-nums", () => {
    const onSelectionChange = vi.fn();
    const { container } = render(
      <TanStackCrudTable
        data={ROWS}
        columns={COLUMNS}
        selectable
        selectedItems={["r-1"]}
        onSelectionChange={onSelectionChange}
      />,
    );

    const thead = container.querySelector("thead");
    expect(thead).toHaveClass("sticky", "top-0");

    const nameHeader = screen.getByRole("columnheader", { name: "Name" });
    const nameSortButton = within(nameHeader).getByRole("button", { name: "Name" });
    const amountHeader = screen.getByRole("columnheader", { name: "Amount" });
    expect(nameHeader).toHaveAttribute("aria-sort", "none");
    expect(nameHeader).not.toHaveAttribute("tabindex");
    expect(amountHeader).not.toHaveAttribute("aria-sort");

    fireEvent.click(nameSortButton);
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");

    fireEvent.click(nameSortButton);
    expect(nameHeader).toHaveAttribute("aria-sort", "descending");

    const selectAll = screen.getByLabelText("Select all rows");
    expect(selectAll).toBeInTheDocument();
    expect(screen.getAllByLabelText("Select row Alpha").length).toBeGreaterThan(0);

    fireEvent.click(selectAll);
    expect(onSelectionChange).toHaveBeenCalledWith(["r-2", "r-1"]);

    const desktopTable = container.querySelector("table");
    expect(desktopTable).not.toBeNull();
    const numericCells = screen.getAllByText("120");
    expect(numericCells.length).toBeGreaterThanOrEqual(2);
    expect(numericCells[0]).toHaveClass("tabular-nums");
    const amountCell = numericCells.find((el) => el.closest("td"))?.closest("td") ?? null;
    expect(amountCell).not.toBeNull();
    expect(amountCell).toHaveClass("tabular-nums");
  });

  it("blocks disabled previous/next/current pagination clicks from firing", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <TanStackCrudTable
        data={ROWS}
        columns={COLUMNS}
        pagination={{
          itemsCount: 30,
          pageSize: 10,
          currentPage: 1,
          pagesCount: 3,
          onPageChange,
        }}
      />,
    );

    const currentPageLink = screen.getByRole("button", { name: "1" });
    expect(currentPageLink).toHaveAttribute("aria-current", "page");
    fireEvent.click(currentPageLink);
    expect(onPageChange).not.toHaveBeenCalled();

    const prevBtn = screen.getByRole("button", { name: /previous page/i });
    expect(prevBtn).toHaveAttribute("aria-disabled", "true");
    expect(prevBtn).toBeDisabled();
    fireEvent.click(prevBtn);
    expect(onPageChange).not.toHaveBeenCalled();

    const disabledControls = Array.from(document.querySelectorAll('[aria-disabled="true"]'));
    expect(disabledControls.length).toBeGreaterThanOrEqual(1);
    for (const control of disabledControls) {
      fireEvent.click(control);
    }
    expect(onPageChange).not.toHaveBeenCalled();

    rerender(
      <TanStackCrudTable
        data={ROWS}
        columns={COLUMNS}
        pagination={{
          itemsCount: 30,
          pageSize: 10,
          currentPage: 3,
          pagesCount: 3,
          onPageChange,
        }}
      />,
    );

    const nextBtn = screen.getByRole("button", { name: /next page/i });
    expect(nextBtn).toHaveAttribute("aria-disabled", "true");
    expect(nextBtn).toBeDisabled();
    for (const control of Array.from(document.querySelectorAll('[aria-disabled="true"]'))) {
      fireEvent.click(control);
    }
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("renders sleek mobile cards cleanly and omits empty action triggers when all actions are hidden", () => {
    const { container } = render(
      <TanStackCrudTable
        data={ROWS}
        columns={COLUMNS}
        actions={[
          {
            label: "Hidden Action",
            onClick: vi.fn(),
            show: () => false,
          },
        ]}
      />,
    );

    const mobileList = screen.getByTestId("datagrid-mobile-list");
    expect(within(mobileList).getByText("Alpha")).toBeInTheDocument();
    expect(within(mobileList).getByText("120")).toBeInTheDocument();
    expect(within(mobileList).getByText("Beta")).toBeInTheDocument();
    expect(within(mobileList).getByText("240")).toBeInTheDocument();

    expect(
      container.querySelectorAll(
        'button[aria-label="table.actions"], button[aria-label="Actions"]',
      ),
    ).toHaveLength(0);
  });

  it("never leaks encrypted row IDs into selection checkbox labels when display fields are absent", () => {
    const encryptedRows = [
      { id: "ENCv1::AABBCCDDEEFF00112233==", amount: 99 },
      { id: "ENCv1::FFEEDDCCBBAA99887766==", amount: 150 },
    ];
    render(
      <TanStackCrudTable
        data={encryptedRows}
        columns={[{ key: "amount", label: "Amount", sortable: false }]}
        selectable
        onSelectionChange={vi.fn()}
      />,
    );

    expect(screen.getAllByLabelText("Select row #1").length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText("Select row #2").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText(/ENCv1::/)).not.toBeInTheDocument();
  });
});
