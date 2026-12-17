/* eslint-disable @typescript-eslint/no-explicit-any */
import type React from "react";
import type { CrudAction, CrudColumn, BulkAction } from "../components/generic-crud-view";

/** Responsive retention tier for columns when `enableResponsiveColumns` is true. */
export type DataGridColumnPriority = "core" | "secondary" | "detail";

/** Logical text and header alignment (RTL-safe). */
export type DataGridColumnAlign = "start" | "center" | "end";

/** Presentation row density preset for `TanStackCrudTable`. */
export type DataGridDensity = "compact" | "comfortable";

/**
 * Extended DataGrid column definition preserving full backward compatibility
 * with `CrudColumn<TItem>` while exposing additive DataGrid capabilities.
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
};

/** Persisted per-tenant, per-user, per-table DataGrid preferences. */
export interface DataGridPreferences {
  columnVisibility: Record<string, boolean>;
  columnOrder: string[];
  columnSizing: Record<string, number>;
  density: DataGridDensity;
  viewMode?: string;
  summaryExpanded?: boolean;
}

/** Bulk action descriptor compatible with `GenericCrudView` `BulkAction`. */
export type DataGridBulkAction = BulkAction;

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
  /** Loading state */
  loading?: boolean;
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
  /** Enable compact/comfortable density toggle inside table toolbar */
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
  /** Stable identifier scoping persisted column, sizing, density, and view preferences. */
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
}
