import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Coins, Handshake, BarChart3, Target } from "lucide-react";
import { en as coreEn } from "@core/locales/en";
import { ar as coreAr } from "@core/locales/ar";
import { Button } from "@core/ui/button";
import { SettingsContext, createFallbackSettings } from "@core/providers/settings-provider";
import { GenericCrudView, KpiCompactStrip, type CrudSavedView } from "./generic-crud-view";

let mockLanguage: "en" | "ar" = "en";
let deniedPermissions = new Set<string>();

function lookupKey(dict: Record<string, unknown>, key: string): string | undefined {
  let current: unknown = dict;
  for (const part of key.split(".")) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" ? current : undefined;
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLanguage,
    direction: mockLanguage === "ar" ? ("rtl" as const) : ("ltr" as const),
    setLanguage: vi.fn(),
    t: (key: string, params?: Record<string, string | number>) => {
      const dict = (mockLanguage === "ar" ? coreAr : coreEn) as unknown as Record<string, unknown>;
      const resolved = lookupKey(dict, key);
      const template =
        resolved ?? (typeof params?.defaultValue === "string" ? params.defaultValue : key);
      if (!params) return template;
      return template.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (match, doubleKey, singleKey) => {
        const paramKey = doubleKey ?? singleKey;
        return Object.prototype.hasOwnProperty.call(params, paramKey) &&
          params[paramKey] !== undefined
          ? String(params[paramKey])
          : match;
      });
    },
    registerBothLanguages: vi.fn(),
    markModuleLoaded: vi.fn(),
    isModuleLoaded: () => true,
  }),
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({
    permissions: [],
    hasPermission: (permission: string) => !deniedPermissions.has(permission),
    hasAnyPermission: (perms: string[]) => perms.some((p) => !deniedPermissions.has(p)),
    hasAllPermissions: (perms: string[]) => perms.every((p) => !deniedPermissions.has(p)),
    canAccessPage: () => true,
    roleNames: [],
    isSuperAdmin: true,
  }),
  PermissionGate: ({ children }: { children: unknown }) => children,
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (permission?: string) => !permission || !deniedPermissions.has(permission),
  usePermissions: () => ({
    has: (permission?: string) => !permission || !deniedPermissions.has(permission),
    hasAny: (perms: string[]) => perms.some((p) => !deniedPermissions.has(p)),
    hasAll: (perms: string[]) => perms.every((p) => !deniedPermissions.has(p)),
  }),
}));

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

interface SampleRow {
  id: string;
  name: string;
  amount: number;
}

function makeViewModel(overrides: Record<string, unknown> = {}) {
  return {
    items: [
      { id: "1", name: "Item Alpha", amount: 1200 },
      { id: "2", name: "Item Beta", amount: 850 },
    ] as SampleRow[],
    loading: false,
    error: null,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
    editingItem: null,
    selectedItems: [],
    pagination: { page: 1, pageSize: 25, itemsCount: 2, pagesCount: 1 },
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

describe("KpiCompactStrip & GenericCrudView compact shell", () => {
  beforeEach(() => {
    mockLanguage = "en";
    deniedPermissions = new Set<string>();
  });

  it("renders 4 KPI items with icons, static Tailwind grid columns, and localized aria-label", () => {
    const items = [
      { label: "Open total", value: "1.84M", icon: Coins },
      { label: "Active items", value: 42, icon: Handshake },
      { label: "Weighted value", value: "860K", icon: BarChart3, trend: { value: 12 } },
      { label: "Completion rate", value: "32%", icon: Target },
    ];

    const { rerender } = render(<KpiCompactStrip items={items} />);

    const list = screen.getByRole("list", { name: "Key figures" });
    expect(list).toBeInTheDocument();
    expect(list.className).toContain("lg:grid-cols-4");
    expect(list.className).toContain("-ms-px");
    expect(list.className).toContain("-mt-px");
    expect(list.className).not.toContain("lg:grid-cols-auto");
    expect(list.className).not.toContain("bg-nx-line");

    const listItems = within(list).getAllByRole("listitem");
    expect(listItems).toHaveLength(4);
    for (const li of listItems) {
      expect(li.className).toContain("min-w-0");
      expect(li.className).toContain("border-s");
      expect(li.className).toContain("border-t");
      expect(li.querySelector("svg")).not.toBeNull();
    }
    expect(screen.getByTestId("kpi-compact-mobile-summary").className).toContain("md:hidden");
    expect(screen.getByText("1.84M").className).toContain("truncate");
    expect(screen.getByText("1.84M").className).toContain("md:text-sm");

    mockLanguage = "ar";
    rerender(<KpiCompactStrip items={items} />);
    expect(screen.getByRole("list", { name: "المؤشرات الرئيسية" })).toBeInTheDocument();
  });

  it("supports mobile-first single-row KPI summary toggle without breaking desktop collapse", () => {
    const items = [
      { label: "Metric A", value: "SAR 250,000", icon: Coins },
      { label: "Metric B", value: "200", icon: Handshake },
    ];

    render(<KpiCompactStrip items={items} />);

    const strip = screen.getByTestId("kpi-compact-strip");
    expect(strip).toHaveAttribute("data-mobile-expanded", "false");
    const mobileToggle = screen.getByTestId("kpi-compact-mobile-expand");
    expect(mobileToggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(mobileToggle);
    expect(strip).toHaveAttribute("data-mobile-expanded", "true");
    expect(screen.queryByTestId("kpi-compact-mobile-summary")).not.toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: "Collapse key figures" });
    fireEvent.click(collapseBtn);
    expect(strip).toHaveAttribute("data-mobile-expanded", "false");
    expect(screen.getByTestId("kpi-compact-mobile-summary")).toBeInTheDocument();
  });

  it("supports collapsible and defaultCollapsed toggles on KpiCompactStrip", () => {
    const onCollapsedChange = vi.fn();
    const items = [
      { label: "Metric A", value: "100", icon: Coins },
      { label: "Metric B", value: "200", icon: Handshake },
      { label: "Metric C", value: "300", icon: BarChart3 },
      { label: "Metric D", value: "400", icon: Target },
    ];

    render(
      <KpiCompactStrip
        items={items}
        collapsible
        defaultCollapsed={false}
        onCollapsedChange={onCollapsedChange}
      />,
    );

    const collapseBtn = screen.getByRole("button", { name: "Collapse key figures" });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("100")).toBeInTheDocument();

    fireEvent.click(collapseBtn);
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText("100")).not.toBeInTheDocument();
    expect(screen.getByTestId("kpi-compact-strip")).toHaveAttribute("data-collapsed", "true");

    const expandBtn = screen.getByRole("button", { name: "Expand key figures" });
    expect(expandBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expandBtn);
    expect(onCollapsedChange).toHaveBeenCalledWith(false);
    expect(screen.getByText("100")).toBeInTheDocument();
  });

  it("renders unified integratedToolbar with search, savedViews, custom filters, density toggle, and view switcher without duplicate search inputs", async () => {
    const handleSearchChange = vi.fn();
    const onSavedViewChange = vi.fn();
    const onCreateSavedView = vi.fn();
    const onKpiCollapsedChange = vi.fn();

    const savedViews: CrudSavedView[] = [
      { id: "all", label: "All records", count: 128, isDefault: true },
      { id: "priority", label: "Priority queue", count: 24, density: "compact" },
    ];

    render(
      <GenericCrudView<SampleRow>
        title="Workspace Records"
        subtitle="Manage operational entries"
        viewModel={makeViewModel({ handleSearchChange }) as any}
        config={{
          titleKey: "crud.views.table",
          subtitleKey: "crud.views.table",
          columns: [
            { key: "name", label: "Name", priority: "core" },
            { key: "amount", label: "Amount", numeric: true, align: "end" },
          ],
          kpiCards: [
            { label: "Total", value: "2", icon: Coins },
            { label: "Open", value: "1", icon: Target },
            { label: "Pending", value: "1", icon: Handshake },
            { label: "Done", value: "0", icon: BarChart3 },
          ],
          kpiStyle: "compact",
          kpiCollapsible: true,
          onKpiCollapsedChange,
          statusTabs: [
            { key: "all", label: "All records", count: 128 },
            { key: "mine", label: "Assigned to me", count: 24 },
          ],
          activeStatusTab: "all",
          statusTabsVariant: "underline",
          integratedToolbar: true,
          enableDensityToggle: true,
          enableColumnResizing: true,
          savedViews,
          activeSavedViewId: "all",
          onSavedViewChange,
          onCreateSavedView,
          viewModes: ["Table", "Kanban", "CardGrid"],
          searchConfig: {
            placeholder: "Search records...",
            debounceMs: 0,
          },
          toolbarContent: (
            <Button type="button" variant="outline" size="sm" data-testid="custom-filter-pill">
              Filter
            </Button>
          ),
        }}
      />,
    );

    // Unified integrated toolbar renders search, custom filter, View options menu, and view switcher
    // without a duplicate standalone desktop density button eating horizontal space
    const toolbar = screen.getByTestId("crud-integrated-toolbar");
    expect(toolbar).toBeInTheDocument();
    expect(within(toolbar).getByPlaceholderText("Search records...")).toBeInTheDocument();
    expect(within(toolbar).getByTestId("custom-filter-pill")).toBeInTheDocument();
    expect(within(toolbar).queryByTestId("crud-density-toggle")).not.toBeInTheDocument();
    expect(within(toolbar).getByTestId("datagrid-more-trigger")).toBeInTheDocument();
    expect(within(toolbar).getByRole("group", { name: "View mode switcher" })).toBeInTheDocument();

    // Saved views trigger sits aligned right on the underline tab bar
    const underlineBar = screen.getByRole("tablist").parentElement!;
    expect(underlineBar).toHaveAttribute("data-variant", "underline");
    expect(within(underlineBar).getByTestId("crud-saved-views-trigger")).toBeInTheDocument();

    // Only one search textbox exists in the entire page (TanStackCrudTable search is suppressed)
    expect(screen.getAllByRole("textbox")).toHaveLength(1);

    // Search input emits immediately when debounceMs is 0 and clear button resets
    const searchInput = within(toolbar).getByPlaceholderText("Search records...");
    fireEvent.change(searchInput, { target: { value: "Alpha" } });
    expect(handleSearchChange).toHaveBeenCalledWith("Alpha");

    const clearBtn = within(toolbar).getByRole("button", { name: "Clear" });
    fireEvent.click(clearBtn);
    expect(handleSearchChange).toHaveBeenCalledWith("");

    // Density toggle inside View options sheet updates grid density cleanly
    const gridSurface = document.querySelector("[data-scripe-grid-surface]");
    expect(gridSurface).toHaveAttribute("data-density", "comfortable");
    fireEvent.click(within(toolbar).getByTestId("datagrid-mobile-more-trigger"));
    fireEvent.click(await screen.findByRole("button", { name: /Table density/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^Compact$/i }));
    expect(gridSurface).toHaveAttribute("data-density", "compact");

    // Saved view menu picks saved view and triggers save current view
    const savedViewTrigger = screen.getByTestId("crud-saved-views-trigger");
    fireEvent.pointerDown(savedViewTrigger);
    fireEvent.click(savedViewTrigger);

    const priorityItem = await screen.findByRole("menuitem", { name: /Priority queue/i });
    fireEvent.click(priorityItem);
    expect(onSavedViewChange).toHaveBeenCalledWith(savedViews[1]);

    // KPI collapse works through GenericCrudView
    const collapseKpi = screen.getByRole("button", { name: "Collapse key figures" });
    fireEvent.click(collapseKpi);
    expect(onKpiCollapsedChange).toHaveBeenCalledWith(true);

    // Underline tabs are rendered
    expect(screen.getByRole("tablist").parentElement).toHaveAttribute("data-variant", "underline");
  });

  it.each(["en", "ar"] as const)(
    "keeps %s saved views and view mode buttons accessible",
    (language) => {
      mockLanguage = language;
      const dictionary = language === "ar" ? coreAr : coreEn;
      const labels = dictionary.crud.views;
      const onSavedViewChange = vi.fn();
      const savedViews = [
        { id: "all", label: dictionary.crud.savedViews.allRecords },
        { id: "calendar", label: labels.calendar, isDefault: true },
      ];
      render(
        <GenericCrudView<SampleRow>
          viewModel={makeViewModel()}
          config={{
            subtitleKey: "crud.views.table",
            titleKey: "crud.views.table",
            columns: [{ key: "name", label: "Name" }],
            statusTabsVariant: "underline",
            viewModes: ["Table", "CardGrid"],
            savedViews,
            onSavedViewChange,
            integratedToolbar: true,
          }}
        />,
      );
      const switcher = screen.getByRole("group", { name: labels.switcherLabel });
      expect(within(switcher).getByRole("button", { name: labels.table })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(within(switcher).getByRole("button", { name: labels.cardGrid })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      expect(screen.getByTestId("crud-mobile-view-trigger")).toHaveTextContent(labels.table);
      expect(screen.getByRole("tab", { name: labels.calendar })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      fireEvent.click(screen.getByRole("tab", { name: dictionary.crud.savedViews.allRecords }));
      expect(onSavedViewChange).toHaveBeenCalledWith(savedViews[0]);
    },
  );

  it("renders savedViews as underline tabs with trailing create button when statusTabs are omitted", () => {
    const onSavedViewChange = vi.fn();
    const onCreateSavedView = vi.fn();
    const savedViews: CrudSavedView[] = [
      { id: "all", label: "All items", count: 50 },
      { id: "recent", label: "Recent", count: 12 },
    ];

    render(
      <GenericCrudView<SampleRow>
        title="Items"
        viewModel={makeViewModel() as any}
        config={{
          titleKey: "crud.views.table",
          subtitleKey: "crud.views.table",
          columns: [{ key: "name", label: "Name" }],
          statusTabsVariant: "underline",
          savedViews,
          activeSavedViewId: "all",
          onSavedViewChange,
          onCreateSavedView,
          integratedToolbar: true,
        }}
      />,
    );

    const tablist = screen.getByRole("tablist");
    expect(tablist.parentElement).toHaveAttribute("data-variant", "underline");
    const createBtn = screen.getByTestId("crud-create-saved-view");
    fireEvent.click(createBtn);
    expect(onCreateSavedView).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("tab", { name: /Recent/i }));
    expect(onSavedViewChange).toHaveBeenCalledWith(savedViews[1]);
  });

  it("enforces PBAC filtering, confirmation dialog, and single bulk bar ownership in integrated Table mode", async () => {
    const onDeleteBulk = vi.fn().mockResolvedValue(undefined);
    const onArchiveBulk = vi.fn().mockResolvedValue(undefined);
    const setSelectedItems = vi.fn();
    const refreshItems = vi.fn().mockResolvedValue(undefined);

    deniedPermissions = new Set(["items.delete"]);

    const bulkActions = [
      {
        label: "Delete ({count})",
        requiredPermission: "items.delete",
        requiresConfirmation: true,
        confirmTitle: "Confirm Bulk Delete",
        confirmDescription: "Delete selected items?",
        variant: "destructive" as const,
        onClick: onDeleteBulk,
      },
      {
        label: "Archive ({count})",
        requiredPermission: "items.archive",
        onClick: onArchiveBulk,
      },
    ];

    const config = {
      titleKey: "crud.views.table",
      subtitleKey: "crud.views.table",
      columns: [{ key: "name", label: "Name" }],
      integratedToolbar: true,
      enableBulkActions: true,
      bulkActions,
    };

    const { rerender } = render(
      <GenericCrudView<SampleRow>
        title="Items"
        viewModel={
          makeViewModel({
            selectedItems: ["1"],
            setSelectedItems,
            refreshItems,
          }) as any
        }
        config={config}
      />,
    );

    const bulkBar = screen.getByTestId("datagrid-bulk-bar");
    expect(within(bulkBar).getByRole("button", { name: "Archive (1)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete (1)" })).not.toBeInTheDocument();
    // Single UI ownership: only the datagrid bulk bar renders bulk & clear-selection controls
    expect(screen.getAllByRole("button", { name: "Archive (1)" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: coreEn.common.clearSelection })).toHaveLength(1);

    // Grant permission and click the confirmation-gated bulk action inside datagrid-bulk-bar
    deniedPermissions = new Set();
    rerender(
      <GenericCrudView<SampleRow>
        title="Items"
        viewModel={
          makeViewModel({
            selectedItems: ["1"],
            setSelectedItems,
            refreshItems,
          }) as any
        }
        config={config}
      />,
    );

    const deleteBulkButtons = screen.getAllByRole("button", { name: "Delete (1)" });
    expect(deleteBulkButtons).toHaveLength(1);
    fireEvent.click(deleteBulkButtons[0]);

    expect(onDeleteBulk).not.toHaveBeenCalled();
    const confirmDialog = await screen.findByRole("alertdialog");
    expect(within(confirmDialog).getByText("Confirm Bulk Delete")).toBeInTheDocument();
    expect(within(confirmDialog).getByText("Delete selected items?")).toBeInTheDocument();

    fireEvent.click(within(confirmDialog).getByRole("button", { name: coreEn.common.delete }));
    await waitFor(() => {
      expect(onDeleteBulk).toHaveBeenCalledWith(["1"]);
      expect(setSelectedItems).toHaveBeenCalledWith([]);
      expect(refreshItems).toHaveBeenCalled();
    });
  });

  it("transfers bulk controls back to PageHeader in non-Table views and preserves settings compact density", async () => {
    const onArchiveBulk = vi.fn().mockResolvedValue(undefined);
    const onDeleteBulk = vi.fn().mockResolvedValue(undefined);
    const onTileClick = vi.fn();

    deniedPermissions = new Set(["items.delete"]);

    const compactConfig = {
      titleKey: "crud.views.table",
      subtitleKey: "crud.views.table",
      columns: [{ key: "name", label: "Name" }],
      kpiCards: [
        { label: "Total", value: "2", icon: Coins, onClick: onTileClick },
        { label: "Open", value: "1", icon: Target },
      ],
      kpiStyle: "compact" as const,
      integratedToolbar: true,
      enableDensityToggle: true,
      viewModes: ["Table" as const, "CardGrid" as const],
      enableBulkActions: true,
      bulkActions: [
        {
          label: "Archive ({count})",
          requiredPermission: "items.archive",
          onClick: onArchiveBulk,
        },
        {
          label: "Delete ({count})",
          requiredPermission: "items.delete",
          onClick: onDeleteBulk,
        },
      ],
    };

    const compactSettings = {
      ...createFallbackSettings(),
      tableStyle: "compact" as const,
    };

    const { rerender } = render(
      <SettingsContext.Provider value={compactSettings}>
        <GenericCrudView<SampleRow>
          title="Compact Items"
          viewModel={makeViewModel({ selectedItems: [] }) as any}
          config={compactConfig}
        />
      </SettingsContext.Provider>,
    );

    // Interactive KPI tile uses @core/ui/button cleanly
    fireEvent.click(screen.getByRole("button", { name: /Total/i }));
    expect(onTileClick).toHaveBeenCalledTimes(1);

    // Settings compact density is preserved even without a local override click
    const surface = document.querySelector("[data-scripe-grid-surface]");
    expect(surface).toHaveAttribute("data-density", "compact");
    expect(screen.queryByTestId("crud-density-toggle")).not.toBeInTheDocument();

    // Flipping density via View options overrides settings compact to comfortable
    fireEvent.click(screen.getByTestId("datagrid-mobile-more-trigger"));
    fireEvent.click(await screen.findByRole("button", { name: /Table density/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^Comfortable$/i }));
    expect(surface).toHaveAttribute("data-density", "comfortable");

    // Switching away from Table mode, then selecting rows hands single bulk bar ownership
    // back to PageHeader and proves PageHeader itself enforces PBAC filtering
    fireEvent.click(screen.getByTestId("toggle-cardgrid-view"));
    rerender(
      <SettingsContext.Provider value={compactSettings}>
        <GenericCrudView<SampleRow>
          title="Compact Items"
          viewModel={makeViewModel({ selectedItems: ["1"] }) as any}
          config={compactConfig}
        />
      </SettingsContext.Provider>,
    );
    expect(screen.queryByTestId("datagrid-bulk-bar")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Archive (1)" })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Delete (1)" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: coreEn.common.clearSelection })).toHaveLength(1);
  });
});
