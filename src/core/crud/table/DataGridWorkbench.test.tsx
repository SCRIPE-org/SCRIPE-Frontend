import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { useAppStore } from "@core/store/useAppStore";
import { TanStackCrudTable } from "./TanStackCrudTable";
import { isInteractiveEventTarget, resolveEffectiveColumnVisibility } from "./dataGridUtils";
import type { DataGridColumn } from "./types";

const mockRouterPush = vi.fn();

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/crm/opportunities",
  useSearchParams: () => new URLSearchParams(),
}));

interface OppItem {
  id: string;
  name: string;
  account: string;
  stage: string;
  amount: number;
  closeDate: string;
  probability: number;
  owner: string;
  source: string;
}

const OPP_COLUMNS: DataGridColumn<OppItem>[] = [
  { key: "name", label: "Opportunity", locked: true, sortable: true, priority: "core" },
  { key: "account", label: "Account", priority: "detail" },
  { key: "stage", label: "Stage", sortable: true, priority: "core", groupable: true },
  { key: "amount", label: "Value (SAR)", numeric: true, sortable: true, priority: "core" },
  { key: "closeDate", label: "Close date", sortable: true, priority: "core" },
  { key: "probability", label: "Probability", numeric: true, priority: "secondary" },
  { key: "owner", label: "Owner", priority: "secondary" },
  { key: "source", label: "Source", defaultHidden: true, priority: "detail" },
];

const OPP_ROWS: OppItem[] = [
  {
    id: "opp-1",
    name: "Academy Expansion",
    account: "Riyadh Sports Group",
    stage: "Qualified",
    amount: 450000,
    closeDate: "15 Dec 2026",
    probability: 35,
    owner: "Nour Hassan",
    source: "Referral",
  },
  {
    id: "opp-2",
    name: "Venue Booking Platform",
    account: "Arena Group",
    stage: "Proposal",
    amount: 1200000,
    closeDate: "22 Dec 2026",
    probability: 60,
    owner: "Omar Khaled",
    source: "Inbound web",
  },
];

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

describe("DataGrid Responsive Workbench", () => {
  let storage: Map<string, string>;

  beforeEach(() => {
    storage = installMemoryStorage();
    mockRouterPush.mockReset();
    useAppStore.setState({ user: { id: "u-1", tenantId: "t-1" } as never });
    Object.defineProperty(window, "innerWidth", { value: 1440, configurable: true });
  });

  it("supports Columns panel live search, locked columns, Up/Down + drag reorder, badge, and persistence across remount", () => {
    const { unmount } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="crm.opps"
          data={OPP_ROWS}
          columns={OPP_COLUMNS}
          onSearch={vi.fn()}
        />
      </I18nProvider>,
    );

    const colsTrigger = screen.getByTestId("datagrid-columns-trigger");
    // `source` is defaultHidden -> badge shows 1
    expect(screen.getByTestId("datagrid-columns-badge")).toHaveTextContent("1");

    fireEvent.click(colsTrigger);

    // Search columns filters live
    const searchCols = screen.getByTestId("datagrid-columns-search");
    fireEvent.change(searchCols, { target: { value: "Prob" } });
    expect(screen.getByTestId("columns-panel-row-probability")).toBeInTheDocument();
    expect(screen.queryByTestId("columns-panel-row-stage")).not.toBeInTheDocument();
    fireEvent.change(searchCols, { target: { value: "" } });

    // Locked `name` column displays lock icon and cannot be unchecked
    const nameCheckbox = screen.getByRole("checkbox", { name: "Opportunity" });
    expect(nameCheckbox).toBeDisabled();
    expect(screen.getByLabelText("Locked column")).toBeInTheDocument();

    // Hide `Owner` and move `Close date` up
    fireEvent.click(screen.getByRole("checkbox", { name: "Owner" }));
    expect(screen.getByTestId("datagrid-columns-hidden-count")).toHaveTextContent(
      "2 hidden in this layout",
    );

    fireEvent.click(screen.getByRole("button", { name: "Move Close date up" }));

    // Drag `Probability` onto `Stage`
    const probRow = screen.getByTestId("columns-panel-row-probability");
    const stageRow = screen.getByTestId("columns-panel-row-stage");
    fireEvent.dragStart(probRow, {
      dataTransfer: { setData: vi.fn(), getData: () => "probability" },
    });
    fireEvent.dragOver(stageRow);
    fireEvent.drop(stageRow, {
      dataTransfer: { setData: vi.fn(), getData: () => "probability" },
    });

    unmount();

    // Remount under same tenant + user + tableId restores persisted visibility & order
    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          tableId="crm.opps"
          data={OPP_ROWS}
          columns={OPP_COLUMNS}
          onSearch={vi.fn()}
        />
      </I18nProvider>,
    );

    const table = screen.getByRole("table");
    expect(within(table).queryByRole("columnheader", { name: "Owner" })).not.toBeInTheDocument();

    const headers = within(table)
      .getAllByRole("columnheader")
      .map((th) => th.textContent?.trim());
    expect(headers.indexOf("Probability")).toBeLessThan(headers.indexOf("Stage"));

    // Restore default columns resets back to default order and defaultHidden (`source` only hidden)
    fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
    fireEvent.click(screen.getByRole("button", { name: /restore default columns/i }));
    expect(within(table).getByRole("columnheader", { name: "Owner" })).toBeInTheDocument();
    expect(within(table).queryByRole("columnheader", { name: "Source" })).not.toBeInTheDocument();
  });

  it("enforces server-side sorting via header click and Sort popover without client re-ordering", () => {
    const onSortChange = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={OPP_ROWS}
          columns={OPP_COLUMNS}
          sortColumn="name"
          sortDirection="asc"
          onSortChange={onSortChange}
        />
      </I18nProvider>,
    );

    const table = screen.getByRole("table");
    // Active sorted header carries aria-sort="ascending"
    expect(within(table).getByRole("columnheader", { name: /Opportunity/i })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );

    // Header click flips asc -> desc via onSortChange
    fireEvent.click(within(table).getByRole("columnheader", { name: /Opportunity/i }));
    expect(onSortChange).toHaveBeenCalledWith("name", "desc");

    // Open Sort popover and choose Value (SAR) descending
    fireEvent.click(screen.getByTestId("datagrid-sort-trigger"));
    fireEvent.click(screen.getByRole("button", { name: "Value (SAR) (Descending)" }));
    expect(onSortChange).toHaveBeenLastCalledWith("amount", "desc");

    // manualSorting: rows keep exact server order (opp-1 first despite lower value)
    const renderedRows = within(table).getAllByRole("row").slice(1);
    expect(renderedRows[0]).toHaveTextContent("Academy Expansion");
    expect(renderedRows[1]).toHaveTextContent("Venue Booking Platform");
  });

  it("swaps toolbar IN-PLACE during bulk selection and renders More menu + mobile bottom sheets", async () => {
    const onExport = vi.fn();
    const onRefresh = vi.fn();
    const onOpenSavedViews = vi.fn();
    const onClearSelection = vi.fn();

    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={OPP_ROWS}
          columns={OPP_COLUMNS}
          onSearch={vi.fn()}
          toolbarFilters={<span data-testid="stage-filter-chip">Stage Filter</span>}
          toolbarActiveFilterCount={2}
          toolbarAppliedFilters={<span data-testid="applied-chip">Stage: Proposal</span>}
          onExport={onExport}
          onRefresh={onRefresh}
          onOpenSavedViews={onOpenSavedViews}
          selectable
          selectedIds={[]}
          bulkActions={[{ label: "Assign", onClick: vi.fn() }]}
          onClearSelection={onClearSelection}
        />
      </I18nProvider>,
    );

    expect(screen.getByTestId("datagrid-applied-filters")).toHaveTextContent("Stage: Proposal");

    // Desktop More (`View options`) menu triggers Export, Refresh, Saved views
    const moreBtn = screen.getByTestId("datagrid-more-trigger");
    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    fireEvent.click(await screen.findByRole("menuitem", { name: /Export results/i }));
    expect(onExport).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    fireEvent.click(await screen.findByRole("menuitem", { name: /Refresh/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    fireEvent.click(await screen.findByRole("menuitem", { name: /Saved views/i }));
    expect(onOpenSavedViews).toHaveBeenCalledTimes(1);

    // Mobile Filter button badge & bottom sheet
    expect(screen.getByTestId("datagrid-mobile-filter-badge")).toHaveTextContent("2");
    fireEvent.click(screen.getByTestId("datagrid-mobile-filter-trigger"));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Filters");
    fireEvent.keyDown(document.body, { key: "Escape" });

    // Mobile View options bottom sheet -> navigates to Sort & Columns sheets
    fireEvent.click(screen.getByTestId("datagrid-mobile-more-trigger"));
    const optionsSheet = await screen.findByRole("dialog");
    expect(optionsSheet).toHaveTextContent("View options");
    fireEvent.click(within(optionsSheet).getByRole("button", { name: /Sort by/i }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Sort records");
    fireEvent.keyDown(document.body, { key: "Escape" });

    fireEvent.click(screen.getByTestId("datagrid-mobile-more-trigger"));
    fireEvent.click(await screen.findByRole("button", { name: /Manage columns/i }));
    expect(await screen.findByTestId("datagrid-columns-panel")).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "Escape" });

    // In-place Bulk Selection swap (hides search, renders bulk bar, tints selected row)
    rerender(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={OPP_ROWS}
          columns={OPP_COLUMNS}
          onSearch={vi.fn()}
          selectable
          selectedIds={["opp-1"]}
          bulkActions={[{ label: "Assign", onClick: vi.fn() }]}
          onClearSelection={onClearSelection}
        />
      </I18nProvider>,
    );

    const bulkBar = screen.getByTestId("datagrid-bulk-bar");
    expect(bulkBar).toHaveTextContent("1 selected");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    const table = screen.getByRole("table");
    const firstRow = within(table).getByText("Academy Expansion").closest("tr");
    expect(firstRow).toHaveClass("bg-nx-accent-wash");

    fireEvent.click(within(bulkBar).getByRole("button", { name: /clear selection/i }));
    expect(onClearSelection).toHaveBeenCalledTimes(1);
  });

  it("handles clickable rows (onRowClick & getRowHref), interactive child guards, and 3-line mobile card taps", () => {
    const onRowClick = vi.fn();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    try {
      const { rerender } = render(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={OPP_ROWS}
            columns={OPP_COLUMNS}
            selectable
            selectedIds={[]}
            onSelectItem={vi.fn()}
            onRowClick={onRowClick}
            getRowHref={(item) => `/crm/opportunities/${item.id}`}
            actions={[{ label: "Inspect", onClick: vi.fn() }]}
          />
        </I18nProvider>,
      );

      const table = screen.getByRole("table");
      const firstRow = within(table).getByText("Academy Expansion").closest("tr")!;
      expect(firstRow).toHaveClass("cursor-pointer");

      // Interactive checkbox inside row does NOT fire row click
      const rowCheckbox = within(firstRow).getByRole("checkbox");
      fireEvent.click(rowCheckbox);
      expect(onRowClick).not.toHaveBeenCalled();

      // Interactive action button inside row does NOT fire row click
      const actionBtn = within(firstRow).getByRole("button", { name: "Actions" });
      fireEvent.click(actionBtn);
      expect(onRowClick).not.toHaveBeenCalled();

      // Direct click on row cell fires onRowClick
      fireEvent.click(within(firstRow).getByText("Riyadh Sports Group"));
      expect(onRowClick).toHaveBeenCalledWith(OPP_ROWS[0]);

      // Ctrl/Cmd + click opens safe getRowHref in new tab
      fireEvent.click(within(firstRow).getByText("Riyadh Sports Group"), { ctrlKey: true });
      expect(openSpy).toHaveBeenCalledWith(
        "/crm/opportunities/opp-1",
        "_blank",
        "noopener,noreferrer",
      );

      // Keyboard Enter on row invokes onRowClick
      onRowClick.mockClear();
      fireEvent.keyDown(firstRow, { key: "Enter" });
      expect(onRowClick).toHaveBeenCalledWith(OPP_ROWS[0]);

      // Mobile 3-line card renders Title + Metric + Subtitle + Status + Date and activates on tap
      const mobileList = screen.getByTestId("datagrid-mobile-list");
      const mobileCard = within(mobileList).getByTestId("mobile-row-card-opp-2");
      expect(mobileCard).toHaveTextContent("Venue Booking Platform");
      expect(mobileCard).toHaveTextContent("1200000");
      expect(mobileCard).toHaveTextContent("Arena Group");
      expect(mobileCard).toHaveTextContent("Proposal");
      expect(mobileCard).toHaveTextContent("22 Dec 2026");

      onRowClick.mockClear();
      fireEvent.click(within(mobileCard).getByText("Arena Group"));
      expect(onRowClick).toHaveBeenCalledWith(OPP_ROWS[1]);

      // Pure getRowHref (without onRowClick) navigates via router.push and rejects javascript: URLs
      rerender(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={OPP_ROWS}
            columns={OPP_COLUMNS}
            getRowHref={(item) =>
              item.id === "opp-1" ? "/crm/opportunities/opp-1" : `${"java"}script:alert(1)`
            }
          />
        </I18nProvider>,
      );

      const cleanTable = screen.getByRole("table");
      const safeRow = within(cleanTable).getByText("Academy Expansion").closest("tr")!;
      const unsafeRow = within(cleanTable).getByText("Venue Booking Platform").closest("tr")!;
      expect(safeRow).toHaveClass("cursor-pointer");
      expect(unsafeRow).not.toHaveClass("cursor-pointer");

      fireEvent.click(safeRow);
      expect(mockRouterPush).toHaveBeenCalledWith("/crm/opportunities/opp-1");

      // Direct unit check on isInteractiveEventTarget for switch/menuitem/data-stop-row-click
      const switchEl = document.createElement("div");
      switchEl.setAttribute("role", "switch");
      const stopEl = document.createElement("span");
      stopEl.setAttribute("data-stop-row-click", "true");
      const plainEl = document.createElement("span");
      expect(isInteractiveEventTarget(switchEl, null)).toBe(true);
      expect(isInteractiveEventTarget(stopEl, null)).toBe(true);
      expect(isInteractiveEventTarget(plainEl, null)).toBe(false);
    } finally {
      openSpy.mockRestore();
    }
  });

  it("applies responsive breakpoint column tiers without mutating persisted user visibility and supports RTL Arabic", () => {
    let resizeCallback: ResizeObserverCallback | null = null;
    const origRO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) {
        resizeCallback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;

    try {
      const storageKey = "scripe:datagrid:v1:t-1:u-1:crm.opps";
      storage.set(
        storageKey,
        JSON.stringify({
          columnVisibility: {
            name: true,
            account: true,
            stage: true,
            amount: true,
            closeDate: true,
            probability: true,
            owner: true,
            source: false,
          },
          columnOrder: OPP_COLUMNS.map((c) => c.key),
          columnSizing: {},
          density: "comfortable",
        }),
      );

      const { container, rerender } = render(
        <I18nProvider key="en" initialLanguage="en">
          <TanStackCrudTable
            tableId="crm.opps"
            data={OPP_ROWS}
            columns={OPP_COLUMNS}
            enableResponsiveColumns
          />
        </I18nProvider>,
      );

      const table = screen.getByRole("table");
      const desktopWrap = container.querySelector(
        "[data-scripe-grid-surface] > div.md\\:block",
      ) as HTMLElement;

      // 1440+: shows core + secondary + non-hidden detail (`Account`)
      Object.defineProperty(desktopWrap, "clientWidth", { value: 1440, configurable: true });
      act(() => {
        resizeCallback?.([] as ResizeObserverEntry[], {} as ResizeObserver);
      });
      expect(within(table).getByRole("columnheader", { name: "Account" })).toBeInTheDocument();
      expect(within(table).getByRole("columnheader", { name: "Probability" })).toBeInTheDocument();

      // 1024–1439: shows core + secondary, hides detail (`Account`)
      Object.defineProperty(desktopWrap, "clientWidth", { value: 1280, configurable: true });
      act(() => {
        resizeCallback?.([] as ResizeObserverEntry[], {} as ResizeObserver);
      });
      expect(
        within(table).queryByRole("columnheader", { name: "Account" }),
      ).not.toBeInTheDocument();
      expect(within(table).getByRole("columnheader", { name: "Probability" })).toBeInTheDocument();

      // 768–1023: shows top 4 core cols, hides secondary (`Probability`, `Owner`) & detail (`Account`)
      Object.defineProperty(desktopWrap, "clientWidth", { value: 768, configurable: true });
      act(() => {
        resizeCallback?.([] as ResizeObserverEntry[], {} as ResizeObserver);
      });
      expect(within(table).getByRole("columnheader", { name: "Opportunity" })).toBeInTheDocument();
      expect(within(table).getByRole("columnheader", { name: "Close date" })).toBeInTheDocument();
      expect(
        within(table).queryByRole("columnheader", { name: "Probability" }),
      ).not.toBeInTheDocument();

      // Persisted localStorage visibility was NOT overwritten during resize!
      const persistedAfterResize = JSON.parse(storage.get(storageKey)!);
      expect(persistedAfterResize.columnVisibility.account).toBe(true);
      expect(persistedAfterResize.columnVisibility.probability).toBe(true);

      // Resizing back to 1440 restores Account and Probability automatically
      Object.defineProperty(desktopWrap, "clientWidth", { value: 1440, configurable: true });
      act(() => {
        resizeCallback?.([] as ResizeObserverEntry[], {} as ResizeObserver);
      });
      expect(within(table).getByRole("columnheader", { name: "Account" })).toBeInTheDocument();
      expect(within(table).getByRole("columnheader", { name: "Probability" })).toBeInTheDocument();

      // Arabic RTL parity
      rerender(
        <I18nProvider key="ar" initialLanguage="ar">
          <TanStackCrudTable
            tableId="crm.opps"
            data={OPP_ROWS}
            columns={OPP_COLUMNS}
            enableResponsiveColumns
            enableDensityToggle={false}
          />
        </I18nProvider>,
      );
      expect(container.firstElementChild).toHaveAttribute("dir", "rtl");
      expect(screen.getByTestId("datagrid-columns-trigger")).toHaveTextContent("الأعمدة");
      expect(screen.getByTestId("datagrid-sort-trigger")).toHaveTextContent("ترتيب");

      // Density option is omitted when enableDensityToggle is false, and mobile View options chevrons rotate in RTL
      fireEvent.click(screen.getByTestId("datagrid-mobile-more-trigger"));
      const rtlSheet = screen.getByRole("dialog");
      expect(
        within(rtlSheet).queryByRole("button", { name: /كثافة الجدول/i }),
      ).not.toBeInTheDocument();
      const sortOptionBtn = within(rtlSheet).getByRole("button", { name: /الترتيب حسب/i });
      const chevronSvg = sortOptionBtn.querySelectorAll("svg")[1];
      expect(chevronSvg).toHaveClass("rtl:rotate-180");
    } finally {
      globalThis.ResizeObserver = origRO;
    }
  });

  it("enforces zero-h-scroll width budget, clamps narrow primary cells, preserves mobile close dates, avoids empty Line 2 spacers, and highlights case-insensitive active sort", () => {
    const resizeCallbacks = new Set<ResizeObserverCallback>();
    const origRO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        resizeCallbacks.add(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        resizeCallbacks.delete(this.cb);
      }
    } as unknown as typeof ResizeObserver;

    try {
      const CRM_LIKE_COLS: DataGridColumn<OppItem>[] = [
        {
          key: "name",
          label: "Deal Title",
          locked: true,
          sortable: true,
          priority: "core",
          minWidth: 250,
        },
        { key: "stage", label: "Stage", sortable: true, priority: "core", minWidth: 110 },
        {
          key: "status",
          label: "Status",
          sortable: true,
          priority: "core",
          minWidth: 90,
          render: () => "Open",
        },
        {
          key: "amount",
          label: "Estimated Amount",
          numeric: true,
          sortable: true,
          priority: "core",
          minWidth: 115,
        },
        {
          key: "closeDate",
          label: "Target Close",
          sortable: true,
          priority: "secondary",
          minWidth: 115,
        },
        { key: "owner", label: "Owner", priority: "secondary", minWidth: 130 },
      ];

      const { container, rerender } = render(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            tableId="crm.opps.budget"
            data={OPP_ROWS}
            columns={CRM_LIKE_COLS}
            selectable
            selectedIds={[]}
            onSelectItem={vi.fn()}
            actions={[{ label: "Inspect", onClick: vi.fn() }]}
            enableResponsiveColumns
            onSearch={vi.fn()}
            sortColumn="Amount"
            sortDirection="desc"
            onSortChange={vi.fn()}
          />
        </I18nProvider>,
      );

      // Search input keeps protected min-w-[140px] flex-1 max-w-sm
      const searchWrapper = screen.getByRole("textbox").parentElement as HTMLElement;
      expect(searchWrapper).toHaveClass("min-w-[140px]", "flex-1", "max-w-sm");

      // Columns panel uses enlarged max-h-[340px] list height
      fireEvent.click(screen.getByTestId("datagrid-columns-trigger"));
      const colList = screen.getByTestId("columns-panel-row-name").parentElement as HTMLElement;
      expect(colList).toHaveClass("max-h-[340px]");
      fireEvent.keyDown(document.body, { key: "Escape" });

      // Sort popover matches PascalCase `sortColumn="Amount"` case-insensitively with Lime wash & checkmark
      fireEvent.click(screen.getByTestId("datagrid-sort-trigger"));
      const amountSortRow = screen
        .getAllByRole("button", { name: "Estimated Amount" })
        .map((button) => button.closest("[data-active='true']"))
        .find((el): el is HTMLElement => el instanceof HTMLElement)!;
      expect(amountSortRow).toBeInTheDocument();
      expect(amountSortRow).toHaveClass("bg-nx-accent-wash", "text-nx-accent");
      expect(within(amountSortRow).getByRole("button", { name: /Descending/i })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      fireEvent.keyDown(document.body, { key: "Escape" });

      // Simulate constrained 614px tablet container width
      const desktopWrap = container.querySelector(
        "[data-scripe-grid-surface] > div.md\\:block",
      ) as HTMLElement;
      Object.defineProperty(desktopWrap, "clientWidth", { value: 614, configurable: true });
      act(() => {
        for (const cb of Array.from(resizeCallbacks)) {
          cb([] as ResizeObserverEntry[], {} as ResizeObserver);
        }
      });

      const table = screen.getByRole("table");
      // Locked primary + numeric currency column + stage stay visible while `Status`, `Target Close`, `Owner` trim away to prevent horizontal overflow
      expect(within(table).getByRole("columnheader", { name: "Deal Title" })).toBeInTheDocument();
      expect(
        within(table).getByRole("columnheader", { name: "Estimated Amount" }),
      ).toBeInTheDocument();
      expect(
        within(table).queryByRole("columnheader", { name: "Target Close" }),
      ).not.toBeInTheDocument();
      expect(within(table).queryByRole("columnheader", { name: "Status" })).not.toBeInTheDocument();

      // Primary header & cell clamp hardcoded minWidth: 250 down to 144px on narrow container and allow truncation
      const dealHead = within(table).getByRole("columnheader", { name: "Deal Title" });
      expect(dealHead.style.minWidth).toBe("144px");
      const firstRowCell = within(table)
        .getByText("Academy Expansion")
        .closest("td") as HTMLElement;
      expect(firstRowCell.style.minWidth).toBe("144px");
      expect(firstRowCell).toHaveClass("min-w-0", "[&>*]:min-w-0!");

      // Direct budget check on 7-column Opportunities layout at 1126px (`+32px` cell padding overhead trims `ownerUserId` so scrollWidth <= clientWidth)
      const laptopCols: DataGridColumn<Record<string, unknown>>[] = [
        {
          key: "title",
          label: "Deal Title",
          locked: true,
          sortable: true,
          priority: "core",
          minWidth: 165,
        },
        { key: "stageKey", label: "Stage", sortable: true, priority: "core", minWidth: 110 },
        {
          key: "estimatedAmount",
          label: "Estimated Amount",
          numeric: true,
          sortable: true,
          priority: "core",
          minWidth: 115,
        },
        { key: "status", label: "Status", sortable: true, priority: "secondary", minWidth: 90 },
        {
          key: "probability",
          label: "Probability",
          sortable: true,
          priority: "secondary",
          minWidth: 115,
        },
        {
          key: "targetCloseDate",
          label: "Target Close",
          sortable: true,
          priority: "secondary",
          minWidth: 115,
        },
        { key: "ownerUserId", label: "Owner", priority: "secondary", minWidth: 130 },
      ];
      const laptopVis = resolveEffectiveColumnVisibility({
        orderedColumns: laptopCols,
        persistedVisibility: {},
        enableResponsiveColumns: true,
        containerWidth: 1126,
        reservedWidthPx: 116,
      });
      expect(laptopVis.title).toBe(true);
      expect(laptopVis.stageKey).toBe(true);
      expect(laptopVis.estimatedAmount).toBe(true);
      expect(laptopVis.ownerUserId).toBe(false);

      // Mobile card STILL renders Target Close even though desktop container width hid secondary columns!
      const mobileList = screen.getByTestId("datagrid-mobile-list");
      const mobileCard = within(mobileList).getByTestId("mobile-row-card-opp-1");
      expect(mobileCard).toHaveTextContent("15 Dec 2026");
      expect(mobileCard).toHaveTextContent("Nour Hassan");
      // Primary title wrapper allows multi-line wrapping (`break-words`) rather than hard single-line `truncate`
      expect(within(mobileCard).getByText("Academy Expansion")).toHaveClass(
        "break-words",
        "line-clamp-2",
      );

      // Verify empty Line 2 spacer is omitted when no subtitle column exists (only status + date + actions)
      rerender(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={OPP_ROWS}
            columns={[
              { key: "name", label: "Deal Title", locked: true, priority: "core" },
              { key: "stage", label: "Stage", priority: "core" },
              { key: "status", label: "Status", priority: "core" },
              { key: "amount", label: "Estimated Amount", numeric: true, priority: "core" },
              { key: "closeDate", label: "Target Close", priority: "secondary" },
            ]}
            actions={[{ label: "Inspect", onClick: vi.fn() }]}
          />
        </I18nProvider>,
      );
      const compactCard = within(screen.getByTestId("datagrid-mobile-list")).getByTestId(
        "mobile-row-card-opp-1",
      );
      // Status column is NOT pushed into Line 2; Actions sits on Line 3 with Target Close (`15 Dec 2026`)
      expect(compactCard).not.toHaveTextContent("QualifiedActive");
      expect(compactCard).toHaveTextContent("15 Dec 2026");
      const actionTrigger = within(compactCard).getByRole("button", { name: "Actions" });
      const line3Container = actionTrigger.parentElement?.parentElement as HTMLElement;
      expect(line3Container).toHaveTextContent("15 Dec 2026");
    } finally {
      globalThis.ResizeObserver = origRO;
    }
  });

  it("keeps secondary and detail columns visible in unmeasured jsdom (clientWidth === 0) even when window.innerWidth === 1024", () => {
    Object.defineProperty(window, "innerWidth", { value: 1024, configurable: true });
    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={OPP_ROWS}
          columns={[
            { key: "name", label: "Deal Title", locked: true, priority: "core", minWidth: 220 },
            { key: "account", label: "Account", priority: "detail", minWidth: 200 },
            { key: "stage", label: "Stage", priority: "core", minWidth: 160 },
            {
              key: "amount",
              label: "Estimated Amount",
              numeric: true,
              priority: "core",
              minWidth: 180,
            },
            { key: "closeDate", label: "Target Close", priority: "secondary", minWidth: 180 },
            { key: "probability", label: "Probability", priority: "secondary", minWidth: 180 },
            { key: "owner", label: "Owner", priority: "secondary", minWidth: 180 },
          ]}
          enableResponsiveColumns
        />
      </I18nProvider>,
    );

    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Account" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Target Close" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Probability" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Owner" })).toBeInTheDocument();
  });
});
