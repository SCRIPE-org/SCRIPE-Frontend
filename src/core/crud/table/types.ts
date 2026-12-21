/* eslint-disable @typescript-eslint/no-explicit-any */
import type React from "react";
import type { CrudAction, CrudColumn, BulkAction } from "../crud-columns-actions";

/** Responsive retention tier for columns when `enableResponsiveColumns` is true. */
export type DataGridColumnPriority = "core" | "secondary" | "detail";

/** Logical text and header alignment (RTL-safe). */
export type DataGridColumnAlign = "start" | "center" | "end";

/** Logical sticky edge for pinned columns (`"left"` = inline-start, `"right"` = inline-end). */
export type DataGridColumnPin = "left" | "right" | "none";

/**
 * 3-step presentation row density preset for `TanStackCrudTable` (`V06.1 S04`):
 * - `"compact"`: high-density operational scanning
 * - `"default"`: balanced standard row rhythm
 * - `"comfortable"`: relaxed/spacious row rhythm (uncustomized baseline for backward compatibility)
 */
export type DataGridDensity = "compact" | "default" | "comfortable";

/** Supported typed field kinds for `DataGridFilterBuilder`. */
export type DataGridFilterFieldType = "text" | "number" | "enum" | "date" | "boolean";

/** Supported flat filter comparison operators (`V06.1 S04`). */
export type DataGridFilterOperator =
  | "contains"
  | "eq"
  | "neq"
  | "startsWith"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "isEmpty"
  | "isNotEmpty";

/** Selectable option for `"enum"` or `"boolean"` filter fields. */
export interface DataGridFilterOption {
  value: string;
  label: string;
}

/** Authorized field metadata descriptor for `DataGridFilterBuilder`. */
export interface DataGridFilterField {
  /** Stable field key matched against FLS restrictions and query serialization. */
  key: string;
  /** Localized human-readable label. */
  label: string;
  /** Input & operator family (default: `"text"`). */
  type?: DataGridFilterFieldType;
  /** Allowed operators override; defaults to canonical operators for `type`. */
  operators?: DataGridFilterOperator[];
  /** Allowed choices when `type === "enum"`. */
  options?: DataGridFilterOption[];
  /** Optional input placeholder. */
  placeholder?: string;
}

/** Single flat predicate inside a `DataGridFilterGroup`. */
export interface DataGridFilterRule {
  id: string;
  fieldKey: string;
  operator: DataGridFilterOperator;
  value?: string;
}

/** Flat `AND / OR` typed filter group (`V06.1 S04`). */
export interface DataGridFilterGroup {
  logic: "AND" | "OR";
  rules: DataGridFilterRule[];
  /** True when FLS/allowlist sanitization dropped at least one branch of an OR group (fail closed). */
  hasBlockedOrBranch?: boolean;
}

/** Removable active filter chip surfaced in the adaptive toolbar. */
export interface DataGridFilterChip {
  /** Stable chip identifier passed to `onRemoveFilterChip`. */
  id: string;
  /** Optional underlying field key checked against FLS restrictions before rendering. */
  fieldKey?: string;
  /** Localized field label (e.g. `"Stage"`). */
  fieldLabel: string;
  /** Optional localized operator label (e.g. `"is"`). */
  operatorLabel?: string;
  /** Human-readable active value (wrapped in `<bdi>` when appropriate). */
  valueLabel: string;
  /** Optional per-chip remove callback overriding `onRemoveFilterChip(id)`. */
  onRemove?: () => void;
}

/** Discriminated selection scope mode for bulk actions (`V06.1 S04` / `S05-DEC-06`). */
export type DataGridSelectionScopeMode = "page" | "explicitIds" | "allMatching";

/** Explicit bulk selection target descriptor distinguishing current-page vs all-matching filtered scope. */
export interface DataGridBulkSelectionTarget {
  mode: DataGridSelectionScopeMode;
  selectedIds: string[];
  excludedIds: string[];
  totalMatchingCount: number;
  searchQuery?: string;
  filterGroup?: DataGridFilterGroup;
}

/**
 * Versioned per-tenant, per-actor, per-table Saved View definition (`V06.1 S04` `G-05`).
 * Stores query/filter/sort/column/layout definitions ONLY — never cached row records
 * and strictly separated from `S05-DEC-01` personal record presentation preferences (Amendment A).
 */
export interface DataGridSavedViewSnapshot {
  schemaVersion: 1;
  id: string;
  name: string;
  searchQuery?: string;
  filterGroup?: DataGridFilterGroup;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  groupBy?: string | null;
  columnVisibility?: Record<string, boolean>;
  columnOrder?: string[];
  columnSizing?: Record<string, number>;
  columnPinning?: Record<string, DataGridColumnPin>;
  density?: DataGridDensity;
  pageSize?: number;
  viewMode?: string;
  createdAt: string;
}

/**
 * Extended DataGrid column definition preserving full backward compatibility
 * with `CrudColumn<TItem>` while exposing additive DataGrid & FLS capabilities.
 */
export type DataGridColumn<TItem = any> = CrudColumn<TItem> & {
  /** Responsive retention tier used when `enableResponsiveColumns` is true. */
  priority?: DataGridColumnPriority;
  /** Logical alignment (`"start" | "center" | "end"`). Defaults to `"end"` when `numeric` is true. */
  align?: DataGridColumnAlign;
  /** Marks quantitative figures, currency, counts, or percentages (`tabular-nums`, `text-end`). */
  numeric?: boolean;
  /** Opt in/out of interactive column drag resizing when `enableColumnResizing` is active (default: `true`). */
  resizable?: boolean;
  /** Minimum column pixel width enforced during resizing (default: `96`). */
  minWidth?: number;
  /** Maximum column pixel width clamp during resizing (default: `520`). */
  maxWidth?: number;
  /** Initial visibility state in uncontrolled mode (`true` hides column initially while keeping it in Columns menu). */
  defaultHidden?: boolean;
  /** Locks the column visible so users cannot hide it in the Columns panel. */
  locked?: boolean;
  /** Marks column as eligible in the unified toolbar `Group` selector. */
  groupable?: boolean;
  /** Optional canonical backend/FLS field key when `key` is a synthetic display ID. */
  fieldKey?: string;
  /** Whether the column may be included in CSV / clipboard exports (default: `true` when FLS-authorized). */
  exportable?: boolean;
  /** Optional scalar value extractor used during CSV / clipboard export instead of `item[col.key]`. */
  exportAccessor?: (item: TItem) => unknown;
  /** Allow interactive logical pin toggling in the Columns panel (default: `true`). */
  pinnable?: boolean;
};

/** Persisted per-tenant, per-user, per-table DataGrid preferences. */
export interface DataGridPreferences {
  columnVisibility: Record<string, boolean>;
  columnOrder: string[];
  columnSizing: Record<string, number>;
  /** Optional logical pin overrides; omitted when uncustomized to keep clean baseline snapshots. */
  columnPinning?: Record<string, DataGridColumnPin>;
  density: DataGridDensity;
  viewMode?: string;
  summaryExpanded?: boolean;
}

/** Bulk action descriptor compatible with `GenericCrudView` `BulkAction` plus scoped target support. */
export type DataGridBulkAction = BulkAction & {
  /** Optional scoped bulk handler receiving full `DataGridBulkSelectionTarget` (`page` vs `allMatching`). */
  onExecuteTarget?: (target: DataGridBulkSelectionTarget) => void | Promise<void>;
  /** Internal marker set when a parent host (`GenericCrudView`) already wraps confirmation dialogs. */
  confirmationHandledByHost?: boolean;
};

/**
 * Pagination descriptor accepted by {@link TanStackCrudTable}.
 * Supports both GenericTable (`itemsCount`, `currentPage`, `pagesCount`) and
 * GenericCrudView (`totalCount`, `page`) field conventions.
 */
export interface TanStackCrudTablePagination {
  /** Total number of items across all pages (GenericTable shape) */
  itemsCount?: number;
  /** Total number of items across all pages (GenericCrudView shape) */
  totalCount?: number;
  /** Number of rows per page */
  pageSize: number;
  /** 1-based active page index (GenericTable shape) */
  currentPage?: number;
  /** 1-based active page index (GenericCrudView shape) */
  page?: number;
  /** Total number of pages */
  pagesCount?: number;
  /** Callback when the user navigates to another page */
  onPageChange: (page: number) => void;
  /** Optional callback when the user changes page size */
  onPageSizeChange?: (size: number) => void;
  /** Available page size choices (always includes the active `pageSize`) */
  pageSizeOptions?: number[];
}

/**
 * Props for the canonical {@link TanStackCrudTable} engine.
 */
export interface TanStackCrudTableProps<TItem = any> {
  /** Data rows to render on the current page or full client dataset */
  data: TItem[];
  /** Column definitions supporting sorting, widths, pinning, resizing, alignment, and mobile hiding */
  columns: DataGridColumn<TItem>[];
  /** Optional PBAC/FLS resource key (e.g. `"crm.leads"`, `"admins"`) enforcing defense-in-depth FLS stripping */
  resource?: string;
  /** Optional explicit restricted field names merged with `useIsFieldRestricted(resource)` */
  restrictedFields?: ReadonlyArray<string>;
  /** Row-level action definitions rendered via Radix DropdownMenu */
  actions?: CrudAction<TItem>[];
  /** GenericTable-compatible custom actions column renderer */
  renderActions?: (item: TItem) => React.ReactNode;
  /** Legacy TanStackCrudTable custom actions column renderer */
  renderRowActionButtons?: (item: TItem) => React.ReactNode;
  /** Pin the actions column to the inline-end edge */
  stickyActions?: boolean;
  /** Explicitly enable multi-row checkbox selection */
  selectable?: boolean;
  /** Selected row IDs (`TanStackCrudTable` naming) */
  selectedIds?: string[];
  /** Selected row IDs (`GenericTable` compatibility alias) */
  selectedItems?: string[];
  /** Select-all toggle callback */
  onSelectAll?: (selected: boolean) => void;
  /** Single-row toggle callback */
  onSelectItem?: (id: string, selected: boolean) => void;
  /** Array-based selection change callback (`GenericTable` compatibility) */
  onSelectionChange?: (selected: string[]) => void;
  /** Opt in to explicit `"Select all matching (N)"` filtered-query bulk scope banner */
  enableSelectAllMatching?: boolean;
  /** Controlled `"allMatching"` flag when all filtered records across pages are selected */
  selectAllMatching?: boolean;
  /** Excluded row IDs when `selectAllMatching` is active */
  excludedIds?: string[];
  /** Callback invoked when the user promotes/clears `"Select all matching"` scope */
  onSelectAllMatchingChange?: (allMatching: boolean) => void;
  /** Optional query/filter signature; changing it automatically invalidates stale `allMatching` selection */
  selectionScopeKey?: string;
  /** Automatically clear `selectedIds` when search/filter query signature changes (default: `false`) */
  invalidateSelectionOnQueryChange?: boolean;
  /** Optional unified bulk execution callback receiving discriminated `DataGridBulkSelectionTarget` */
  onBulkActionExecute?: (
    action: DataGridBulkAction,
    target: DataGridBulkSelectionTarget,
  ) => void | Promise<void>;
  /** Currently active/inspected row ID (e.g., for split-pane master-detail) */
  selectedRowId?: string | null;
  /** Row activation callback (click or Enter/Space on the row) */
  onRowClick?: (item: TItem) => void;
  /** Active sorted column key */
  sortColumn?: string;
  /** Active sort direction */
  sortDirection?: "asc" | "desc";
  /** Simple sort callback receiving column key */
  onSort?: (columnKey: string) => void;
  /** Server-driven sort callback receiving column key and resolved next direction */
  onSortChange?: (columnKey: string, direction: "asc" | "desc") => void;
  /** Controlled search query value */
  searchValue?: string;
  /** Search callback; when provided, renders the inline search bar and delegates filtering */
  onSearch?: (term: string) => void;
  /** Ref attached to the inline search input (supports `Ctrl/Cmd+K` focus) */
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  /** Placeholder text for the inline search input */
  searchPlaceholder?: string;
  /** Debounce delay in milliseconds for `onSearch` (default: `500`) */
  searchDebounceMs?: number;
  /** Pagination configuration object */
  pagination?: TanStackCrudTablePagination;
  /** Flat pagination props (alternative to `pagination` object) */
  page?: number;
  currentPage?: number;
  pageSize?: number;
  totalCount?: number;
  pageSizeOptions?: number[];
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  /** Suppress pagination footer even if pagination props are provided */
  hidePagination?: boolean;
  /** Custom mobile card renderer for `< md` viewports */
  renderMobileCard?: (item: TItem, actions?: CrudAction<TItem>[]) => React.ReactNode;
  /** Initial blocking loading state (renders shape-matched skeleton rows when true) */
  loading?: boolean;
  /** Non-blocking background refresh flag (keeps rows visible and renders top 2px refresh hairline) */
  refreshing?: boolean;
  /** True when hosted inside an outer `LoadingRegion` / `QueryUiStateFrame` (`F-A11Y-006` single ARIA owner) */
  embeddedInLoadingRegion?: boolean;
  /** Optional inline table error banner */
  error?: string | null;
  /** Retry callback rendered on inline error banner */
  onRetry?: () => void;
  /** Custom empty state node */
  emptyState?: React.ReactNode;
  /** `GenericTable`-compatible custom empty state node or text */
  emptyMessage?: React.ReactNode;
  /** Fallback empty title string */
  emptyLabel?: string;
  /** Indicates active search/filter criteria for empty-state messaging */
  hasActiveFilters?: boolean;
  /** Callback to clear active filters from the filtered empty state */
  onClearFilters?: () => void;
  /** Root container class override */
  className?: string;
  /** Toggle column visibility dropdown toolbar */
  enableColumnVisibility?: boolean;
  /** Enable draft Apply/Cancel workflow inside the Columns management panel */
  columnsPanelDraftMode?: boolean;
  /** Override settings-driven `[data-table-style]` skin */
  overrideTableStyle?: string;
  /** Opt in to `@tanstack/react-virtual` row virtualization for large pages */
  enableVirtualization?: boolean;
  /** Row threshold above which virtualization activates (default: `50`) */
  virtualizationThreshold?: number;
  /**
   * Auto-hide low-priority columns when the container is too narrow, driven by
   * each column's `priority` tier ("core" / "secondary" / "detail").
   */
  enableResponsiveColumns?: boolean;
  /** Enable interactive column header drag and keyboard resizing respecting `minWidth`/`maxWidth` */
  enableColumnResizing?: boolean;
  /** Controlled or uncontrolled column width map (`columnKey -> px`) */
  columnWidths?: Record<string, number>;
  /** Callback invoked when interactive column resizing changes a column width */
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  /** Enable 3-step `compact | default | comfortable` density toggle inside table toolbar */
  enableDensityToggle?: boolean;
  /** Controlled density override (decoupled from settings `tableStyle`) */
  density?: DataGridDensity;
  /** Callback invoked when the user switches density */
  onDensityChange?: (density: DataGridDensity) => void;
  /** Column grouping key (`groupable: true`) for inline group section dividers */
  groupBy?: string | null;
  /** Callback invoked when the user changes grouping column */
  onGroupByChange?: (columnKey: string | null) => void;
  /** Suppress TanStackCrudTable's internal top toolbar when host renders a unified toolbar */
  hideToolbar?: boolean;
  /** Optional test ID override applied to the integrated DataGrid toolbar container */
  toolbarTestId?: string;
  /** Optional custom controls injected on the leading side of the integrated toolbar */
  toolbarLeading?: React.ReactNode;
  /** Optional custom controls injected on the trailing side of the integrated toolbar */
  toolbarTrailing?: React.ReactNode;
  /** Optional contextual bulk actions surfaced in the inline selection bar */
  bulkActions?: DataGridBulkAction[];
  /** Optional clear-selection handler for the contextual bulk action bar */
  onClearSelection?: () => void;
  /** Optional expandable row detail renderer */
  renderExpandedRow?: (item: TItem) => React.ReactNode;
  /** Controlled expanded row IDs */
  expandedRowIds?: string[];
  /** Callback when expanded row IDs change */
  onExpandedRowIdsChange?: (ids: string[]) => void;
  /** Optional predicate controlling whether a specific row can expand */
  isRowExpandable?: (item: TItem) => boolean;
  /** Stable identifier scoping persisted column, sizing, pinning, density, and saved-view preferences. */
  tableId?: string;
  /** Enable localStorage persistence of user table preferences when `tableId` is set (default: `true`). */
  persistPreferences?: boolean;
  /** Optional href resolver enabling safe clickable-row navigation, Ctrl/Cmd+click, and middle-click open-in-new-tab. */
  getRowHref?: (item: TItem) => string | null | undefined;
  /** Optional display label resolver used for accessible row selection checkbox labels. */
  getItemDisplayName?: (item: TItem) => string;
  /** Optional filter controls rendered inline on desktop and inside a bottom sheet on mobile (`< md`). */
  toolbarFilters?: React.ReactNode;
  /** Optional active filter count displayed as a Signal-Lime badge on the mobile Filter trigger. */
  toolbarActiveFilterCount?: number;
  /** Optional applied filter chip bar rendered directly below the main control bar. */
  toolbarAppliedFilters?: React.ReactNode;
  /** Structured removable active filter chips rendered in the adaptive toolbar (FLS-checked). */
  activeFilterChips?: DataGridFilterChip[];
  /** Callback invoked when an individual structured filter chip is removed. */
  onRemoveFilterChip?: (chipId: string) => void;
  /** Callback invoked when the user clicks `"Clear all"` in the active filter chip strip. */
  onClearAllFilters?: () => void;
  /** Authorized field descriptors enabling the built-in typed flat `AND/OR` `DataGridFilterBuilder`. */
  filterFields?: DataGridFilterField[];
  /** Controlled flat `AND/OR` filter group applied to the grid. */
  filterGroup?: DataGridFilterGroup;
  /** Callback invoked when the user applies or clears rules in `DataGridFilterBuilder`. */
  onApplyFilterGroup?: (group: DataGridFilterGroup) => void;
  /** Enable built-in scoped Saved Views manager (`scripe:datagrid-views:v1:${tenant}:${user}:${tableId}`). */
  enableSavedViews?: boolean;
  /** Optional controlled Saved Views list overriding built-in localStorage views. */
  savedViews?: DataGridSavedViewSnapshot[];
  /** Currently active Saved View ID. */
  activeSavedViewId?: string | null;
  /** Callback invoked when a Saved View is applied (restoring query/filter/sort alongside layout). */
  onApplySavedView?: (view: DataGridSavedViewSnapshot) => void;
  /** Optional external save callback when `savedViews` is controlled. */
  onSaveCurrentView?: (snapshot: Omit<DataGridSavedViewSnapshot, "id" | "createdAt">) => void;
  /** Optional external delete callback when `savedViews` is controlled. */
  onDeleteSavedView?: (viewId: string) => void;
  /** Opt in to `Focus Table` toggle collapsing surrounding summary/header chrome while preserving filters & exit. */
  enableFocusMode?: boolean;
  /** Controlled `Focus Table` active state. */
  focusMode?: boolean;
  /** Callback invoked when `Focus Table` mode toggles. */
  onFocusModeChange?: (focused: boolean) => void;
  /** Enable built-in FLS-safe CSV export of visible/authorized columns when `onExport` is not custom-supplied. */
  enableCsvExport?: boolean;
  /** Enable built-in FLS-safe TSV clipboard copy of visible/authorized columns. */
  enableClipboardCopy?: boolean;
  /** Filename base for built-in CSV export (default: `tableId` or `"records"`). */
  exportFilename?: string;
  /** Optional export callback surfaced inside the View options (`...`) menu. */
  onExport?: () => void;
  /** Optional refresh callback surfaced inside the View options (`...`) menu. */
  onRefresh?: () => void;
  /** Optional callback to open saved views from the View options (`...`) menu. */
  onOpenSavedViews?: () => void;
  /** Optional controlled view mode value. */
  viewMode?: string;
  /** Optional initial view mode persisted by `useDataGridPreferences`. */
  defaultViewMode?: string;
  /** Callback invoked when view mode changes. */
  onViewModeChange?: (mode: string) => void;
  /** Optional controlled summary strip expanded state. */
  summaryExpanded?: boolean;
  /** Optional initial summary expanded state persisted by `useDataGridPreferences`. */
  defaultSummaryExpanded?: boolean;
  /** Callback invoked when summary expanded state changes. */
  onSummaryExpandedChange?: (expanded: boolean) => void;
  /** Show Sort popover trigger when at least one column is sortable (default: `true`). */
  enableSortMenu?: boolean;
  /** Marks table as embedded inside a parent record detail/form (`S05-DEC-05`), scoping keyboard shortcuts to container focus. */
  embedded?: boolean;
}
