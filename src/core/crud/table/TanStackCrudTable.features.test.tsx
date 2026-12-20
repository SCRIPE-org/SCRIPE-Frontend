import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { useAppStore } from "@core/store/useAppStore";
import { TanStackCrudTable } from "./TanStackCrudTable";
import type { DataGridColumn } from "./types";

interface OpportunityRow {
  id: string;
  name: string;
  stage: string;
  owner: string;
  amount: number;
  probability: number;
  closeDate: string;
  region: string;
}

const SAMPLE_ROWS: OpportunityRow[] = [
  {
    id: "opp-1",
    name: "New Academy Program - Zamalek SC",
    stage: "Qualification",
    owner: "Mohamed Ali",
    amount: 600000,
    probability: 20,
    closeDate: "2026-12-31",
    region: "Cairo",
  },
  {
    id: "opp-2",
    name: "Multi-Sport Venue Partnership - Al Ahly",
    stage: "Proposal",
    owner: "Nour Hassan",
    amount: 1200000,
    probability: 60,
    closeDate: "2027-01-15",
    region: "Cairo",
  },
  {
    id: "opp-3",
    name: "Facility Management - City Club",
    stage: "Discovery",
    owner: "Ahmed Helmy",
    amount: 450000,
    probability: 30,
    closeDate: "2026-12-20",
    region: "Alexandria",
  },
];

describe("TanStackCrudTable DataGrid overhaul capabilities", () => {
  it("keeps expanded detail rows visible on virtualized pages without double-counting their height", () => {
    render(
      <TanStackCrudTable
        data={SAMPLE_ROWS}
        columns={[{ key: "name", label: "Opportunity" }]}
        enableVirtualization
        virtualizationThreshold={1}
        expandedRowIds={["opp-2"]}
        renderExpandedRow={(item) => <span>{item.owner}</span>}
      />,
    );

    expect(screen.getByTestId("expanded-row-opp-2")).toHaveTextContent("Nour Hassan");
  });

  it("renders one flush [data-scripe-grid-surface] frame enclosing toolbar, table, and fused footer", () => {
    const { container } = render(
      <TanStackCrudTable
        data={SAMPLE_ROWS}
        columns={[
          { key: "name", label: "Opportunity" },
          { key: "amount", label: "Value", numeric: true },
        ]}
        onSearch={vi.fn()}
        pagination={{
          itemsCount: 128,
          pageSize: 25,
          currentPage: 1,
          pagesCount: 6,
          onPageChange: vi.fn(),
          onPageSizeChange: vi.fn(),
        }}
        toolbarLeading={<span data-testid="leading-slot">Filters</span>}
        toolbarTrailing={<span data-testid="trailing-slot">ViewSwitch</span>}
      />,
    );

    const surface = container.querySelector("[data-scripe-grid-surface]");
    expect(surface).toBeInTheDocument();
    expect(surface).toHaveClass("rounded-nx-lg", "border", "border-nx-line", "bg-nx-surface");

    const toolbar = within(surface as HTMLElement).getByTestId("datagrid-toolbar");
    const table = within(surface as HTMLElement).getByRole("table");
    const footer = within(surface as HTMLElement).getByTestId("datagrid-footer");

    expect(toolbar).toBeInTheDocument();
    expect(table).toBeInTheDocument();
    expect(footer).toHaveClass("border-t", "border-nx-line");
    expect(within(toolbar).getByTestId("leading-slot")).toBeInTheDocument();
    expect(within(toolbar).getByTestId("trailing-slot")).toBeInTheDocument();
  });

  it("hides toolbar when hideToolbar is true", () => {
    render(
      <TanStackCrudTable
        data={SAMPLE_ROWS}
        columns={[
          { key: "name", label: "Opportunity" },
          { key: "stage", label: "Stage" },
        ]}
        onSearch={vi.fn()}
        enableDensityToggle
        hideToolbar
      />,
    );

    expect(screen.queryByTestId("datagrid-toolbar")).not.toBeInTheDocument();
  });

  it("applies numeric alignment to both TableHead and TableCell and honors explicit align overrides", () => {
    render(
      <TanStackCrudTable
        data={SAMPLE_ROWS}
        columns={[
          { key: "name", label: "Opportunity" },
          { key: "amount", label: "Value", numeric: true },
          { key: "probability", label: "Prob", numeric: true, align: "center" },
        ]}
      />,
    );

    const table = screen.getByRole("table");
    const valueHead = within(table).getByRole("columnheader", { name: "Value" });
    expect(valueHead).toHaveClass("text-end", "tabular-nums");

    const probHead = within(table).getByRole("columnheader", { name: "Prob" });
    expect(probHead).toHaveClass("text-center", "tabular-nums");

    const valueCell = within(table).getByText("600000").closest("td");
    expect(valueCell).toHaveClass("text-end", "tabular-nums");

    const probCell = within(table).getByText("20").closest("td");
    expect(probCell).toHaveClass("text-center", "tabular-nums");
  });

  it("computes cumulative multi-column sticky pin offsets including selection checkbox", () => {
    const pinnedCols: DataGridColumn<OpportunityRow>[] = [
      { key: "name", label: "Opportunity", pin: "left", width: "160px" },
      { key: "stage", label: "Stage", pin: "left", width: "120px" },
      { key: "owner", label: "Owner" },
      { key: "amount", label: "Value", pin: "right", width: "110px", numeric: true },
    ];

    render(
      <TanStackCrudTable
        data={SAMPLE_ROWS}
        columns={pinnedCols}
        selectable
        selectedIds={[]}
        onSelectionChange={vi.fn()}
        actions={[{ label: "Inspect", onClick: vi.fn() }]}
      />,
    );

    const table = screen.getByRole("table");
    const selectAllHead = within(table).getByLabelText("Select all rows").closest("th");
    const nameHead = within(table).getByRole("columnheader", { name: "Opportunity" });
    const stageHead = within(table).getByRole("columnheader", { name: "Stage" });
    const amountHead = within(table).getByRole("columnheader", { name: "Value" });
    const actionsHead = within(table).getByRole("columnheader", { name: "Actions" });

    expect(selectAllHead).toHaveClass("sticky", "start-0");
    expect(selectAllHead?.style.insetInlineStart).toBe("0px");

    // 48px selection width -> Opportunity pinned at 48px
    expect(nameHead).toHaveClass("sticky");
    expect(nameHead.style.insetInlineStart).toBe("48px");

    // 48px + 160px = 208px -> Stage pinned at 208px
    expect(stageHead).toHaveClass("sticky");
    expect(stageHead.style.insetInlineStart).toBe("208px");

    // Sticky actions at 0px -> Value pinned right at 64px
    expect(actionsHead).toHaveClass("sticky", "end-0");
    expect(actionsHead.style.insetInlineEnd).toBe("0px");
    expect(amountHead).toHaveClass("sticky");
    expect(amountHead.style.insetInlineEnd).toBe("64px");
  });

  it("supports responsive column priority tiers, defaultHidden, manual persistence, and column reset", () => {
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
      const cols: DataGridColumn<OpportunityRow>[] = [
        { key: "name", label: "Opportunity", priority: "core" },
        { key: "stage", label: "Stage", priority: "secondary" },
        { key: "region", label: "Region", priority: "detail" },
        { key: "closeDate", label: "Close Date", defaultHidden: true },
      ];

      const { container } = render(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable data={SAMPLE_ROWS} columns={cols} enableResponsiveColumns />
        </I18nProvider>,
      );

      const table = screen.getByRole("table");
      // `defaultHidden` hides Close Date immediately on initial mount
      expect(
        within(table).queryByRole("columnheader", { name: "Close Date" }),
      ).not.toBeInTheDocument();
      expect(within(table).getByRole("columnheader", { name: "Stage" })).toBeInTheDocument();

      // Simulate narrow container width (820px -> hides both secondary and detail)
      const desktopWrapper = container.querySelector(
        "[data-scripe-grid-surface] > div.md\\:block",
      ) as HTMLElement;
      Object.defineProperty(desktopWrapper, "clientWidth", { value: 820, configurable: true });
      act(() => {
        resizeCallback?.([] as unknown as ResizeObserverEntry[], {} as ResizeObserver);
      });

      expect(within(table).getByRole("columnheader", { name: "Opportunity" })).toBeInTheDocument();
      expect(within(table).queryByRole("columnheader", { name: "Stage" })).not.toBeInTheDocument();
      expect(within(table).queryByRole("columnheader", { name: "Region" })).not.toBeInTheDocument();

      // Open Columns popover and manually enable Close Date + Stage
      fireEvent.click(screen.getByRole("button", { name: /columns/i }));
      const stageCheckbox = screen.getByRole("checkbox", { name: "Stage" });
      fireEvent.click(stageCheckbox);
      expect(within(table).getByRole("columnheader", { name: "Stage" })).toBeInTheDocument();

      // Restore default columns restores responsive + defaultHidden state
      fireEvent.click(screen.getByRole("button", { name: /restore default columns/i }));
      expect(within(table).queryByRole("columnheader", { name: "Stage" })).not.toBeInTheDocument();
      expect(
        within(table).queryByRole("columnheader", { name: "Close Date" }),
      ).not.toBeInTheDocument();
    } finally {
      globalThis.ResizeObserver = origRO;
    }
  });

  it("supports pointer and keyboard column resizing clamped to minWidth and maxWidth", () => {
    const onColumnWidthsChange = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Opportunity", width: "200px", minWidth: 140, maxWidth: 260 },
            { key: "stage", label: "Stage", resizable: false },
          ]}
          enableColumnResizing
          onColumnWidthsChange={onColumnWidthsChange}
        />
      </I18nProvider>,
    );

    expect(screen.getByTestId("resize-handle-name")).toBeInTheDocument();
    expect(screen.queryByTestId("resize-handle-stage")).not.toBeInTheDocument();

    const handle = screen.getByTestId("resize-handle-name");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 216 });

    fireEvent.keyDown(handle, { key: "End" });
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 260 });

    fireEvent.keyDown(handle, { key: "Home" });
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 140 });

    // Pointer drag beyond maxWidth clamps cleanly at 260
    fireEvent.pointerDown(handle, { clientX: 100 });
    fireEvent.pointerMove(window, { clientX: 400 });
    fireEvent.pointerUp(window);
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 260 });
  });

  it("keeps an active resize scoped to its pointer and current controlled widths in RTL", () => {
    const onColumnWidthsChange = vi.fn();
    const table = (stage: number) => (
      <I18nProvider initialLanguage="ar">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Name" },
            { key: "stage", label: "Stage" },
          ]}
          enableColumnResizing
          columnWidths={{ name: 200, stage }}
          onColumnWidthsChange={onColumnWidthsChange}
        />
      </I18nProvider>
    );
    const { rerender, unmount } = render(table(140));
    function pointer(target: EventTarget, type: string, id: number, x: number) {
      const event = new MouseEvent(type, { clientX: x, bubbles: true });
      Object.defineProperty(event, "pointerId", { value: id });
      fireEvent(target as HTMLElement, event);
    }
    const handle = screen.getByTestId("resize-handle-name");
    pointer(handle, "pointerdown", 1, 120);
    pointer(window, "pointermove", 2, 100);
    expect(onColumnWidthsChange).not.toHaveBeenCalled();
    pointer(window, "pointerup", 2, 100);
    rerender(table(185));
    pointer(window, "pointermove", 1, 90);
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 230, stage: 185 });
    pointer(window, "pointercancel", 1, 90);
    pointer(window, "pointermove", 1, 80);
    expect(onColumnWidthsChange).toHaveBeenCalledTimes(1);
    pointer(handle, "pointerdown", 3, 130);
    pointer(window, "pointermove", 3, 140);
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 190, stage: 185 });
    unmount();
    pointer(window, "pointermove", 3, 160);
    expect(onColumnWidthsChange).toHaveBeenCalledTimes(2);
  });

  it("supports defaultHidden without responsive mode and mirrors keyboard column resizing in RTL", () => {
    const onColumnWidthsChange = vi.fn();
    render(
      <I18nProvider key="rtl-resize" initialLanguage="ar">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Opportunity", width: "200px", minWidth: 140, maxWidth: 280 },
            { key: "region", label: "Region", defaultHidden: true },
          ]}
          enableColumnResizing
          onColumnWidthsChange={onColumnWidthsChange}
        />
      </I18nProvider>,
    );

    const table = screen.getByRole("table");
    expect(within(table).queryByRole("columnheader", { name: "Region" })).not.toBeInTheDocument();

    const handle = screen.getByTestId("resize-handle-name");
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 216 });
  });

  it("switches density between comfortable and compact, sets data-density, and fires onDensityChange", async () => {
    const onDensityChange = vi.fn();
    const { container } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Opportunity" },
            { key: "stage", label: "Stage" },
          ]}
          enableDensityToggle
          onDensityChange={onDensityChange}
        />
      </I18nProvider>,
    );

    const root = container.firstElementChild as HTMLElement;
    const surface = container.querySelector("[data-scripe-grid-surface]") as HTMLElement;
    expect(root).toHaveAttribute("data-density", "comfortable");
    expect(surface).toHaveAttribute("data-density", "comfortable");

    const moreBtn = screen.getByTestId("datagrid-more-trigger");
    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);

    const densityTrigger = await screen.findByRole("menuitem", { name: /table density/i });
    fireEvent.pointerMove(densityTrigger);
    fireEvent.click(densityTrigger);

    const compactOption = await screen.findByRole("menuitemradio", { name: /compact/i });
    fireEvent.click(compactOption);

    expect(onDensityChange).toHaveBeenCalledWith("compact");
    expect(root).toHaveAttribute("data-density", "compact");
    expect(surface).toHaveAttribute("data-density", "compact");
  });

  it("renders inline contextual bulk action bar, groupBy section headers, and expandable row details", async () => {
    const bulkHandler = vi.fn().mockResolvedValue(undefined);
    const onClearSelection = vi.fn();

    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Opportunity" },
            { key: "region", label: "Region", groupable: true },
          ]}
          selectable
          selectedIds={["opp-1", "opp-2"]}
          bulkActions={[{ label: "Archive ({count})", onClick: bulkHandler }]}
          onClearSelection={onClearSelection}
          groupBy="region"
          renderExpandedRow={(item) => (
            <div data-testid={`expanded-detail-${item.id}`}>Owner: {item.owner}</div>
          )}
        />
      </I18nProvider>,
    );

    const bulkBar = screen.getByTestId("datagrid-bulk-bar");
    expect(bulkBar).toHaveTextContent(/2 selected/i);
    fireEvent.click(within(bulkBar).getByRole("button", { name: "Archive (2)" }));
    expect(bulkHandler).toHaveBeenCalledWith(["opp-1", "opp-2"]);

    fireEvent.click(within(bulkBar).getByRole("button", { name: /clear selection/i }));
    expect(onClearSelection).toHaveBeenCalledTimes(1);

    // Group dividers render for Cairo (2) and Alexandria (1)
    const cairoDivider = screen.getByTestId("group-divider-Cairo");
    const alexDivider = screen.getByTestId("group-divider-Alexandria");
    expect(cairoDivider).toHaveTextContent("Cairo");
    expect(cairoDivider).toHaveTextContent("2");
    expect(alexDivider).toHaveTextContent("Alexandria");
    expect(alexDivider).toHaveTextContent("1");

    // Expand row detail on opp-1
    const table = screen.getByRole("table");
    const expandButtons = within(table).getAllByRole("button", { name: /expand/i });
    fireEvent.click(expandButtons[0]);
    expect(screen.getByTestId("expanded-detail-opp-1")).toHaveTextContent("Owner: Mohamed Ali");

    // Collapse Cairo group hides its rows
    fireEvent.click(within(cairoDivider).getByRole("button"));
    expect(screen.queryByTestId("expanded-detail-opp-1")).not.toBeInTheDocument();
  });

  it("renders sleek 3-line mobile cards with metric, subtitle, status pill, and detail suppression", () => {
    render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={[SAMPLE_ROWS[0]]}
          columns={[
            { key: "name", label: "Opportunity" },
            { key: "stage", label: "Stage" },
            { key: "owner", label: "Owner" },
            { key: "amount", label: "Value", numeric: true },
            { key: "region", label: "Region", priority: "detail" },
          ]}
        />
      </I18nProvider>,
    );

    const mobileList = screen.getByTestId("datagrid-mobile-list");
    const card = within(mobileList).getByTestId("mobile-row-card-opp-1");
    expect(card).toHaveTextContent("New Academy Program - Zamalek SC");
    expect(card).toHaveTextContent("600000");
    expect(card).toHaveTextContent("Mohamed Ali");
    expect(card).toHaveTextContent("Qualification");
    // Secondary detail field stays out of the sleek 3-line card
    expect(within(card).queryByText("Cairo")).not.toBeInTheDocument();
  });

  it("applies non-inverted maskImage horizontal scroll fades in LTR and RTL without bg-gradient", () => {
    const { container, rerender } = render(
      <I18nProvider key="ltr" initialLanguage="en">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Opportunity" },
            { key: "stage", label: "Stage" },
          ]}
        />
      </I18nProvider>,
    );

    const scrollContainer = container.querySelector(".overflow-auto") as HTMLElement;
    Object.defineProperty(scrollContainer, "scrollWidth", { value: 1200, configurable: true });
    Object.defineProperty(scrollContainer, "clientWidth", { value: 600, configurable: true });
    Object.defineProperty(scrollContainer, "scrollLeft", { value: 120, configurable: true });

    act(() => {
      fireEvent.scroll(scrollContainer);
    });

    const startFadeLtr = container.querySelector('[data-scroll-fade="start"]') as HTMLElement;
    const endFadeLtr = container.querySelector('[data-scroll-fade="end"]') as HTMLElement;
    expect(startFadeLtr).toBeInTheDocument();
    expect(endFadeLtr).toBeInTheDocument();
    expect(startFadeLtr.style.maskImage).toBe("linear-gradient(to right, black, transparent)"); // taste-skill-ignore
    expect(endFadeLtr.style.maskImage).toBe("linear-gradient(to left, black, transparent)"); // taste-skill-ignore
    expect(container.innerHTML).not.toContain("bg-gradient-"); // taste-skill-ignore

    rerender(
      <I18nProvider key="rtl" initialLanguage="ar">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Opportunity" },
            { key: "stage", label: "Stage" },
          ]}
        />
      </I18nProvider>,
    );

    const scrollContainerRtl = container.querySelector(".overflow-auto") as HTMLElement;
    Object.defineProperty(scrollContainerRtl, "scrollWidth", { value: 1200, configurable: true });
    Object.defineProperty(scrollContainerRtl, "clientWidth", { value: 600, configurable: true });
    Object.defineProperty(scrollContainerRtl, "scrollLeft", { value: -120, configurable: true });

    act(() => {
      fireEvent.scroll(scrollContainerRtl);
    });

    const startFadeRtl = container.querySelector('[data-scroll-fade="start"]') as HTMLElement;
    const endFadeRtl = container.querySelector('[data-scroll-fade="end"]') as HTMLElement;
    expect(startFadeRtl).toBeInTheDocument();
    expect(endFadeRtl).toBeInTheDocument();
    expect(startFadeRtl.style.maskImage).toBe("linear-gradient(to left, black, transparent)"); // taste-skill-ignore
    expect(endFadeRtl.style.maskImage).toBe("linear-gradient(to right, black, transparent)"); // taste-skill-ignore
  });

  it("enforces RBAC on toolbar bulkActions and suppresses empty bulk bar for unauthorized users", () => {
    const prevPermissions = useAppStore.getState().permissions;
    useAppStore.setState({ permissions: ["crm.opportunities.read"] as never[] });

    try {
      const { rerender } = render(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={SAMPLE_ROWS}
            columns={[
              { key: "name", label: "Opportunity" },
              { key: "stage", label: "Stage" },
            ]}
            selectable
            selectedIds={["opp-1"]}
            bulkActions={[
              {
                label: "Delete Selected ({count})",
                requiredPermission: "crm.opportunities.delete" as never,
                onClick: vi.fn().mockResolvedValue(undefined),
              },
            ]}
          />
        </I18nProvider>,
      );

      expect(screen.queryByTestId("datagrid-bulk-bar")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Delete Selected/i })).not.toBeInTheDocument();

      // Mixed permissions: permitted action renders, restricted action stays hidden
      useAppStore.setState({
        permissions: ["crm.opportunities.read", "crm.opportunities.export"] as never[],
      });
      rerender(
        <I18nProvider initialLanguage="en">
          <TanStackCrudTable
            data={SAMPLE_ROWS}
            columns={[
              { key: "name", label: "Opportunity" },
              { key: "stage", label: "Stage" },
            ]}
            selectable
            selectedIds={["opp-1"]}
            bulkActions={[
              {
                label: "Delete Selected ({count})",
                requiredPermission: "crm.opportunities.delete" as never,
                onClick: vi.fn().mockResolvedValue(undefined),
              },
              {
                label: "Export Selected ({count})",
                requiredPermission: "crm.opportunities.export" as never,
                onClick: vi.fn().mockResolvedValue(undefined),
              },
            ]}
            onClearSelection={vi.fn()}
          />
        </I18nProvider>,
      );

      expect(screen.getByTestId("datagrid-bulk-bar")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Delete Selected/i })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Export Selected/i })).toBeInTheDocument();
    } finally {
      useAppStore.setState({ permissions: prevPermissions });
    }
  });

  it("maps legacy hideOnMobile/hideWhenSplit to detail tier, guards collapsedGroups with Object.hasOwn, and scopes column checkbox IDs uniquely", async () => {
    const resizeCallbacks: ResizeObserverCallback[] = [];
    class ResponsiveMockObserver {
      constructor(cb: ResizeObserverCallback) {
        resizeCallbacks.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    const prevObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = ResponsiveMockObserver as unknown as typeof ResizeObserver;

    try {
      const protoRows = [
        { ...SAMPLE_ROWS[0], region: "toString" },
        { ...SAMPLE_ROWS[1], region: "Cairo" },
      ];

      const { container } = render(
        <I18nProvider initialLanguage="en">
          <div>
            <TanStackCrudTable
              data={protoRows}
              columns={[
                { key: "name", label: "Opportunity" },
                { key: "stage", label: "Stage", hideOnMobile: true },
                { key: "owner", label: "Owner", hideWhenSplit: true },
                { key: "region", label: "Region", groupable: true },
              ]}
              enableResponsiveColumns
              enableColumnVisibility
              groupBy="region"
            />
            <TanStackCrudTable
              data={SAMPLE_ROWS}
              columns={[
                { key: "name", label: "Opportunity" },
                { key: "stage", label: "Stage" },
              ]}
              enableColumnVisibility
            />
          </div>
        </I18nProvider>,
      );

      const firstSurface = container.querySelectorAll(
        "[data-scripe-grid-surface]",
      )[0] as HTMLElement;
      const firstTable = within(firstSurface).getByRole("table");

      // Group named "toString" must NOT collapse by inheriting Object.prototype.toString
      // and must toggle cleanly between collapsed and expanded on first click.
      expect(within(firstTable).getByText("New Academy Program - Zamalek SC")).toBeInTheDocument();
      const protoGroupBtn = within(
        within(firstTable).getByTestId("group-divider-toString"),
      ).getByRole("button");
      expect(protoGroupBtn).toHaveAttribute("aria-expanded", "true");
      fireEvent.click(protoGroupBtn);
      expect(protoGroupBtn).toHaveAttribute("aria-expanded", "false");
      expect(
        within(firstTable).queryByText("New Academy Program - Zamalek SC"),
      ).not.toBeInTheDocument();
      fireEvent.click(protoGroupBtn);
      expect(protoGroupBtn).toHaveAttribute("aria-expanded", "true");
      expect(within(firstTable).getByText("New Academy Program - Zamalek SC")).toBeInTheDocument();

      // Narrow container (1024px) auto-hides legacy hideOnMobile / hideWhenSplit columns as detail tier
      const desktopWrap = firstSurface.querySelector(".hidden.min-w-0.md\\:block") as HTMLElement;
      Object.defineProperty(desktopWrap, "clientWidth", { value: 1024, configurable: true });
      act(() => {
        for (const cb of resizeCallbacks) {
          cb([] as ResizeObserverEntry[], {} as ResizeObserver);
        }
      });

      expect(
        within(firstTable).queryByRole("columnheader", { name: "Stage" }),
      ).not.toBeInTheDocument();
      expect(
        within(firstTable).queryByRole("columnheader", { name: "Owner" }),
      ).not.toBeInTheDocument();
      expect(
        within(firstTable).getByRole("columnheader", { name: "Opportunity" }),
      ).toBeInTheDocument();

      // Multi-table pages do not produce duplicate column-visibility checkbox IDs
      const colButtons = screen.getAllByRole("button", { name: /columns/i });
      fireEvent.pointerDown(colButtons[0]);
      fireEvent.click(colButtons[0]);
      const firstIds = Array.from(document.querySelectorAll('[id*="-col-vis-"]')).map(
        (el) => el.id,
      );
      fireEvent.keyDown(document.body, { key: "Escape" });

      fireEvent.pointerDown(colButtons[1]);
      fireEvent.click(colButtons[1]);
      const secondIds = Array.from(document.querySelectorAll('[id*="-col-vis-"]')).map(
        (el) => el.id,
      );

      const allIds = [...firstIds, ...secondIds];
      expect(firstIds.length).toBeGreaterThan(0);
      expect(secondIds.length).toBeGreaterThan(0);
      expect(new Set(allIds).size).toBe(allIds.length);
    } finally {
      globalThis.ResizeObserver = prevObserver;
    }
  });

  it("renders a hairline start divider on sticky Actions th/td cells when horizontal overflow is active", () => {
    const { container } = render(
      <I18nProvider initialLanguage="en">
        <TanStackCrudTable
          data={SAMPLE_ROWS}
          columns={[
            { key: "name", label: "Opportunity" },
            { key: "stage", label: "Stage" },
          ]}
          actions={[{ label: "Edit", onClick: vi.fn() }]}
          stickyActions
        />
      </I18nProvider>,
    );

    const table = screen.getByRole("table");
    const actionsHead = within(table).getByRole("columnheader", { name: "Actions" });
    const actionsCell = within(table).getAllByRole("button", { name: "Actions" })[0].closest("td")!;

    // No horizontal overflow -> flush sticky Actions without extra vertical divider
    expect(actionsHead).toHaveClass("sticky", "end-0");
    expect(actionsHead).not.toHaveClass("border-s", "border-nx-line");
    expect(actionsCell).not.toHaveClass("border-s", "border-nx-line");

    const scrollContainer = container.querySelector(".overflow-auto") as HTMLElement;
    Object.defineProperty(scrollContainer, "scrollWidth", { value: 1400, configurable: true });
    Object.defineProperty(scrollContainer, "clientWidth", { value: 1000, configurable: true });
    Object.defineProperty(scrollContainer, "scrollLeft", { value: 0, configurable: true });

    act(() => {
      fireEvent.scroll(scrollContainer);
    });

    expect(actionsHead).toHaveClass("sticky", "end-0", "border-s", "border-nx-line");
    expect(actionsCell).toHaveClass("sticky", "end-0", "border-s", "border-nx-line");
    expect(container.innerHTML).not.toMatch(/border-nx-line\/\d+/);
  });
});
