/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useMemo, useCallback, useEffect, useRef, memo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@core/ui/table";
import { Checkbox } from "@core/ui/checkbox";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Skeleton } from "@core/ui/skeleton";
import { EmptyState } from "@core/ui/empty-state";
import { Alert, AlertDescription } from "@core/ui/alert";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@core/ui/dropdown-menu";
import {
  Pagination as PaginationNav,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@core/ui/pagination";
import GenericSelect from "../components/generic-select";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { useSettings } from "@core/providers/settings-provider";
import {
  cn,
  getHoverEffectClasses,
  getTableHoverEffectClasses,
} from "@core/common/utils";
import {
  Columns3,
  Inbox,
  MoreHorizontal,
  ChevronsLeft,
  ChevronsRight,
  Search,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import type { CrudColumn, CrudAction } from "../components/generic-crud-view";

const EMPTY_SELECTED_IDS: string[] = [];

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
  /** Column definitions supporting sorting, widths, pinning, and mobile hiding */
  columns: CrudColumn<TItem>[];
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
}

/**
 * Resolves valid selectable page-size options while guaranteeing the active
 * `pageSize` is always included so `GenericSelect` never displays an orphan value.
 */
function resolvePageSizeOptions(configuredOptions?: number[], activePageSize?: number): number[] {
  const base =
    configuredOptions && configuredOptions.length > 0 ? configuredOptions : [10, 25, 50, 100];
  const merged = new Set(base.filter((size) => Number.isFinite(size) && size > 0));
  if (typeof activePageSize === "number" && Number.isFinite(activePageSize) && activePageSize > 0) {
    merged.add(activePageSize);
  }
  return Array.from(merged).sort((a, b) => a - b);
}

/**
 * Formats a raw cell value safely when a column does not supply a custom `render`.
 */
function formatCellValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return "—";
  return String(value);
}

/**
 * Returns sticky inline-start / inline-end classes for pinned data columns.
 */
function getPinClasses(pin?: "left" | "right" | "none", isHeader = false): string | undefined {
  if (pin === "left") {
    return cn(
      "sticky start-0 border-e border-nx-line-hi",
      isHeader ? "z-20 bg-nx-raised" : "z-raised bg-nx-surface"
    );
  }
  if (pin === "right") {
    return cn(
      "sticky end-0 border-s border-nx-line-hi",
      isHeader ? "z-20 bg-nx-raised" : "z-raised bg-nx-surface"
    );
  }
  return undefined;
}

/**
 * Determines whether a click/keypress originated inside a nested interactive element
 * so row-level selection/inspection does not swallow checkbox, link, or menu actions.
 */
function isNestedInteractiveTarget(target: EventTarget | null, rowEl: HTMLElement | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || el === rowEl) return false;
  const interactive = el.closest(
    'button, a, input, select, textarea, [role="button"], [role="checkbox"], [role="menuitem"]'
  );
  return Boolean(interactive && interactive !== rowEl);
}

function TanStackCrudTableInner<TItem extends Record<string, any>>({
  data = [],
  columns = [],
  actions,
  renderActions,
  renderRowActionButtons,
  stickyActions = true,
  selectable,
  selectedIds,
  selectedItems,
  onSelectAll,
  onSelectItem,
  onSelectionChange,
  selectedRowId,
  onRowClick,
  sortColumn,
  sortDirection,
  onSort,
  onSortChange,
  searchValue,
  onSearch,
  searchInputRef,
  searchPlaceholder,
  searchDebounceMs = 500,
  pagination,
  page,
  currentPage,
  pageSize,
  totalCount,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
  hidePagination = false,
  renderMobileCard,
  loading = false,
  error,
  onRetry,
  emptyState,
  emptyMessage,
  emptyLabel,
  hasActiveFilters = false,
  onClearFilters,
  className,
  enableColumnVisibility = true,
  overrideTableStyle,
  enableVirtualization = false,
  virtualizationThreshold = 50,
}: TanStackCrudTableProps<TItem>) {
  const { t, direction } = useCrudI18n();
  const settings = useSettings();
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const scrollElementRef = useRef<HTMLElement | null>(null);
  const [showStartShadow, setShowStartShadow] = useState(false);
  const [showEndShadow, setShowEndShadow] = useState(false);

  const tableStyle = overrideTableStyle || settings.tableStyle;
  const effectiveSelectedIds = selectedIds ?? selectedItems ?? EMPTY_SELECTED_IDS;
  const hasSelection =
    selectable !== undefined
      ? Boolean(selectable)
      : Boolean(onSelectItem || onSelectAll || onSelectionChange);
  const isServerSort = Boolean(onSortChange || onSort);

  // Search state synced from controlled `searchValue` during render
  const [searchTerm, setSearchTerm] = useState(searchValue ?? "");
  const [prevSearchValue, setPrevSearchValue] = useState(searchValue);
  const [lastEmittedSearch, setLastEmittedSearch] = useState(searchValue ?? "");

  if (searchValue !== undefined && searchValue !== prevSearchValue) {
    setPrevSearchValue(searchValue);
    setSearchTerm(searchValue);
    setLastEmittedSearch(searchValue);
  }

  useEffect(() => {
    if (!onSearch) return;
    if (searchTerm === lastEmittedSearch) return;
    const handler = setTimeout(() => {
      setLastEmittedSearch(searchTerm);
      onSearch(searchTerm);
    }, searchDebounceMs);
    return () => clearTimeout(handler);
  }, [searchTerm, lastEmittedSearch, onSearch, searchDebounceMs]);

  const filteredData = useMemo(() => {
    if (onSearch || !searchTerm) {
      return data || [];
    }
    const query = searchTerm.toLowerCase();
    return (data || []).filter((item) =>
      Object.values(item).some((value) => String(value).toLowerCase().includes(query))
    );
  }, [data, onSearch, searchTerm]);

  // Convert CrudColumn<TItem>[] to TanStack ColumnDef<TItem>[]
  const tableColumns = useMemo<ColumnDef<TItem>[]>(() => {
    return columns.map((col) => ({
      id: col.key,
      accessorKey: col.key,
      header: () => col.label,
      enableSorting: Boolean(col.sortable),
      sortDescFirst: false,
      meta: {
        className: col.className,
        width: col.width,
        pin: col.pin,
        hideOnMobile: col.hideOnMobile,
      },
      cell: ({ row }) => {
        const item = row.original;
        return col.render
          ? col.render(item[col.key], item, row.index)
          : formatCellValue(item[col.key]);
      },
    }));
  }, [columns]);

  // Keep only explicitly hidden columns in state so dynamically arriving columns (e.g. Custom Fields) stay visible.
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  // Sorting state synced from controlled props during render
  const [sorting, setSorting] = useState<SortingState>(() =>
    sortColumn ? [{ id: sortColumn, desc: sortDirection === "desc" }] : []
  );
  const [prevSortColumn, setPrevSortColumn] = useState(sortColumn);
  const [prevSortDirection, setPrevSortDirection] = useState(sortDirection);

  if (sortColumn !== prevSortColumn || sortDirection !== prevSortDirection) {
    setPrevSortColumn(sortColumn);
    setPrevSortDirection(sortDirection);
    if (sortColumn !== undefined) {
      setSorting(sortColumn ? [{ id: sortColumn, desc: sortDirection === "desc" }] : []);
    }
  }

  const handleSortingChange = useCallback((updaterOrValue: any) => {
    setSorting((prev) =>
      typeof updaterOrValue === "function" ? updaterOrValue(prev) : updaterOrValue
    );
  }, []);

  const table = useReactTable({
    data: filteredData,
    columns: tableColumns,
    getRowId: (row, index) => String(row.id ?? index),
    state: {
      sorting,
      columnVisibility,
    },
    manualSorting: isServerSort,
    enableSortingRemoval: false,
    sortDescFirst: false,
    onSortingChange: handleSortingChange,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: isServerSort ? undefined : getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const visibleLeafColumns = table.getVisibleLeafColumns();
  const visibleDataColumns = columns.filter(
    (col) => columnVisibility[col.key] !== false
  );

  // Determine actions column visibility (hides Actions completely when all actions return show() === false)
  const customActionRenderer = renderActions ?? renderRowActionButtons;
  const hasVisibleActions =
    Boolean(customActionRenderer) ||
    Boolean(
      actions &&
        actions.length > 0 &&
        (loading ||
          rows.length === 0 ||
          rows.some((r) => actions.some((action) => !action.show || action.show(r.original))))
    );

  // Track horizontal scroll overflow across LTR and RTL scrollLeft models
  useEffect(() => {
    const container = tableContainerRef.current;
    if (!container) return;

    const scrollable = container.querySelector(".overflow-auto") as HTMLElement | null;
    scrollElementRef.current = scrollable;
    if (!scrollable) return;

    const updateShadows = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scrollable;
      const maxScroll = Math.max(0, scrollWidth - clientWidth);
      if (maxScroll <= 1) {
        setShowStartShadow(false);
        setShowEndShadow(false);
        return;
      }
      const scrolledFromStart =
        direction === "rtl"
          ? scrollLeft <= 0
            ? Math.abs(scrollLeft)
            : maxScroll - scrollLeft
          : scrollLeft;
      setShowStartShadow(scrolledFromStart > 1);
      setShowEndShadow(scrolledFromStart < maxScroll - 1);
    };

    updateShadows();
    scrollable.addEventListener("scroll", updateShadows);
    window.addEventListener("resize", updateShadows);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateShadows);
      resizeObserver.observe(scrollable);
      if (scrollable.firstElementChild) {
        resizeObserver.observe(scrollable.firstElementChild);
      }
    }

    return () => {
      scrollable.removeEventListener("scroll", updateShadows);
      window.removeEventListener("resize", updateShadows);
      resizeObserver?.disconnect();
    };
  }, [direction, filteredData, columns, stickyActions]);

  // Virtualizer for large pages (opt-in via `enableVirtualization`)
  const shouldVirtualize =
    enableVirtualization && !loading && rows.length > virtualizationThreshold;
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollElementRef.current,
    estimateSize: () => (settings.spacingSize === "compact" ? 40 : 48),
    overscan: 8,
    enabled: shouldVirtualize,
  });

  const virtualItems = shouldVirtualize ? rowVirtualizer.getVirtualItems() : [];
  const virtualPaddingTop =
    shouldVirtualize && virtualItems.length > 0 ? virtualItems[0].start : 0;
  const virtualPaddingBottom =
    shouldVirtualize && virtualItems.length > 0
      ? Math.max(0, rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end)
      : 0;

  // Trigger sort with unified support for onSortChange, onSort, and client-side sorting
  const triggerColumnSort = useCallback(
    (columnId: string, toggleHandler?: ((event: unknown) => void) | undefined, event?: unknown) => {
      if (onSortChange) {
        const currentDir =
          sortColumn === columnId
            ? sortDirection ?? "asc"
            : sorting[0]?.id === columnId
              ? sorting[0].desc
                ? "desc"
                : "asc"
              : undefined;
        const nextDirection: "asc" | "desc" = currentDir === "asc" ? "desc" : "asc";
        onSortChange(columnId, nextDirection);
        onSort?.(columnId);
        if (sortColumn === undefined) {
          setSorting([{ id: columnId, desc: nextDirection === "desc" }]);
        }
        return;
      }

      if (onSort) {
        onSort(columnId);
        if (sortColumn === undefined) {
          toggleHandler?.(event);
        }
        return;
      }

      toggleHandler?.(event);
    },
    [onSortChange, onSort, sortColumn, sortDirection, sorting]
  );

  // Selection calculations & unified toggle emitters
  const rowIdsInOrder = useMemo(
    () => rows.map((r) => String(r.original.id ?? r.id)),
    [rows]
  );
  const allSelected =
    rowIdsInOrder.length > 0 &&
    effectiveSelectedIds.length >= rowIdsInOrder.length &&
    rowIdsInOrder.every((id) => effectiveSelectedIds.includes(id));
  const someSelected =
    effectiveSelectedIds.length > 0 &&
    !allSelected &&
    rowIdsInOrder.some((id) => effectiveSelectedIds.includes(id));

  const handleToggleAll = useCallback(
    (checked: boolean) => {
      onSelectAll?.(checked);
      if (onSelectionChange) {
        onSelectionChange(checked ? rowIdsInOrder : []);
      }
    },
    [onSelectAll, onSelectionChange, rowIdsInOrder]
  );

  const handleToggleOne = useCallback(
    (rowId: string, checked: boolean) => {
      onSelectItem?.(rowId, checked);
      if (onSelectionChange) {
        const next = checked
          ? effectiveSelectedIds.includes(rowId)
            ? effectiveSelectedIds
            : [...effectiveSelectedIds, rowId]
          : effectiveSelectedIds.filter((id) => id !== rowId);
        onSelectionChange(next);
      }
    },
    [onSelectItem, onSelectionChange, effectiveSelectedIds]
  );

  // Row and card styling driven by Settings + Nexus semantic tokens
  const getRowClasses = (isRowSelected: boolean, isClickable: boolean) => {
    const effectType = settings.hoverEffectType === "none" ? "elevate" : settings.hoverEffectType;
    const intensity =
      settings.hoverEffectIntensity === "none" ? "medium" : settings.hoverEffectIntensity;
    return cn(
      "relative border-b border-nx-line transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover motion-reduce:transition-none",
      "data-[state=selected]:bg-nx-accent-wash",
      // Explicit RTL-safe leading 2px --nx-accent bar whenever `className` overrides TableRow defaults
      "ltr:[&[data-state=selected]>td:first-child]:shadow-[inset_2px_0_0_var(--nx-accent)]",
      "rtl:[&[data-state=selected]>td:first-child]:shadow-[inset_-2px_0_0_var(--nx-accent)]",
      isRowSelected && "bg-nx-accent-wash",
      isClickable && "cursor-pointer",
      getTableHoverEffectClasses(effectType, intensity)
    );
  };

  const getCardClasses = () =>
    cn(
      "space-y-3 rounded-nx-lg border border-nx-line bg-nx-surface p-4",
      getHoverEffectClasses(settings.hoverEffectType, settings.hoverEffectIntensity)
    );

  // Empty & placeholder copy
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? t("common.search", { defaultValue: "Search..." });
  const resolvedEmptyTitle =
    emptyLabel ||
    t(hasActiveFilters ? "common.noMatchingRecords" : "common.noRecords", {
      defaultValue: hasActiveFilters ? "No matching records" : "No records found",
    });

  const resolvedEmptyNode =
    emptyState ||
    (typeof emptyMessage === "string" ? (
      <EmptyState bare icon={Inbox} title={emptyMessage} />
    ) : (
      emptyMessage
    )) || (
      <EmptyState
        bare
        variant={hasActiveFilters ? "filtered" : "empty"}
        icon={hasActiveFilters ? undefined : Inbox}
        title={resolvedEmptyTitle}
        description={
          hasActiveFilters
            ? t("common.noMatchingRecordsDescription", {
                defaultValue: "Try adjusting or clearing your active filters.",
              })
            : t("common.noRecordsDescription", {
                defaultValue: "No records to display at this time.",
              })
        }
        action={
          hasActiveFilters && onClearFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
              {t("common.clearFilters", { defaultValue: "Clear filters" })}
            </Button>
          ) : undefined
        }
      />
    );

  // Normalize pagination (supports pagination object or flat props)
  const rawPagination: TanStackCrudTablePagination | undefined = hidePagination
    ? undefined
    : pagination ??
      (onPageChange
        ? {
            currentPage: currentPage ?? page ?? 1,
            pageSize: pageSize ?? 10,
            itemsCount: totalCount ?? filteredData.length,
            pagesCount: Math.max(
              1,
              Math.ceil((totalCount ?? filteredData.length) / (pageSize ?? 10))
            ),
            onPageChange,
            onPageSizeChange,
            pageSizeOptions,
          }
        : undefined);

  const renderRowActionControl = (rowItem: TItem) => {
    if (customActionRenderer) {
      return customActionRenderer(rowItem);
    }
    const visibleRowActions = actions?.filter((a) => !a.show || a.show(rowItem)) ?? [];
    if (visibleRowActions.length === 0) return null;

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="h-8 w-8 p-0"
            aria-label={t("table.actions", { defaultValue: "Actions" })}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-[160px]"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          {visibleRowActions.map((action, actionIndex) => (
            <DropdownMenuItem
              key={actionIndex}
              onClick={() => {
                if (action.loading || action.disabled?.(rowItem)) return;
                action.onClick?.(rowItem);
              }}
              disabled={action.loading || action.disabled?.(rowItem)}
              title={action.tooltip}
              className={cn(
                action.variant === "destructive" && "text-nx-danger focus:text-nx-danger",
                action.className
              )}
            >
              {action.loading ? (
                <LoadingSpinner size="inline" className="me-2" />
              ) : (
                action.icon && (
                  <span className="me-2" aria-hidden="true">
                    {action.icon}
                  </span>
                )
              )}
              <span className="font-medium">{action.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const showSearchBar = onSearch !== undefined;
  const showColumnToggle = enableColumnVisibility && table.getAllLeafColumns().length > 1;
  const mobileColumns = visibleDataColumns.filter((col) => !col.hideOnMobile);

  return (
    <div
      dir={direction}
      data-table-style={tableStyle}
      role={loading ? "status" : undefined}
      aria-busy={loading || undefined}
      aria-label={loading ? t("common.loading", { defaultValue: "Loading" }) : undefined}
      className={cn("flex min-w-0 flex-col gap-3 w-full", className)}
    >
      {/* Inline Search + Column Visibility Bar */}
      {(showSearchBar || showColumnToggle) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {showSearchBar && (
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nx-ink-3"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                placeholder={resolvedSearchPlaceholder}
                aria-label={resolvedSearchPlaceholder}
                className="ps-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}

          {showColumnToggle && (
            <div className="flex items-center ms-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1.5 text-xs border-nx-line text-nx-ink hover:bg-nx-raised"
                  >
                    <Columns3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                    <span>{t("common.columns", { defaultValue: "Columns" })}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-48 bg-nx-popover border-nx-line"
                >
                  <DropdownMenuLabel className="text-xs font-semibold text-nx-ink-2">
                    {t("crud.toggleColumns", { defaultValue: "Toggle Columns" })}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-nx-line" />
                  {table.getAllLeafColumns().map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
                      className="text-xs capitalize"
                    >
                      {typeof column.columnDef.header === "function"
                        ? (column.columnDef.header as any)()
                        : (column.columnDef.header as any) ?? column.id}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      )}

      {/* Optional Inline Error Banner */}
      {error && (
        <Alert
          variant="destructive"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <AlertDescription className="text-sm">{error}</AlertDescription>
          </div>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="shrink-0"
            >
              <RefreshCw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {t("common.retry", { defaultValue: "Retry" })}
            </Button>
          )}
        </Alert>
      )}

      {/* Mobile Cards View (< md) */}
      <div className="block space-y-4 md:hidden">
        {loading ? (
          [0, 1, 2].map((i) => (
            <div key={`mobile-skeleton-${i}`} className={getCardClasses()}>
              {mobileColumns.map((column) => (
                <div
                  key={column.key}
                  className="flex items-center justify-between gap-2"
                >
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
          ))
        ) : rows.length === 0 ? (
          <div className="rounded-nx-lg border border-nx-line bg-nx-surface py-12 px-4 text-center text-nx-ink-3">
            {resolvedEmptyNode}
          </div>
        ) : (
          rows.map((row) => {
            const rowItem = row.original;
            const rowId = String(rowItem.id ?? row.id);
            const isCheckboxSelected = hasSelection && effectiveSelectedIds.includes(rowId);
            const isRowSelected =
              isCheckboxSelected ||
              (selectedRowId != null && rowId === String(selectedRowId));
            const visibleRowActions = actions?.filter((a) => !a.show || a.show(rowItem)) ?? [];
            const hasMobileActions =
              Boolean(customActionRenderer) || visibleRowActions.length > 0;

            const mobileCardTitle = String(
              (mobileColumns[0] ? rowItem[mobileColumns[0].key] : undefined) ??
                rowItem.name ??
                rowItem.title ??
                rowId
            );

            if (renderMobileCard) {
              return (
                <div key={rowId} className="relative rounded-nx-lg">
                  {onRowClick && (
                    <button
                      type="button"
                      aria-pressed={isRowSelected}
                      aria-label={mobileCardTitle}
                      onClick={() => onRowClick(rowItem)}
                      className="absolute inset-0 z-0 cursor-pointer rounded-nx-lg focus-visible:outline-none focus-visible:shadow-nx-focus"
                    />
                  )}
                  <div
                    className={cn(
                      onRowClick &&
                        "relative z-10 pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_[role=checkbox]]:pointer-events-auto"
                    )}
                  >
                    {renderMobileCard(rowItem, visibleRowActions)}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={rowId}
                className={cn(
                  "relative",
                  getCardClasses(),
                  isRowSelected && "border-nx-accent bg-nx-accent-wash"
                )}
              >
                {onRowClick && (
                  <button
                    type="button"
                    aria-pressed={isRowSelected}
                    aria-label={mobileCardTitle}
                    onClick={() => onRowClick(rowItem)}
                    className="absolute inset-0 z-0 cursor-pointer rounded-nx-lg focus-visible:outline-none focus-visible:shadow-nx-focus"
                  />
                )}
                <div
                  className={cn(
                    "space-y-3",
                    onRowClick &&
                      "relative z-10 pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_[role=checkbox]]:pointer-events-auto"
                  )}
                >
                  {hasSelection && (
                    <div className="flex items-center gap-2 border-b border-nx-line pb-2">
                      <Checkbox
                        aria-label={t("table.selectRow", {
                          id: rowId,
                          defaultValue: `Select row ${rowId}`,
                        })}
                        checked={isCheckboxSelected}
                        onCheckedChange={(checked) => handleToggleOne(rowId, Boolean(checked))}
                      />
                      <span className="text-sm text-nx-ink-3">
                        {t("table.select", { defaultValue: "Select" })}
                      </span>
                    </div>
                  )}

                  {mobileColumns.map((column) => {
                    const rawVal = rowItem[column.key];
                    return (
                      <div
                        key={column.key}
                        className="flex items-start justify-between gap-3"
                      >
                        <span className="shrink-0 whitespace-nowrap text-sm font-medium text-nx-ink-2">
                          {column.label}:
                        </span>
                        <span
                          className={cn(
                            "min-w-0 break-words text-end text-sm text-nx-ink",
                            typeof rawVal === "number" && "tabular-nums"
                          )}
                        >
                          {column.render
                            ? column.render(rawVal, rowItem, row.index)
                            : formatCellValue(rawVal)}
                        </span>
                      </div>
                    );
                  })}

                  {hasMobileActions && (
                    <div className="flex justify-end border-t border-nx-line pt-2">
                      {renderRowActionControl(rowItem)}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View (>= md) — direct child `> div` required by `[data-table-style]` CSS */}
      <div
        ref={tableContainerRef}
        className="hidden min-w-0 overflow-visible rounded-nx-lg border border-nx-line bg-nx-surface md:block"
      >
        <div
          className="relative"
          style={{
            paddingBlock: "calc(var(--spacing-unit) * 0.75)",
            paddingInline: "calc(var(--spacing-unit) * 0.5)",
          }}
        >
          <div className="relative [&>div]:max-h-[70dvh]">
            {showStartShadow && (
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-y-0 start-0 z-20 w-4 from-nx-surface to-transparent",
                  direction === "rtl" ? "bg-gradient-to-l" : "bg-gradient-to-r"
                )}
              />
            )}
            {showEndShadow && (
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-y-0 end-0 z-20 w-4 from-nx-surface to-transparent",
                  direction === "rtl" ? "bg-gradient-to-r" : "bg-gradient-to-l"
                )}
              />
            )}

            <Table dir={direction} className="relative">
              <TableHeader
                sticky
                className="sticky top-0 z-10 border-b border-nx-line-hi bg-nx-raised [&_th]:bg-nx-raised"
              >
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow
                    key={headerGroup.id}
                    className="border-b border-nx-line-hi bg-nx-raised hover:bg-nx-raised"
                  >
                    {hasSelection && (
                      <TableHead className="w-12 text-center text-xs font-semibold text-nx-ink-2">
                        <Checkbox
                          checked={allSelected ? true : someSelected ? "indeterminate" : false}
                          onCheckedChange={(checked) => handleToggleAll(Boolean(checked))}
                          aria-label={t("table.selectAll", { defaultValue: "Select all rows" })}
                        />
                      </TableHead>
                    )}

                    {headerGroup.headers.map((header) => {
                      const canSort = header.column.getCanSort();
                      const isSorted =
                        sortColumn !== undefined
                          ? sortColumn === header.column.id
                            ? (sortDirection ?? "asc")
                            : false
                          : header.column.getIsSorted();
                      const meta = (header.column.columnDef.meta ?? {}) as {
                        className?: string;
                        width?: string;
                        pin?: "left" | "right" | "none";
                      };
                      const ariaSortValue = canSort
                        ? isSorted === "asc"
                          ? "ascending"
                          : isSorted === "desc"
                            ? "descending"
                            : "none"
                        : undefined;
                      const toggleHandler = header.column.getToggleSortingHandler();

                      return (
                        <TableHead
                          key={header.id}
                          sortable={canSort}
                          sortDirection={isSorted || null}
                          aria-sort={ariaSortValue}
                          tabIndex={canSort ? 0 : undefined}
                          style={meta.width ? { width: meta.width, minWidth: meta.width } : undefined}
                          onClick={
                            canSort
                              ? (e) => triggerColumnSort(header.column.id, toggleHandler, e)
                              : undefined
                          }
                          onKeyDown={
                            canSort
                              ? (e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    triggerColumnSort(header.column.id, toggleHandler, e);
                                  }
                                }
                              : undefined
                          }
                          className={cn(
                            "whitespace-nowrap text-xs font-semibold text-nx-ink-2",
                            canSort &&
                              "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nx-accent",
                            meta.className,
                            getPinClasses(meta.pin, true)
                          )}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                        </TableHead>
                      );
                    })}

                    {hasVisibleActions && (
                      <TableHead
                        className={cn(
                          "whitespace-nowrap text-end text-xs font-semibold text-nx-ink-2",
                          customActionRenderer ? "w-auto" : "w-16",
                          stickyActions &&
                            "sticky end-0 z-20 border-s border-nx-line-hi bg-nx-raised"
                        )}
                      >
                        {t("table.actions", { defaultValue: "Actions" })}
                      </TableHead>
                    )}
                  </TableRow>
                ))}
              </TableHeader>

              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, rIdx) => (
                    <TableRow
                      key={`skeleton-${rIdx}`}
                      className={getRowClasses(false, false)}
                    >
                      {hasSelection && (
                        <TableCell className="w-12 text-center">
                          <Skeleton className="size-4 rounded-nx-sm mx-auto" />
                        </TableCell>
                      )}
                      {visibleLeafColumns.map((col) => {
                        const meta = (col.columnDef.meta ?? {}) as {
                          className?: string;
                          width?: string;
                          pin?: "left" | "right" | "none";
                        };
                        return (
                          <TableCell
                            key={col.id}
                            style={meta.width ? { width: meta.width } : undefined}
                            className={cn(meta.className, getPinClasses(meta.pin))}
                          >
                            <Skeleton className="h-4 w-full max-w-[160px] rounded-nx-sm" />
                          </TableCell>
                        );
                      })}
                      {hasVisibleActions && (
                        <TableCell
                          className={cn(
                            "text-end",
                            stickyActions &&
                              "sticky end-0 z-raised border-s border-nx-line bg-nx-surface"
                          )}
                        >
                          <Skeleton className="h-7 w-7 ms-auto rounded-nx-md" />
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={
                        visibleLeafColumns.length +
                        (hasSelection ? 1 : 0) +
                        (hasVisibleActions ? 1 : 0)
                      }
                      className="h-32 text-center text-nx-ink-3"
                    >
                      {resolvedEmptyNode}
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {virtualPaddingTop > 0 && (
                      <tr aria-hidden="true">
                        <td
                          colSpan={
                            visibleLeafColumns.length +
                            (hasSelection ? 1 : 0) +
                            (hasVisibleActions ? 1 : 0)
                          }
                          aria-hidden="true"
                          className="border-0 p-0"
                          style={{ height: `${virtualPaddingTop}px` }}
                        >
                          <span className="sr-only" />
                        </td>
                      </tr>
                    )}

                    {(shouldVirtualize
                      ? virtualItems.map((vItem) => rows[vItem.index])
                      : rows
                    ).map((row) => {
                      if (!row) return null;
                      const rowItem = row.original;
                      const rowId = String(rowItem.id ?? row.id);
                      const isCheckboxSelected =
                        hasSelection && effectiveSelectedIds.includes(rowId);
                      const isRowSelected =
                        isCheckboxSelected ||
                        (selectedRowId != null && rowId === String(selectedRowId));

                      return (
                        <TableRow
                          key={row.id}
                          selected={isRowSelected}
                          clickable={Boolean(onRowClick)}
                          onClick={
                            onRowClick
                              ? (e) => {
                                  if (isNestedInteractiveTarget(e.target, e.currentTarget)) return;
                                  onRowClick(rowItem);
                                }
                              : undefined
                          }
                          onKeyDown={
                            onRowClick
                              ? (e) => {
                                  if (
                                    (e.key === "Enter" || e.key === " ") &&
                                    !isNestedInteractiveTarget(e.target, e.currentTarget)
                                  ) {
                                    e.preventDefault();
                                    onRowClick(rowItem);
                                  }
                                }
                              : undefined
                          }
                          className={getRowClasses(isRowSelected, Boolean(onRowClick))}
                        >
                          {hasSelection && (
                            <TableCell className="w-12 text-center">
                              <Checkbox
                                checked={isCheckboxSelected}
                                onCheckedChange={(checked) =>
                                  handleToggleOne(rowId, Boolean(checked))
                                }
                                aria-label={t("table.selectRow", {
                                  id: rowId,
                                  defaultValue: `Select row ${rowId}`,
                                })}
                              />
                            </TableCell>
                          )}

                          {row.getVisibleCells().map((cell) => {
                            const meta = (cell.column.columnDef.meta ?? {}) as {
                              className?: string;
                              width?: string;
                              pin?: "left" | "right" | "none";
                            };
                            const rawValue = cell.getValue();
                            return (
                              <TableCell
                                key={cell.id}
                                style={
                                  meta.width ? { width: meta.width, minWidth: meta.width } : undefined
                                }
                                className={cn(
                                  "text-sm text-nx-ink",
                                  typeof rawValue === "number" && "tabular-nums",
                                  meta.className,
                                  getPinClasses(meta.pin)
                                )}
                              >
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </TableCell>
                            );
                          })}

                          {hasVisibleActions && (
                            <TableCell
                              className={cn(
                                "text-end",
                                stickyActions &&
                                  "sticky end-0 z-raised border-s border-nx-line bg-nx-surface"
                              )}
                            >
                              {renderRowActionControl(rowItem)}
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })}

                    {virtualPaddingBottom > 0 && (
                      <tr aria-hidden="true">
                        <td
                          colSpan={
                            visibleLeafColumns.length +
                            (hasSelection ? 1 : 0) +
                            (hasVisibleActions ? 1 : 0)
                          }
                          aria-hidden="true"
                          className="border-0 p-0"
                          style={{ height: `${virtualPaddingBottom}px` }}
                        >
                          <span className="sr-only" />
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Pagination Footer Bar */}
      {rawPagination && (() => {
        const itemsCount = Number.isFinite(rawPagination.itemsCount)
          ? Math.max(0, rawPagination.itemsCount!)
          : Number.isFinite(rawPagination.totalCount)
            ? Math.max(0, rawPagination.totalCount!)
            : filteredData.length;
        const activePageSize =
          Number.isFinite(rawPagination.pageSize) && rawPagination.pageSize > 0
            ? rawPagination.pageSize
            : 10;
        const activeCurrentPage =
          Number.isFinite(rawPagination.currentPage) && rawPagination.currentPage! > 0
            ? rawPagination.currentPage!
            : Number.isFinite(rawPagination.page) && rawPagination.page! > 0
              ? rawPagination.page!
              : 1;
        const activePagesCount =
          Number.isFinite(rawPagination.pagesCount) && rawPagination.pagesCount! > 0
            ? rawPagination.pagesCount!
            : Math.max(1, Math.ceil(itemsCount / activePageSize));

        const isFirstPage = activeCurrentPage <= 1;
        const isLastPage = activeCurrentPage >= activePagesCount;

        const pageNumbers: (number | string)[] = [];
        if (activePagesCount <= 7) {
          for (let i = 1; i <= activePagesCount; i++) {
            pageNumbers.push(i);
          }
        } else if (activeCurrentPage <= 4) {
          for (let i = 1; i <= 5; i++) pageNumbers.push(i);
          pageNumbers.push("...");
          pageNumbers.push(activePagesCount);
        } else if (activeCurrentPage >= activePagesCount - 3) {
          pageNumbers.push(1);
          pageNumbers.push("...");
          for (let i = activePagesCount - 4; i <= activePagesCount; i++) pageNumbers.push(i);
        } else {
          pageNumbers.push(1);
          pageNumbers.push("...");
          for (let i = activeCurrentPage - 1; i <= activeCurrentPage + 1; i++) {
            pageNumbers.push(i);
          }
          pageNumbers.push("...");
          pageNumbers.push(activePagesCount);
        }

        const startResult = itemsCount === 0 ? 0 : (activeCurrentPage - 1) * activePageSize + 1;
        const endResult =
          itemsCount === 0 ? 0 : Math.min(activeCurrentPage * activePageSize, itemsCount);

        return (
          <div className="rounded-nx-lg border border-nx-line bg-nx-surface">
            <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <p className="text-sm font-medium text-nx-ink-2 tabular-nums">
                  {t("table.showing", { defaultValue: "Showing" })}{" "}
                  <span dir="ltr">
                    {itemsCount === 0
                      ? "0–0"
                      : `${startResult.toLocaleString()}–${endResult.toLocaleString()}`}
                  </span>{" "}
                  {t("table.of", { defaultValue: "of" })} {itemsCount.toLocaleString()}{" "}
                  {t("table.results", { defaultValue: "results" })}
                </p>

                {rawPagination.onPageSizeChange && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-nx-ink-3">
                      {t("table.show", { defaultValue: "Show" })}:
                    </span>
                    <GenericSelect
                      type="single"
                      aria-label={t("table.perPage", { defaultValue: "Rows per page" })}
                      options={resolvePageSizeOptions(
                        rawPagination.pageSizeOptions,
                        activePageSize
                      ).map((size) => ({
                        value: String(size),
                        label: String(size),
                      }))}
                      value={String(activePageSize)}
                      onValueChange={(v: string | string[]) =>
                        rawPagination.onPageSizeChange?.(
                          Number(typeof v === "string" ? v : v[0])
                        )
                      }
                      className="h-8 w-auto min-w-[100px] max-w-[120px] text-center font-medium tabular-nums"
                      allowClear={false}
                    />
                    <span className="text-sm text-nx-ink-3">
                      {t("table.perPage", { defaultValue: "per page" })}
                    </span>
                  </div>
                )}
              </div>

              {activePagesCount > 1 && (
                <PaginationNav className="mx-0 w-auto justify-end">
                  <PaginationContent className="flex-wrap">
                    <PaginationItem>
                      <PaginationLink
                        href="#"
                        aria-label={t("table.firstPage", { defaultValue: "First page" })}
                        aria-disabled={isFirstPage || undefined}
                        tabIndex={isFirstPage ? -1 : undefined}
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.preventDefault();
                          if (isFirstPage) return;
                          rawPagination.onPageChange(1);
                        }}
                      >
                        {direction === "rtl" ? (
                          <ChevronsRight className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                        )}
                      </PaginationLink>
                    </PaginationItem>

                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        aria-disabled={isFirstPage || undefined}
                        tabIndex={isFirstPage ? -1 : undefined}
                        className="h-8"
                        onClick={(e) => {
                          e.preventDefault();
                          if (isFirstPage) return;
                          rawPagination.onPageChange(activeCurrentPage - 1);
                        }}
                      />
                    </PaginationItem>

                    {pageNumbers.map((pageItem, index) => {
                      if (pageItem === "...") {
                        return (
                          <PaginationItem key={`ellipsis-${index}`}>
                            <PaginationEllipsis className="h-8 w-8" />
                          </PaginationItem>
                        );
                      }

                      const pageNum = pageItem as number;
                      const isCurrent = pageNum === activeCurrentPage;

                      return (
                        <PaginationItem key={pageNum}>
                          <PaginationLink
                            href="#"
                            isActive={isCurrent}
                            aria-current={isCurrent ? "page" : undefined}
                            className="h-8 w-8 tabular-nums"
                            onClick={(e) => {
                              e.preventDefault();
                              if (isCurrent) return;
                              rawPagination.onPageChange(pageNum);
                            }}
                          >
                            {pageNum}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    })}

                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        aria-disabled={isLastPage || undefined}
                        tabIndex={isLastPage ? -1 : undefined}
                        className="h-8"
                        onClick={(e) => {
                          e.preventDefault();
                          if (isLastPage) return;
                          rawPagination.onPageChange(activeCurrentPage + 1);
                        }}
                      />
                    </PaginationItem>

                    <PaginationItem>
                      <PaginationLink
                        href="#"
                        aria-label={t("table.lastPage", { defaultValue: "Last page" })}
                        aria-disabled={isLastPage || undefined}
                        tabIndex={isLastPage ? -1 : undefined}
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.preventDefault();
                          if (isLastPage) return;
                          rawPagination.onPageChange(activePagesCount);
                        }}
                      >
                        {direction === "rtl" ? (
                          <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronsRight className="h-4 w-4" aria-hidden="true" />
                        )}
                      </PaginationLink>
                    </PaginationItem>

                    <PaginationItem className="ms-2 flex items-center gap-2 border-s border-nx-line ps-3">
                      <span className="whitespace-nowrap text-sm text-nx-ink-3">
                        {t("table.goToPage", { defaultValue: "Go to page" })}:
                      </span>
                      <Input
                        type="number"
                        min={1}
                        max={activePagesCount}
                        aria-label={t("table.goToPage", { defaultValue: "Go to page" })}
                        className="h-8 w-16 text-center tabular-nums"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const value = Number.parseInt(
                              (e.target as HTMLInputElement).value,
                              10
                            );
                            if (
                              Number.isFinite(value) &&
                              value >= 1 &&
                              value <= activePagesCount
                            ) {
                              rawPagination.onPageChange(value);
                              (e.target as HTMLInputElement).value = "";
                            }
                          }
                        }}
                        placeholder={String(activeCurrentPage)}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </PaginationNav>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export const TanStackCrudTable = memo(
  TanStackCrudTableInner
) as typeof TanStackCrudTableInner;
