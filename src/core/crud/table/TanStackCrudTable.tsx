/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useMemo, useCallback, useEffect, useRef, memo } from "react";
import { useRouter } from "@core/routing/navigation";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type Row,
  type SortingState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@core/ui/table";
import { Checkbox } from "@core/ui/checkbox";
import { Button } from "@core/ui/button";
import { Skeleton } from "@core/ui/skeleton";
import { EmptyState } from "@core/ui/empty-state";
import { Alert, AlertDescription } from "@core/ui/alert";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@core/ui/dropdown-menu";
import { downloadBlobFile } from "@core/common/file-download";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { useSettings } from "@core/providers/settings-provider";
import { sanitizeHttpUrl } from "@core/common/sanitize";
import { cn, getTableHoverEffectClasses } from "@core/common/utils";
import {
  Inbox,
  MoreHorizontal,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { DataGridToolbar } from "./DataGridToolbar";
import { DataGridFooter } from "./DataGridFooter";
import { DataGridMobileList } from "./DataGridMobileList";
import {
  buildAuthorizedDataGridExport,
  createDataGridFieldRestrictionChecker,
  filterAuthorizedDataGridColumns,
  filterAuthorizedFilterChips,
  filterAuthorizedFilterFields,
  filterRowsByAuthorizedColumns,
  isPresentationModeMenuAction,
  sanitizeFilterGroupForFls,
} from "./dataGridFlsAndExport";
import styles from "./datagrid.module.css";
import { useDataGridPreferences } from "./useDataGridPreferences";
import { useDataGridSavedViews } from "./useDataGridSavedViews";
import {
  applyColumnOrder,
  buildRowGroups,
  clampColumnWidth,
  CUSTOM_ACTIONS_WIDTH_PX,
  DEFAULT_MAX_COLUMN_WIDTH,
  DEFAULT_MIN_COLUMN_WIDTH,
  EXPAND_COLUMN_WIDTH_PX,
  formatCellValue,
  isInteractiveEventTarget,
  NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX,
  parseCssWidthPx,
  resolveEffectiveColumnVisibility,
  resolvePinnedOffsets,
  resolveSortColumnKey,
  WORKBENCH_BREAKPOINT_MEDIUM,
  type PinnedOffsetEntry,
} from "./dataGridUtils";
import type {
  DataGridColumn,
  DataGridColumnAlign,
  DataGridColumnPin,
  DataGridDensity,
  DataGridSavedViewSnapshot,
  TanStackCrudTablePagination,
  TanStackCrudTableProps,
} from "./types";

export type {
  DataGridBulkAction,
  DataGridBulkSelectionTarget,
  DataGridColumn,
  DataGridColumnAlign,
  DataGridColumnPin,
  DataGridColumnPriority,
  DataGridDensity,
  DataGridFilterChip,
  DataGridFilterField,
  DataGridFilterFieldType,
  DataGridFilterGroup,
  DataGridFilterOperator,
  DataGridFilterOption,
  DataGridFilterRule,
  DataGridPreferences,
  DataGridSavedViewSnapshot,
  DataGridSelectionScopeMode,
  TanStackCrudTablePagination,
  TanStackCrudTableProps,
} from "./types";

const EMPTY_SELECTED_IDS: string[] = [];
const EMPTY_EXPANDED_IDS: string[] = [];
const EMPTY_EXCLUDED_IDS: string[] = [];

function resolveAlignClass(align: DataGridColumnAlign): string {
  if (align === "center") return "text-center";
  if (align === "end") return "text-end";
  return "text-start";
}

function isGroupCollapsedEntry(record: Record<string, boolean>, key: string): boolean {
  return Object.hasOwn(record, key) && Boolean(record[key]);
}

function getPinnedCellStyle(pinEntry?: PinnedOffsetEntry): React.CSSProperties | undefined {
  if (!pinEntry) return undefined;
  return pinEntry.edge === "left"
    ? { insetInlineStart: `${pinEntry.offsetPx}px` }
    : { insetInlineEnd: `${pinEntry.offsetPx}px` };
}

function getPinnedCellClasses(pinEntry?: PinnedOffsetEntry, isHeader = false): string | undefined {
  if (!pinEntry) return undefined;
  if (pinEntry.edge === "left") {
    return cn(
      "sticky",
      pinEntry.offsetPx === 0 && "start-0",
      pinEntry.isBoundary ? "border-e border-nx-line-hi" : "border-e border-nx-line",
      isHeader ? "z-20 bg-nx-surface" : "z-raised bg-nx-surface",
    );
  }
  return cn(
    "sticky",
    pinEntry.offsetPx === 0 && "end-0",
    pinEntry.isBoundary ? "border-s border-nx-line-hi" : "border-s border-nx-line",
    isHeader ? "z-20 bg-nx-surface" : "z-raised bg-nx-surface",
  );
}

function getStickyActionsClasses(options: {
  isHeader?: boolean;
  hasRightPinned: boolean;
  hasHorizontalOverflow: boolean;
}): string {
  return cn(
    "sticky end-0 bg-nx-surface",
    options.isHeader ? "z-20" : "z-raised",
    (options.hasHorizontalOverflow || options.hasRightPinned) && "border-s border-nx-line",
  );
}

function isTypingEventTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function computeRtlScrollDistanceFromStart(scrollLeft: number, maxScroll: number): number {
  if (maxScroll <= 0) return 0;
  // Standard modern engines (Chromium, Firefox, WebKit) emit `0` at inline-start and negative values (`-maxScroll`) as user scrolls toward inline-end in RTL.
  if (scrollLeft <= 0) {
    return Math.min(maxScroll, Math.abs(scrollLeft));
  }
  // Legacy positive-RTL engines start at `maxScroll` and decrease toward `0`.
  return Math.max(0, Math.min(maxScroll, maxScroll - scrollLeft));
}

function TanStackCrudTableInner<TItem extends Record<string, any>>({
  data = [],
  columns = [],
  resource,
  restrictedFields,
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
  enableSelectAllMatching = false,
  selectAllMatching,
  excludedIds = EMPTY_EXCLUDED_IDS,
  onSelectAllMatchingChange,
  selectionScopeKey,
  invalidateSelectionOnQueryChange = false,
  onBulkActionExecute,
  selectedRowId,
  onRowClick,
  getRowHref,
  getItemDisplayName,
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
  refreshing = false,
  embeddedInLoadingRegion = false,
  error,
  onRetry,
  emptyState,
  emptyMessage,
  emptyLabel,
  hasActiveFilters = false,
  onClearFilters,
  className,
  enableColumnVisibility = true,
  columnsPanelDraftMode = false,
  overrideTableStyle,
  enableVirtualization = false,
  virtualizationThreshold = 50,
  enableResponsiveColumns = false,
  enableColumnResizing = false,
  columnWidths,
  onColumnWidthsChange,
  enableDensityToggle = false,
  density,
  onDensityChange,
  groupBy,
  onGroupByChange,
  hideToolbar = false,
  toolbarTestId = "datagrid-toolbar",
  toolbarFilters,
  toolbarActiveFilterCount,
  toolbarAppliedFilters,
  activeFilterChips,
  onRemoveFilterChip,
  onClearAllFilters,
  filterFields,
  filterGroup,
  onApplyFilterGroup,
  toolbarLeading,
  toolbarTrailing,
  bulkActions,
  onClearSelection,
  enableSavedViews = false,
  savedViews: savedViewsProp,
  activeSavedViewId: activeSavedViewIdProp,
  onApplySavedView,
  onSaveCurrentView,
  onDeleteSavedView,
  enableFocusMode = false,
  focusMode,
  onFocusModeChange,
  enableCsvExport = false,
  enableClipboardCopy = false,
  exportFilename,
  onExport,
  onRefresh,
  onOpenSavedViews,
  viewMode,
  onViewModeChange,
  defaultViewMode,
  defaultSummaryExpanded,
  enableSortMenu = true,
  tableId,
  persistPreferences = true,
  renderExpandedRow,
  expandedRowIds,
  onExpandedRowIdsChange,
  isRowExpandable,
  embedded = false,
}: TanStackCrudTableProps<TItem>) {
  const { t, direction } = useCrudI18n();
  const settings = useSettings();
  const router = useRouter();
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const rootContainerRef = useRef<HTMLDivElement>(null);
  const internalSearchInputRef = useRef<HTMLInputElement>(null);
  const effectiveSearchInputRef = searchInputRef ?? internalSearchInputRef;
  const tableElementRef = useRef<HTMLTableElement>(null);
  const headerCellRefs = useRef<Record<string, HTMLTableCellElement | null>>({});
  const isResizingRef = useRef(false);
  const rowMenuActionPendingRef = useRef(false);

  const [showStartShadow, setShowStartShadow] = useState(false);
  const [showEndShadow, setShowEndShadow] = useState(false);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const [measuredWidths, setMeasuredWidths] = useState<Record<string, number>>({});
  const [manualResponsiveShow, setManualResponsiveShow] = useState<string[]>([]);
  const [internalFocusMode, setInternalFocusMode] = useState(false);
  const [internalSelectAllMatching, setInternalSelectAllMatching] = useState(false);

  // Defense-in-depth Field-Level Security (FLS) predicate
  const resourceFieldRestricted = useIsFieldRestricted(resource);
  const isFieldRestricted = useMemo(
    () =>
      createDataGridFieldRestrictionChecker({
        isResourceFieldRestricted: resourceFieldRestricted,
        explicitRestrictedFields: restrictedFields,
      }),
    [resourceFieldRestricted, restrictedFields],
  );

  // Strip unauthorized FLS columns BEFORE any table, picker, sort, group, search, or export logic runs
  const authorizedColumns = useMemo(
    () => filterAuthorizedDataGridColumns(columns, isFieldRestricted),
    [columns, isFieldRestricted],
  );

  const authorizedFilterFields = useMemo(
    () => filterAuthorizedFilterFields(filterFields, isFieldRestricted),
    [filterFields, isFieldRestricted],
  );

  const authorizedFilterChips = useMemo(
    () => filterAuthorizedFilterChips(activeFilterChips, isFieldRestricted),
    [activeFilterChips, isFieldRestricted],
  );

  const sanitizedFilterGroup = useMemo(
    () =>
      filterGroup ? sanitizeFilterGroupForFls(filterGroup, null, isFieldRestricted) : undefined,
    [filterGroup, isFieldRestricted],
  );

  // Amendment A guard: strip any presentation-mode items from row ellipsis actions
  const authorizedRowActions = useMemo(
    () =>
      actions?.filter((a) => !isPresentationModeMenuAction(a as { id?: string; label?: string })),
    [actions],
  );

  const defaultDensityFromSettings: DataGridDensity =
    settings.tableStyle === "compact" || settings.spacingSize === "compact"
      ? "compact"
      : "comfortable";

  const {
    preferences,
    setColumnVisibility: setPersistedVisibility,
    setColumnOrder: setPersistedColumnOrder,
    setColumnSizing: setPersistedColumnSizing,
    setColumnPinning: setPersistedColumnPinning,
    applyColumnDraft,
    setDensity: setPersistedDensity,
    resetColumns: resetPersistedColumns,
  } = useDataGridPreferences({
    tableId,
    columns: authorizedColumns,
    persistPreferences,
    defaultDensity: defaultDensityFromSettings,
    defaultViewMode,
    defaultSummaryExpanded,
  });

  const savedViewsStore = useDataGridSavedViews({
    tableId,
    enabled: Boolean(enableSavedViews && !savedViewsProp),
    authorizedColumns,
    authorizedFilterFields,
    isRestricted: isFieldRestricted,
  });

  const effectiveSavedViews = savedViewsProp ?? savedViewsStore.savedViews;
  const effectiveActiveSavedViewId =
    activeSavedViewIdProp !== undefined ? activeSavedViewIdProp : savedViewsStore.activeViewId;

  const effectiveFocusMode = focusMode ?? internalFocusMode;
  const handleFocusModeChange = useCallback(
    (nextFocused: boolean) => {
      if (focusMode === undefined) {
        setInternalFocusMode(nextFocused);
      }
      onFocusModeChange?.(nextFocused);
    },
    [focusMode, onFocusModeChange],
  );

  const effectiveSelectAllMatching = selectAllMatching ?? internalSelectAllMatching;
  const handleSelectAllMatchingChange = useCallback(
    (nextAllMatching: boolean) => {
      if (selectAllMatching === undefined) {
        setInternalSelectAllMatching(nextAllMatching);
      }
      onSelectAllMatchingChange?.(nextAllMatching);
    },
    [onSelectAllMatchingChange, selectAllMatching],
  );

  const effectiveDensity: DataGridDensity = density ?? preferences.density;

  const handleDensityChange = useCallback(
    (next: DataGridDensity) => {
      if (density === undefined) {
        setPersistedDensity(next);
      }
      onDensityChange?.(next);
    },
    [density, onDensityChange, setPersistedDensity],
  );

  // Column width resizing state (controlled or persisted/uncontrolled)
  const effectiveColumnWidths = columnWidths ?? preferences.columnSizing;

  const applyColumnWidth = useCallback(
    (col: DataGridColumn<TItem>, rawWidth: number) => {
      const clamped = clampColumnWidth(rawWidth, col.minWidth, col.maxWidth);
      const nextMap = { ...effectiveColumnWidths, [col.key]: clamped };
      if (columnWidths === undefined) {
        setPersistedColumnSizing(nextMap);
      }
      onColumnWidthsChange?.(nextMap);
    },
    [columnWidths, effectiveColumnWidths, onColumnWidthsChange, setPersistedColumnSizing],
  );

  const resetSingleColumnWidth = useCallback(
    (colKey: string) => {
      if (!(colKey in effectiveColumnWidths)) return;
      const nextMap = { ...effectiveColumnWidths };
      delete nextMap[colKey];
      if (columnWidths === undefined) {
        setPersistedColumnSizing(nextMap);
      }
      onColumnWidthsChange?.(nextMap);
    },
    [columnWidths, effectiveColumnWidths, onColumnWidthsChange, setPersistedColumnSizing],
  );

  // Group-by state (controlled or uncontrolled), stripped if FLS-restricted
  const [internalGroupBy, setInternalGroupBy] = useState<string | null>(null);
  const rawActiveGroupBy = groupBy !== undefined ? groupBy : internalGroupBy;
  const activeGroupBy =
    rawActiveGroupBy &&
    !isFieldRestricted(rawActiveGroupBy) &&
    authorizedColumns.some((col) => col.key === rawActiveGroupBy)
      ? rawActiveGroupBy
      : null;
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const handleGroupByChange = useCallback(
    (nextKey: string | null) => {
      if (
        nextKey &&
        (isFieldRestricted(nextKey) || !authorizedColumns.some((col) => col.key === nextKey))
      ) {
        return;
      }
      if (groupBy === undefined) {
        setInternalGroupBy(nextKey);
      }
      setCollapsedGroups({});
      onGroupByChange?.(nextKey);
    },
    [authorizedColumns, groupBy, isFieldRestricted, onGroupByChange],
  );

  // Expandable row detail state (controlled or uncontrolled)
  const [internalExpandedIds, setInternalExpandedIds] = useState<string[]>(EMPTY_EXPANDED_IDS);
  const effectiveExpandedIds = expandedRowIds ?? internalExpandedIds;
  const hasExpandableRows = Boolean(renderExpandedRow);

  const toggleExpandedRow = useCallback(
    (rowId: string) => {
      const exists = effectiveExpandedIds.includes(rowId);
      const next = exists
        ? effectiveExpandedIds.filter((id) => id !== rowId)
        : [...effectiveExpandedIds, rowId];
      if (expandedRowIds === undefined) {
        setInternalExpandedIds(next);
      }
      onExpandedRowIdsChange?.(next);
    },
    [effectiveExpandedIds, expandedRowIds, onExpandedRowIdsChange],
  );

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
    if (!onSearch || searchDebounceMs <= 0) return;
    if (searchTerm === lastEmittedSearch) return;
    const handler = setTimeout(() => {
      setLastEmittedSearch(searchTerm);
      onSearch(searchTerm);
    }, searchDebounceMs);
    return () => clearTimeout(handler);
  }, [searchTerm, lastEmittedSearch, onSearch, searchDebounceMs]);

  const handleSearchInputChange = useCallback(
    (nextValue: string) => {
      setSearchTerm(nextValue);
      if (onSearch && searchDebounceMs <= 0) {
        setLastEmittedSearch(nextValue);
        onSearch(nextValue);
      }
    },
    [onSearch, searchDebounceMs],
  );

  const handleClearSearch = useCallback(() => {
    setSearchTerm("");
    if (onSearch) {
      setLastEmittedSearch("");
      onSearch("");
    }
  }, [onSearch]);

  // Client-side search strictly bounded to authorized FLS columns (never `Object.values(item)`)
  const filteredData = useMemo(() => {
    if (onSearch || !searchTerm) {
      return data || [];
    }
    return filterRowsByAuthorizedColumns(
      data || [],
      searchTerm,
      authorizedColumns,
      isFieldRestricted,
    );
  }, [authorizedColumns, data, isFieldRestricted, onSearch, searchTerm]);

  // Apply persisted column order + persisted logical pinning cleanly before building TanStack columns
  const orderedColumns = useMemo(() => {
    const ordered = applyColumnOrder(authorizedColumns, preferences.columnOrder);
    const pinMap = preferences.columnPinning;
    if (!pinMap) return ordered;
    return ordered.map((col) => {
      if (col.pinnable === false || !Object.hasOwn(pinMap, col.key)) return col;
      return { ...col, pin: pinMap[col.key] };
    });
  }, [authorizedColumns, preferences.columnOrder, preferences.columnPinning]);

  const manualResponsiveShowSet = useMemo(
    () => new Set(manualResponsiveShow),
    [manualResponsiveShow],
  );

  const customActionRendererProp = renderActions ?? renderRowActionButtons;
  const hasReservedActionsColumn =
    Boolean(customActionRendererProp) ||
    Boolean(
      authorizedRowActions &&
      authorizedRowActions.length > 0 &&
      (loading ||
        filteredData.length === 0 ||
        filteredData.some((item) =>
          authorizedRowActions.some((action) => !action.show || action.show(item)),
        )),
    );
  const reservedResponsiveWidthPx =
    (hasSelection ? 44 : 0) +
    (hasExpandableRows ? EXPAND_COLUMN_WIDTH_PX : 0) +
    (hasReservedActionsColumn ? (customActionRendererProp ? CUSTOM_ACTIONS_WIDTH_PX : 72) : 0);

  const effectiveVisibility = useMemo(
    () =>
      resolveEffectiveColumnVisibility({
        orderedColumns,
        persistedVisibility: preferences.columnVisibility,
        enableResponsiveColumns,
        containerWidth,
        manualResponsiveShow: manualResponsiveShowSet,
        reservedWidthPx: reservedResponsiveWidthPx,
      }),
    [
      orderedColumns,
      preferences.columnVisibility,
      enableResponsiveColumns,
      containerWidth,
      manualResponsiveShowSet,
      reservedResponsiveWidthPx,
    ],
  );

  const tableColumns = useMemo<ColumnDef<TItem>[]>(() => {
    return orderedColumns.map((col) => ({
      id: col.key,
      accessorKey: col.key,
      header: () => col.label,
      enableSorting: Boolean(col.sortable),
      sortDescFirst: false,
      meta: {
        columnConfig: col,
      },
      cell: ({ row }) => {
        const item = row.original;
        return col.render
          ? col.render(item[col.key], item, row.index)
          : formatCellValue(item[col.key]);
      },
    }));
  }, [orderedColumns]);

  const normalizedControlledSortColumn = useMemo(
    () => resolveSortColumnKey(orderedColumns, sortColumn),
    [orderedColumns, sortColumn],
  );
  const controlledTableSortColumn =
    normalizedControlledSortColumn &&
    !isFieldRestricted(normalizedControlledSortColumn) &&
    orderedColumns.some((col) => col.key === normalizedControlledSortColumn)
      ? normalizedControlledSortColumn
      : undefined;

  // Sorting state synced from controlled props during render
  const [sorting, setSorting] = useState<SortingState>(() =>
    controlledTableSortColumn
      ? [{ id: controlledTableSortColumn, desc: sortDirection === "desc" }]
      : [],
  );
  const [prevSortColumn, setPrevSortColumn] = useState(controlledTableSortColumn);
  const [prevSortDirection, setPrevSortDirection] = useState(sortDirection);

  if (controlledTableSortColumn !== prevSortColumn || sortDirection !== prevSortDirection) {
    setPrevSortColumn(controlledTableSortColumn);
    setPrevSortDirection(sortDirection);
    if (sortColumn !== undefined) {
      setSorting(
        controlledTableSortColumn
          ? [{ id: controlledTableSortColumn, desc: sortDirection === "desc" }]
          : [],
      );
    }
  }

  const handleSortingChange = useCallback((updaterOrValue: any) => {
    setSorting((prev) =>
      typeof updaterOrValue === "function" ? updaterOrValue(prev) : updaterOrValue,
    );
  }, []);

  // oxlint-disable-next-line react/incompatible-library
  const table = useReactTable({
    data: filteredData,
    columns: tableColumns,
    getRowId: (row, index) => String(row.id ?? index),
    state: {
      sorting,
      columnVisibility: effectiveVisibility,
    },
    manualSorting: isServerSort,
    enableSortingRemoval: false,
    sortDescFirst: false,
    onSortingChange: handleSortingChange,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: isServerSort ? undefined : getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const visibleLeafColumns = table.getVisibleLeafColumns();
  const visibleDataColumns = useMemo(
    () => orderedColumns.filter((col) => effectiveVisibility[col.key] !== false),
    [orderedColumns, effectiveVisibility],
  );

  const sortableColumns = useMemo(
    () => orderedColumns.filter((col) => Boolean(col.sortable)),
    [orderedColumns],
  );

  const groupableColumns = useMemo(
    () => orderedColumns.filter((col) => Boolean(col.groupable)),
    [orderedColumns],
  );

  // Determine actions column visibility (hides Actions completely when all actions return show() === false)
  const customActionRenderer = renderActions ?? renderRowActionButtons;
  const hasVisibleActions =
    Boolean(customActionRenderer) ||
    Boolean(
      authorizedRowActions &&
      authorizedRowActions.length > 0 &&
      (loading ||
        rows.length === 0 ||
        rows.some((r) =>
          authorizedRowActions.some((action) => !action.show || action.show(r.original)),
        )),
    );

  // Compute cumulative sticky offsets for pinned columns, checkbox, expand toggle, and actions
  const pinLayout = useMemo(
    () =>
      resolvePinnedOffsets({
        visibleColumns: visibleDataColumns,
        hasSelection,
        hasExpandableRows,
        hasVisibleActions,
        stickyActions,
        hasCustomActionRenderer: Boolean(customActionRenderer),
        columnWidths: effectiveColumnWidths,
        measuredWidths,
      }),
    [
      visibleDataColumns,
      hasSelection,
      hasExpandableRows,
      hasVisibleActions,
      stickyActions,
      customActionRenderer,
      effectiveColumnWidths,
      measuredWidths,
    ],
  );

  // Track horizontal scroll overflow across LTR and RTL scrollLeft models
  useEffect(() => {
    const container = tableContainerRef.current;
    if (!container) return;

    const scrollable = container.querySelector(".overflow-auto") as HTMLElement | null;
    if (!scrollable) return;

    const updateShadowsAndWidths = () => {
      if (enableResponsiveColumns) {
        const scrollerW = scrollable.clientWidth;
        const cw = scrollerW > 0 ? scrollerW : container.clientWidth;
        if (cw > 0) {
          setContainerWidth(cw);
        }
      }
      const { scrollLeft, scrollWidth, clientWidth } = scrollable;
      const maxScroll = Math.max(0, scrollWidth - clientWidth);
      const hasOverflow = maxScroll > 1;
      setHasHorizontalOverflow(hasOverflow);
      if (!hasOverflow) {
        setShowStartShadow(false);
        setShowEndShadow(false);
      } else {
        const scrolledFromStart =
          direction === "rtl"
            ? computeRtlScrollDistanceFromStart(scrollLeft, maxScroll)
            : scrollLeft;
        setShowStartShadow(scrolledFromStart > 1);
        setShowEndShadow(scrolledFromStart < maxScroll - 1);
      }

      if (pinLayout.hasLeftPinned || pinLayout.hasRightPinned) {
        setMeasuredWidths((prev) => {
          let dirty = false;
          const next = { ...prev };
          for (const col of visibleDataColumns) {
            if (col.pin !== "left" && col.pin !== "right") continue;
            const el = headerCellRefs.current[col.key];
            if (!el) continue;
            const w = el.clientWidth;
            if (w > 0 && next[col.key] !== w) {
              next[col.key] = w;
              dirty = true;
            }
          }
          return dirty ? next : prev;
        });
      }
    };

    updateShadowsAndWidths();
    scrollable.addEventListener("scroll", updateShadowsAndWidths);
    window.addEventListener("resize", updateShadowsAndWidths);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateShadowsAndWidths);
      resizeObserver.observe(scrollable);
      if (scrollable.firstElementChild) {
        resizeObserver.observe(scrollable.firstElementChild);
      }
    }

    return () => {
      scrollable.removeEventListener("scroll", updateShadowsAndWidths);
      window.removeEventListener("resize", updateShadowsAndWidths);
      resizeObserver?.disconnect();
    };
  }, [
    direction,
    enableResponsiveColumns,
    filteredData,
    orderedColumns,
    stickyActions,
    visibleDataColumns,
    pinLayout.hasLeftPinned,
    pinLayout.hasRightPinned,
  ]);

  // Measure container/viewport width for responsive priority tiers without mutating user prefs
  useEffect(() => {
    if (!enableResponsiveColumns) return;
    const el = tableContainerRef.current;

    const measure = () => {
      const scrollableEl = el?.querySelector(".overflow-auto") as HTMLElement | null;
      const scrollerW = scrollableEl?.clientWidth ?? 0;
      const cw = scrollerW > 0 ? scrollerW : (el?.clientWidth ?? 0);
      if (cw > 0) {
        setContainerWidth(cw);
      }
    };

    measure();
    window.addEventListener("resize", measure);
    let observer: ResizeObserver | undefined;
    if (el && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(el);
      const scrollableEl = el.querySelector(".overflow-auto") as HTMLElement | null;
      if (scrollableEl) {
        observer.observe(scrollableEl);
      }
    }

    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [enableResponsiveColumns]);

  const handleToggleColumnVisibility = useCallback(
    (columnId: string, visible: boolean) => {
      const targetCol = authorizedColumns.find((c) => c.key === columnId);
      if (!targetCol || targetCol.locked) return;

      setPersistedVisibility((prev) => ({ ...prev, [columnId]: visible }));
      setManualResponsiveShow((prev) => {
        if (visible) {
          return prev.includes(columnId) ? prev : [...prev, columnId];
        }
        return prev.filter((k) => k !== columnId);
      });
    },
    [authorizedColumns, setPersistedVisibility],
  );

  const handleReorderColumns = useCallback(
    (nextOrder: string[]) => {
      setPersistedColumnOrder(nextOrder);
    },
    [setPersistedColumnOrder],
  );

  const handleToggleColumnPin = useCallback(
    (columnId: string, nextPin: DataGridColumnPin) => {
      const targetCol = authorizedColumns.find((c) => c.key === columnId);
      if (!targetCol || targetCol.pinnable === false) return;
      setPersistedColumnPinning((prev) => ({ ...prev, [columnId]: nextPin }));
    },
    [authorizedColumns, setPersistedColumnPinning],
  );

  const handleResetColumns = useCallback(() => {
    setManualResponsiveShow([]);
    resetPersistedColumns();
  }, [resetPersistedColumns]);

  const handleApplyColumnDraft = useCallback(
    (draft: {
      columnVisibility: Record<string, boolean>;
      columnOrder: string[];
      columnPinning?: Record<string, DataGridColumnPin>;
      resetSizing?: boolean;
    }) => {
      applyColumnDraft(draft);
      setManualResponsiveShow((prev) => {
        const next = new Set(draft.resetSizing ? [] : prev);
        for (const col of authorizedColumns) {
          if (col.locked) continue;
          if (!Object.hasOwn(draft.columnVisibility, col.key)) continue;
          const nextVisible = draft.columnVisibility[col.key] !== false;
          const prevUserPref = Object.hasOwn(preferences.columnVisibility, col.key)
            ? preferences.columnVisibility[col.key]
            : undefined;
          const prevVisible =
            prevUserPref !== undefined ? prevUserPref !== false : !col.defaultHidden;
          if (nextVisible && (!prevVisible || (!draft.resetSizing && prev.includes(col.key)))) {
            next.add(col.key);
          } else if (!nextVisible) {
            next.delete(col.key);
          }
        }
        return Array.from(next);
      });
      if (draft.resetSizing) {
        onColumnWidthsChange?.({});
      }
    },
    [applyColumnDraft, authorizedColumns, onColumnWidthsChange, preferences.columnVisibility],
  );

  const resizeCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      resizeCleanupRef.current?.();
    };
  }, []);

  // Pointer column drag resize handler
  const startColumnResize = useCallback(
    (col: DataGridColumn<TItem>, startX: number, thEl: HTMLTableCellElement | null) => {
      if (isResizingRef.current) return;
      isResizingRef.current = true;
      const rectWidth = thEl ? Math.round(thEl.getBoundingClientRect().width) : 0;
      const startWidth =
        effectiveColumnWidths[col.key] ??
        (rectWidth > 0 ? rectWidth : (parseCssWidthPx(col.width) ?? col.minWidth ?? 160));

      const handleMove = (clientX: number) => {
        const rawDelta = clientX - startX;
        const signedDelta = direction === "rtl" ? -rawDelta : rawDelta;
        applyColumnWidth(col, startWidth + signedDelta);
      };

      const onPointerMove = (ev: PointerEvent) => handleMove(ev.clientX);

      const cleanup = () => {
        isResizingRef.current = false;
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", cleanup);
        window.removeEventListener("pointercancel", cleanup);
        if (resizeCleanupRef.current === cleanup) {
          resizeCleanupRef.current = null;
        }
      };

      resizeCleanupRef.current = cleanup;
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", cleanup);
      window.addEventListener("pointercancel", cleanup);
    },
    [applyColumnWidth, direction, effectiveColumnWidths],
  );

  // Expanded details render a second <tr> that cannot share the main row's measurement.
  const shouldVirtualize =
    enableVirtualization &&
    !loading &&
    !activeGroupBy &&
    !(hasExpandableRows && effectiveExpandedIds.length > 0) &&
    rows.length > virtualizationThreshold;
  const getRowKey = useCallback((index: number) => rows[index].id, [rows]);
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => tableElementRef.current?.parentElement ?? null,
    getItemKey: getRowKey,
    estimateSize: () =>
      effectiveDensity === "compact" ? 36 : effectiveDensity === "default" ? 44 : 52,
    overscan: 8,
    enabled: shouldVirtualize,
  });

  const virtualItems = shouldVirtualize ? rowVirtualizer.getVirtualItems() : [];
  const virtualPaddingTop = shouldVirtualize && virtualItems.length > 0 ? virtualItems[0].start : 0;
  const virtualPaddingBottom =
    shouldVirtualize && virtualItems.length > 0
      ? Math.max(0, rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end)
      : 0;

  const rawActiveSortColumn = sortColumn !== undefined ? sortColumn : sorting[0]?.id;
  const resolvedActiveSortColumn = useMemo(() => {
    const resolved = resolveSortColumnKey(authorizedColumns, rawActiveSortColumn);
    return resolved && !isFieldRestricted(resolved) ? resolved : undefined;
  }, [authorizedColumns, isFieldRestricted, rawActiveSortColumn]);
  const resolvedActiveSortDirection: "asc" | "desc" | undefined =
    sortColumn !== undefined
      ? resolvedActiveSortColumn
        ? (sortDirection ?? "asc")
        : undefined
      : sorting[0] && resolvedActiveSortColumn
        ? sorting[0].desc
          ? "desc"
          : "asc"
        : undefined;

  const handleSortSelect = useCallback(
    (columnId: string, nextDirection: "asc" | "desc") => {
      if (isFieldRestricted(columnId)) return;
      if (onSortChange) {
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
          setSorting([{ id: columnId, desc: nextDirection === "desc" }]);
        }
        return;
      }

      setSorting([{ id: columnId, desc: nextDirection === "desc" }]);
    },
    [isFieldRestricted, onSortChange, onSort, sortColumn],
  );

  // Trigger sort with unified support for onSortChange, onSort, and client-side sorting
  const triggerColumnSort = useCallback(
    (columnId: string, toggleHandler?: ((event: unknown) => void) | undefined, event?: unknown) => {
      if (isFieldRestricted(columnId)) return;
      if (onSortChange) {
        const currentDir =
          resolvedActiveSortColumn === columnId ? resolvedActiveSortDirection : undefined;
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
    [
      isFieldRestricted,
      onSortChange,
      onSort,
      resolvedActiveSortColumn,
      resolvedActiveSortDirection,
      sortColumn,
    ],
  );

  const navigateRowHref = useCallback(
    (safeHref: string, openInNewTab: boolean) => {
      if (openInNewTab) {
        if (typeof window !== "undefined") {
          window.open(safeHref, "_blank", "noopener,noreferrer");
        }
        return;
      }
      if (safeHref.startsWith("/")) {
        router.push(safeHref);
        return;
      }
      if (typeof window !== "undefined") {
        window.location.assign(safeHref);
      }
    },
    [router],
  );

  // Selection calculations & unified toggle emitters
  const rowIdsInOrder = useMemo(() => rows.map((r) => String(r.original.id ?? r.id)), [rows]);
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
      if (!checked && effectiveSelectAllMatching) {
        handleSelectAllMatchingChange(false);
      }
      onSelectAll?.(checked);
      if (onSelectionChange) {
        onSelectionChange(checked ? rowIdsInOrder : []);
      }
    },
    [
      effectiveSelectAllMatching,
      handleSelectAllMatchingChange,
      onSelectAll,
      onSelectionChange,
      rowIdsInOrder,
    ],
  );

  const handleToggleOne = useCallback(
    (rowId: string, checked: boolean) => {
      if (!checked && effectiveSelectAllMatching) {
        handleSelectAllMatchingChange(false);
      }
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
    [
      effectiveSelectAllMatching,
      effectiveSelectedIds,
      handleSelectAllMatchingChange,
      onSelectItem,
      onSelectionChange,
    ],
  );

  const resolvedClearSelection = useMemo(
    () =>
      onClearSelection ??
      (onSelectionChange
        ? () => {
            onSelectionChange([]);
          }
        : undefined),
    [onClearSelection, onSelectionChange],
  );

  // Query/filter change invalidation for `selectAllMatching` & opt-in `invalidateSelectionOnQueryChange`
  const derivedSelectionScopeSignature = useMemo(
    () =>
      selectionScopeKey ??
      JSON.stringify({
        s: onSearch ? (searchValue ?? lastEmittedSearch) : searchTerm,
        fg: sanitizedFilterGroup ?? null,
        chips: authorizedFilterChips.map((c) => `${c.id}:${c.valueLabel}`),
        r: resource ?? "",
      }),
    [
      authorizedFilterChips,
      lastEmittedSearch,
      onSearch,
      resource,
      sanitizedFilterGroup,
      searchTerm,
      searchValue,
      selectionScopeKey,
    ],
  );

  const prevScopeSignatureRef = useRef(derivedSelectionScopeSignature);
  useEffect(() => {
    if (prevScopeSignatureRef.current === derivedSelectionScopeSignature) return;
    prevScopeSignatureRef.current = derivedSelectionScopeSignature;
    if (effectiveSelectAllMatching) {
      handleSelectAllMatchingChange(false);
    }
    if (invalidateSelectionOnQueryChange && effectiveSelectedIds.length > 0) {
      resolvedClearSelection?.();
    }
  }, [
    derivedSelectionScopeSignature,
    effectiveSelectAllMatching,
    effectiveSelectedIds.length,
    handleSelectAllMatchingChange,
    invalidateSelectionOnQueryChange,
    resolvedClearSelection,
  ]);

  // Built-in FLS-safe CSV & TSV Clipboard Export
  const handleBuiltInCsvExport = useCallback(() => {
    const sourceRows = rows.map((r) => r.original);
    const { csvBlob } = buildAuthorizedDataGridExport({
      rows: sourceRows,
      rowIds: rowIdsInOrder,
      columns: orderedColumns,
      isRestricted: isFieldRestricted,
      effectiveVisibility,
      includeHiddenColumns: false,
      selectedIds: effectiveSelectedIds,
      selectAllMatching: effectiveSelectAllMatching,
      excludedIds,
    });
    const baseName = (exportFilename || tableId || resource || "records")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    downloadBlobFile(csvBlob, `${baseName || "records"}-export.csv`);
  }, [
    effectiveSelectAllMatching,
    effectiveSelectedIds,
    effectiveVisibility,
    excludedIds,
    exportFilename,
    isFieldRestricted,
    orderedColumns,
    resource,
    rowIdsInOrder,
    rows,
    tableId,
  ]);

  const handleBuiltInClipboardCopy = useCallback(() => {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    if (!clipboard || typeof clipboard.writeText !== "function") return;
    const sourceRows = rows.map((r) => r.original);
    const { tsvText } = buildAuthorizedDataGridExport({
      rows: sourceRows,
      rowIds: rowIdsInOrder,
      columns: orderedColumns,
      isRestricted: isFieldRestricted,
      effectiveVisibility,
      includeHiddenColumns: false,
      selectedIds: effectiveSelectedIds,
      selectAllMatching: effectiveSelectAllMatching,
      excludedIds,
    });
    void clipboard.writeText(tsvText);
  }, [
    effectiveSelectAllMatching,
    effectiveSelectedIds,
    effectiveVisibility,
    excludedIds,
    isFieldRestricted,
    orderedColumns,
    rowIdsInOrder,
    rows,
  ]);

  const resolvedExportHandler = onExport ?? (enableCsvExport ? handleBuiltInCsvExport : undefined);
  const resolvedClipboardHandler = enableClipboardCopy ? handleBuiltInClipboardCopy : undefined;

  // Normalize pagination (supports pagination object or flat props)
  const rawPagination: TanStackCrudTablePagination | undefined = hidePagination
    ? undefined
    : (pagination ??
      (onPageChange
        ? {
            currentPage: currentPage ?? page ?? 1,
            pageSize: pageSize ?? 10,
            itemsCount: totalCount ?? filteredData.length,
            pagesCount: Math.max(
              1,
              Math.ceil((totalCount ?? filteredData.length) / (pageSize ?? 10)),
            ),
            onPageChange,
            onPageSizeChange,
            pageSizeOptions,
          }
        : undefined));

  const resolvedTotalMatchingCount = (() => {
    if (rawPagination) {
      if (Number.isFinite(rawPagination.itemsCount)) {
        return Math.max(0, rawPagination.itemsCount!);
      }
      if (Number.isFinite(rawPagination.totalCount)) {
        return Math.max(0, rawPagination.totalCount!);
      }
    }
    if (typeof totalCount === "number" && Number.isFinite(totalCount)) {
      return Math.max(0, totalCount);
    }
    return filteredData.length;
  })();

  // Saved Views save/apply/delete handlers (strictly query/layout only, zero DEC-01 presentation modes)
  const handleSaveNewView = useCallback(
    (viewName: string) => {
      const payload: Omit<DataGridSavedViewSnapshot, "id" | "createdAt"> = {
        schemaVersion: 1,
        name: viewName,
        ...(searchTerm ? { searchQuery: searchTerm } : {}),
        ...(sanitizedFilterGroup && sanitizedFilterGroup.rules.length > 0
          ? { filterGroup: sanitizedFilterGroup }
          : {}),
        ...(resolvedActiveSortColumn
          ? {
              sortColumn: resolvedActiveSortColumn,
              sortDirection: resolvedActiveSortDirection ?? "asc",
            }
          : {}),
        ...(activeGroupBy !== null ? { groupBy: activeGroupBy } : {}),
        columnVisibility: preferences.columnVisibility,
        columnOrder: preferences.columnOrder,
        columnSizing: effectiveColumnWidths,
        ...(preferences.columnPinning ? { columnPinning: preferences.columnPinning } : {}),
        density: effectiveDensity,
        ...(rawPagination?.pageSize ? { pageSize: rawPagination.pageSize } : {}),
        ...(viewMode ? { viewMode } : {}),
      };
      if (onSaveCurrentView) {
        onSaveCurrentView(payload);
        return;
      }
      savedViewsStore.saveView(payload);
    },
    [
      activeGroupBy,
      effectiveColumnWidths,
      effectiveDensity,
      onSaveCurrentView,
      preferences.columnOrder,
      preferences.columnPinning,
      preferences.columnVisibility,
      rawPagination?.pageSize,
      resolvedActiveSortColumn,
      resolvedActiveSortDirection,
      sanitizedFilterGroup,
      savedViewsStore,
      searchTerm,
      viewMode,
    ],
  );

  const handleApplySavedView = useCallback(
    (view: DataGridSavedViewSnapshot) => {
      savedViewsStore.setActiveViewId(view.id);
      setManualResponsiveShow([]);
      if (view.columnVisibility) {
        setPersistedVisibility(view.columnVisibility);
      }
      if (view.columnOrder) {
        setPersistedColumnOrder(view.columnOrder);
      }
      if (view.columnPinning) {
        setPersistedColumnPinning(view.columnPinning);
      } else {
        setPersistedColumnPinning({});
      }
      if (view.columnSizing) {
        setPersistedColumnSizing(view.columnSizing);
        onColumnWidthsChange?.(view.columnSizing);
      }
      if (view.density) {
        handleDensityChange(view.density);
      }
      handleGroupByChange(
        view.groupBy && authorizedColumns.some((col) => col.key === view.groupBy)
          ? view.groupBy
          : null,
      );
      if (view.sortColumn && !isFieldRestricted(view.sortColumn)) {
        handleSortSelect(view.sortColumn, view.sortDirection ?? "asc");
      } else if (resolvedActiveSortColumn) {
        if (sortColumn === undefined) {
          setSorting([]);
        }
        onSortChange?.("", "asc");
      }
      const nextSearch = view.searchQuery ?? "";
      setSearchTerm(nextSearch);
      if (onSearch) {
        setLastEmittedSearch(nextSearch);
        onSearch(nextSearch);
      }
      if (onApplyFilterGroup) {
        const nextFilterGroup = view.filterGroup
          ? sanitizeFilterGroupForFls(view.filterGroup, null, isFieldRestricted)
          : { logic: "AND" as const, rules: [] };
        onApplyFilterGroup(nextFilterGroup);
      }
      if (view.pageSize) {
        const sizeHandler = rawPagination?.onPageSizeChange ?? onPageSizeChange;
        sizeHandler?.(view.pageSize);
      }
      if (view.viewMode) {
        onViewModeChange?.(view.viewMode);
      }
      onApplySavedView?.(view);
    },
    [
      authorizedColumns,
      handleDensityChange,
      handleGroupByChange,
      handleSortSelect,
      isFieldRestricted,
      onApplyFilterGroup,
      onApplySavedView,
      onColumnWidthsChange,
      onPageSizeChange,
      onSearch,
      onSortChange,
      onViewModeChange,
      rawPagination?.onPageSizeChange,
      resolvedActiveSortColumn,
      savedViewsStore,
      setPersistedColumnOrder,
      setPersistedColumnPinning,
      setPersistedColumnSizing,
      setPersistedVisibility,
      sortColumn,
    ],
  );

  const handleDeleteSavedView = useCallback(
    (viewId: string) => {
      if (onDeleteSavedView) {
        onDeleteSavedView(viewId);
        return;
      }
      savedViewsStore.deleteView(viewId);
    },
    [onDeleteSavedView, savedViewsStore],
  );

  const getRowClasses = (isRowSelected: boolean, isClickable: boolean) => {
    const hoverDisabled =
      settings.hoverEffectType === "none" || settings.hoverEffectIntensity === "none";
    return cn(
      "relative border-b border-nx-line transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
      hoverDisabled
        ? isRowSelected
          ? "hover:bg-nx-accent-wash"
          : "hover:bg-transparent"
        : "hover:bg-nx-hover",
      "data-[state=selected]:bg-nx-accent-wash",
      isRowSelected && "bg-nx-accent-wash",
      isClickable && "cursor-pointer",
      getTableHoverEffectClasses(settings.hoverEffectType, settings.hoverEffectIntensity),
    );
  };

  // Empty & placeholder copy
  const effectiveHasActiveFilters =
    hasActiveFilters ||
    Boolean(searchTerm.trim()) ||
    authorizedFilterChips.length > 0 ||
    Boolean(sanitizedFilterGroup && sanitizedFilterGroup.rules.length > 0);
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? t("common.search", { defaultValue: "Search..." });
  const resolvedEmptyTitle =
    emptyLabel ||
    t(effectiveHasActiveFilters ? "common.noMatchingRecords" : "common.noRecords", {
      defaultValue: effectiveHasActiveFilters ? "No matching records" : "No records found",
    });

  const resolvedClearEmptyFilters =
    onClearFilters ??
    onClearAllFilters ??
    (sanitizedFilterGroup && sanitizedFilterGroup.rules.length > 0 && onApplyFilterGroup
      ? () => onApplyFilterGroup({ logic: "AND", rules: [] })
      : undefined);

  const resolvedEmptyNode = emptyState ||
    (typeof emptyMessage === "string" ? (
      <EmptyState bare icon={Inbox} title={emptyMessage} />
    ) : (
      emptyMessage
    )) || (
      <EmptyState
        bare
        variant={effectiveHasActiveFilters ? "filtered" : "empty"}
        icon={effectiveHasActiveFilters ? undefined : Inbox}
        title={resolvedEmptyTitle}
        description={
          effectiveHasActiveFilters
            ? t("common.noMatchingRecordsDescription", {
                defaultValue: "Try adjusting or clearing your active filters.",
              })
            : t("common.noRecordsDescription", {
                defaultValue: "No records to display at this time.",
              })
        }
        action={
          effectiveHasActiveFilters && resolvedClearEmptyFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resolvedClearEmptyFilters}>
              {t("common.clearFilters", { defaultValue: "Clear filters" })}
            </Button>
          ) : undefined
        }
      />
    );

  const renderRowActionControl = (rowItem: TItem) => {
    if (customActionRenderer) {
      return customActionRenderer(rowItem);
    }
    const visibleRowActions = authorizedRowActions?.filter((a) => !a.show || a.show(rowItem)) ?? [];
    if (visibleRowActions.length === 0) return null;

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className={cn("h-8 w-8 p-0", styles.touchTarget)}
            aria-label={t("table.actions", { defaultValue: "Actions" })}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-[160px]"
          onCloseAutoFocus={(e) => {
            const hasOpenOverlay = Boolean(
              document.querySelector('[role="dialog"], [role="alertdialog"]'),
            );
            const shouldPreserveOverlayFocus = rowMenuActionPendingRef.current && hasOpenOverlay;
            rowMenuActionPendingRef.current = false;
            if (shouldPreserveOverlayFocus) {
              e.preventDefault();
            }
          }}
        >
          {visibleRowActions.map((action, actionIndex) => (
            <DropdownMenuItem
              key={actionIndex}
              onClick={() => {
                if (action.loading || action.disabled?.(rowItem)) return;
                rowMenuActionPendingRef.current = true;
                action.onClick?.(rowItem);
              }}
              disabled={action.loading || action.disabled?.(rowItem)}
              title={action.tooltip}
              className={cn(
                action.variant === "destructive" && "text-nx-danger focus:text-nx-danger",
                action.className,
              )}
            >
              {action.loading ? (
                <Skeleton shape="circle" className="me-2 size-3.5 shrink-0" />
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
  const showColumnToggle = enableColumnVisibility && orderedColumns.length > 1;
  const showSortButton = enableSortMenu && sortableColumns.length > 0;
  const showGroupMenu =
    groupableColumns.length > 0 && Boolean(onGroupByChange || groupBy === undefined);
  const hasToolbarItems =
    showSearchBar ||
    showSortButton ||
    showColumnToggle ||
    enableDensityToggle ||
    showGroupMenu ||
    enableSavedViews ||
    enableFocusMode ||
    Boolean(authorizedFilterFields.length > 0 && onApplyFilterGroup) ||
    authorizedFilterChips.length > 0 ||
    Boolean(toolbarFilters) ||
    Boolean(toolbarLeading) ||
    Boolean(toolbarTrailing) ||
    Boolean(toolbarAppliedFilters) ||
    Boolean(resolvedExportHandler) ||
    Boolean(resolvedClipboardHandler) ||
    Boolean(onRefresh) ||
    Boolean(onOpenSavedViews) ||
    ((effectiveSelectedIds.length > 0 || effectiveSelectAllMatching) &&
      (Boolean(bulkActions && bulkActions.length > 0) || Boolean(resolvedClearSelection)));
  const shouldRenderToolbar = !hideToolbar && hasToolbarItems;

  const primaryColumnKey = orderedColumns[0]?.key;
  const isNarrowContainer =
    enableResponsiveColumns && containerWidth > 0 && containerWidth < WORKBENCH_BREAKPOINT_MEDIUM;

  // Derive mobile card slots from FLS-authorized orderedColumns (respecting user prefs & hideOnMobile)
  const mobileColumns = useMemo(
    () =>
      orderedColumns.filter((col) => {
        if (col.locked) return true;
        if (col.hideOnMobile) return false;
        const userPrefValue = Object.hasOwn(preferences.columnVisibility, col.key)
          ? preferences.columnVisibility[col.key]
          : undefined;
        return userPrefValue !== undefined ? userPrefValue !== false : !col.defaultHidden;
      }),
    [orderedColumns, preferences.columnVisibility],
  );

  const totalColSpan =
    visibleLeafColumns.length +
    (hasSelection ? 1 : 0) +
    (hasExpandableRows ? 1 : 0) +
    (hasVisibleActions ? 1 : 0);

  // 3-step density geometry (`compact | default | comfortable`)
  const headDensityClass =
    effectiveDensity === "compact"
      ? "h-9 px-3"
      : effectiveDensity === "default"
        ? "h-10 px-3.5"
        : "h-11 px-4";
  const headCheckDensityClass =
    effectiveDensity === "compact" ? "h-9" : effectiveDensity === "default" ? "h-10" : "h-11";
  const cellDensityClass =
    effectiveDensity === "compact"
      ? "py-2 px-3"
      : effectiveDensity === "default"
        ? "py-2.5 px-3.5"
        : "py-3 px-4";
  const cellCheckDensityClass =
    effectiveDensity === "compact" ? "py-2" : effectiveDensity === "default" ? "py-2.5" : "py-3";

  const activePageNumber =
    rawPagination?.currentPage ?? rawPagination?.page ?? currentPage ?? page ?? 1;
  const activePageSizeNumber = rawPagination?.pageSize ?? pageSize ?? 10;
  const pageRowOffset = Math.max(0, (activePageNumber - 1) * activePageSizeNumber);

  const rowGroups = useMemo(() => {
    if (!activeGroupBy || loading || rows.length === 0) return null;
    return buildRowGroups(
      rows,
      activeGroupBy,
      t("crud.table.ungrouped", { defaultValue: "Ungrouped" }),
    );
  }, [activeGroupBy, loading, rows, t]);

  // Container-scoped keyboard shortcut (`/` or layout-invariant `Ctrl/Cmd+K`) to focus quick search
  useEffect(() => {
    const rootEl = rootContainerRef.current;
    if (!rootEl || !showSearchBar) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingEventTarget(e.target)) return;
      if (
        typeof document !== "undefined" &&
        document.querySelector('[role="dialog"][data-state="open"]')
      ) {
        return;
      }

      const isPlainSlash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;
      const isScopedCmdK = embedded && isCommandSearchShortcut(e);

      if (isPlainSlash || isScopedCmdK) {
        e.preventDefault();
        e.stopPropagation();
        effectiveSearchInputRef.current?.focus();
      }
    };

    rootEl.addEventListener("keydown", onKeyDown);
    return () => rootEl.removeEventListener("keydown", onKeyDown);
  }, [effectiveSearchInputRef, embedded, showSearchBar]);

  const renderDataRow = (row: Row<TItem>, displayIndex: number) => {
    const rowItem = row.original;
    const rowId = String(rowItem.id ?? row.id);
    const isCheckboxSelected =
      hasSelection &&
      (effectiveSelectAllMatching
        ? !excludedIds.includes(rowId)
        : effectiveSelectedIds.includes(rowId));
    const isRowSelected =
      isCheckboxSelected || (selectedRowId != null && rowId === String(selectedRowId));
    const canExpand = hasExpandableRows && (!isRowExpandable || isRowExpandable(rowItem));
    const isExpanded = canExpand && effectiveExpandedIds.includes(rowId);

    const rawHref = getRowHref ? getRowHref(rowItem) : null;
    const safeHref = rawHref ? sanitizeHttpUrl(rawHref, { allowRelative: true }) : null;
    const isRowClickable = Boolean(onRowClick) || Boolean(safeHref);

    const firstRailClass = isRowSelected
      ? "relative before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:w-0.5 before:bg-nx-accent before:content-['']"
      : undefined;

    let renderedFirstCell = false;
    const claimFirstCellRail = () => {
      if (renderedFirstCell) return undefined;
      renderedFirstCell = true;
      return firstRailClass;
    };

    const visibleCells = row.getVisibleCells();
    let colIndexCursor = 1;

    const activateRow = (openInNewTab: boolean) => {
      if (openInNewTab && safeHref) {
        navigateRowHref(safeHref, true);
        return;
      }
      if (onRowClick) {
        onRowClick(rowItem);
        return;
      }
      if (safeHref) {
        navigateRowHref(safeHref, false);
      }
    };

    return (
      <React.Fragment key={row.id}>
        <TableRow
          ref={shouldVirtualize ? rowVirtualizer.measureElement : undefined}
          data-index={shouldVirtualize ? displayIndex : undefined}
          selected={isRowSelected}
          clickable={isRowClickable}
          aria-rowindex={pageRowOffset + displayIndex + 2}
          data-row-href={safeHref ?? undefined}
          onClick={
            isRowClickable
              ? (e) => {
                  if (isInteractiveEventTarget(e.target, e.currentTarget)) return;
                  activateRow(e.ctrlKey || e.metaKey);
                }
              : undefined
          }
          onAuxClick={
            safeHref
              ? (e) => {
                  if (e.button !== 1) return;
                  if (isInteractiveEventTarget(e.target, e.currentTarget)) return;
                  e.preventDefault();
                  activateRow(true);
                }
              : undefined
          }
          onKeyDown={
            isRowClickable
              ? (e) => {
                  if (
                    (e.key === "Enter" || e.key === " ") &&
                    !isInteractiveEventTarget(e.target, e.currentTarget)
                  ) {
                    e.preventDefault();
                    activateRow(e.ctrlKey || e.metaKey);
                  }
                }
              : undefined
          }
          className={getRowClasses(isRowSelected, isRowClickable)}
        >
          {hasSelection && (
            <TableCell
              aria-colindex={colIndexCursor++}
              style={
                pinLayout.selectionStartOffset !== undefined
                  ? { insetInlineStart: `${pinLayout.selectionStartOffset}px` }
                  : undefined
              }
              className={cn(
                "w-12 text-center",
                cellCheckDensityClass,
                claimFirstCellRail(),
                pinLayout.selectionStartOffset !== undefined &&
                  "sticky start-0 z-raised border-e border-nx-line bg-nx-surface",
              )}
            >
              <span className={styles.touchCheckboxWrap}>
                <Checkbox
                  checked={isCheckboxSelected}
                  onCheckedChange={(checked) => handleToggleOne(rowId, Boolean(checked))}
                  aria-label={t("table.selectRow", {
                    id: getItemDisplayName?.(rowItem) || rowId,
                    defaultValue: `Select row ${getItemDisplayName?.(rowItem) || rowId}`,
                  })}
                />
              </span>
            </TableCell>
          )}

          {hasExpandableRows && (
            <TableCell
              aria-colindex={colIndexCursor++}
              style={
                pinLayout.expandStartOffset !== undefined
                  ? { insetInlineStart: `${pinLayout.expandStartOffset}px` }
                  : undefined
              }
              className={cn(
                "w-10 text-center",
                cellDensityClass,
                claimFirstCellRail(),
                pinLayout.expandStartOffset !== undefined &&
                  "sticky z-raised border-e border-nx-line bg-nx-surface",
              )}
            >
              {canExpand && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-expanded={isExpanded}
                  aria-label={t(isExpanded ? "common.collapse" : "common.expand", {
                    defaultValue: isExpanded ? "Collapse" : "Expand",
                  })}
                  onClick={() => toggleExpandedRow(rowId)}
                  className={cn(
                    "h-7 min-h-0 w-7 p-0 text-nx-ink-3 hover:text-nx-ink",
                    styles.touchTarget,
                  )}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  ) : direction === "rtl" ? (
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              )}
            </TableCell>
          )}

          {visibleCells.map((cell) => {
            const cellColIdx = colIndexCursor++;
            const meta = (cell.column.columnDef.meta ?? {}) as {
              columnConfig?: DataGridColumn<TItem>;
            };
            const colCfg = meta.columnConfig;
            const rawValue = cell.getValue();
            const isNumeric = Boolean(colCfg?.numeric);
            const effectiveAlign: DataGridColumnAlign =
              colCfg?.align ?? (isNumeric ? "end" : "start");
            const resizedPx = colCfg ? effectiveColumnWidths[colCfg.key] : undefined;
            const pinEntry = colCfg ? pinLayout.columnOffsets[colCfg.key] : undefined;
            const isConstrainedPrimary =
              isNarrowContainer &&
              Boolean(colCfg && (colCfg.locked || colCfg.key === primaryColumnKey));
            const effectiveCellMinWidth =
              colCfg?.minWidth && !resizedPx
                ? isConstrainedPrimary
                  ? Math.min(colCfg.minWidth, NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX)
                  : colCfg.minWidth
                : undefined;

            const cellStyle: React.CSSProperties = {
              ...(resizedPx
                ? { width: `${resizedPx}px`, minWidth: `${resizedPx}px` }
                : colCfg?.width
                  ? { width: colCfg.width, minWidth: colCfg.width }
                  : {}),
              ...(effectiveCellMinWidth ? { minWidth: `${effectiveCellMinWidth}px` } : {}),
              ...(colCfg?.maxWidth ? { maxWidth: `${colCfg.maxWidth}px` } : {}),
              ...getPinnedCellStyle(pinEntry),
            };

            return (
              <TableCell
                key={cell.id}
                aria-colindex={cellColIdx}
                variant={isNumeric ? "numeric" : "default"}
                style={Object.keys(cellStyle).length > 0 ? cellStyle : undefined}
                className={cn(
                  "text-sm text-nx-ink",
                  cellDensityClass,
                  resolveAlignClass(effectiveAlign),
                  isConstrainedPrimary &&
                    "min-w-0 max-w-[240px] overflow-hidden [&>*]:min-w-0! [&>*]:max-w-full!",
                  (isNumeric || typeof rawValue === "number") && "tabular-nums",
                  claimFirstCellRail(),
                  colCfg?.className,
                  getPinnedCellClasses(pinEntry, false),
                )}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            );
          })}

          {hasVisibleActions && (
            <TableCell
              aria-colindex={colIndexCursor++}
              style={
                stickyActions
                  ? { insetInlineEnd: `${pinLayout.actionsEndOffset ?? 0}px` }
                  : undefined
              }
              className={cn(
                "text-end",
                cellDensityClass,
                stickyActions &&
                  getStickyActionsClasses({
                    hasRightPinned: pinLayout.hasRightPinned,
                    hasHorizontalOverflow,
                  }),
              )}
            >
              <div data-stop-row-click="true" className="inline-flex justify-end">
                {renderRowActionControl(rowItem)}
              </div>
            </TableCell>
          )}
        </TableRow>

        {isExpanded && renderExpandedRow && (
          <TableRow
            data-testid={`expanded-row-${rowId}`}
            className="border-b border-nx-line bg-nx-ground hover:bg-nx-ground"
          >
            <TableCell colSpan={totalColSpan} className="px-4 py-3 text-sm text-nx-ink">
              {renderExpandedRow(rowItem)}
            </TableCell>
          </TableRow>
        )}
      </React.Fragment>
    );
  };

  const liveAnnouncement = loading
    ? t("common.loading", { defaultValue: "Loading..." })
    : refreshing
      ? t("common.refreshing", { defaultValue: "Refreshing..." })
      : "";

  return (
    <div
      ref={rootContainerRef}
      dir={direction}
      data-table-style={tableStyle}
      data-density={effectiveDensity}
      data-focus-mode={effectiveFocusMode ? "true" : undefined}
      data-embedded={embedded ? "true" : undefined}
      aria-busy={!embeddedInLoadingRegion && (loading || refreshing) ? true : undefined}
      className={cn("flex w-full min-w-0 flex-col gap-3", className)}
    >
      {/* Single-ARIA-owner live announcement (`F-A11Y-006`) when not hosted inside an outer LoadingRegion */}
      {!embeddedInLoadingRegion && <output className="sr-only">{liveAnnouncement}</output>}

      {/* Optional Inline Error Banner */}
      {error && (
        <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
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

      {/* Single Flush Surface Card enclosing Toolbar + Refresh Hairline + Table/MobileList + Fused Footer */}
      <div
        data-scripe-grid-surface=""
        data-density={effectiveDensity}
        className="min-w-0 overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface"
      >
        {shouldRenderToolbar && (
          <DataGridToolbar
            toolbarTestId={toolbarTestId}
            showSearchBar={showSearchBar}
            searchTerm={searchTerm}
            appliedSearchTerm={onSearch ? (searchValue ?? lastEmittedSearch) : searchTerm}
            onSearchChange={handleSearchInputChange}
            onClearSearch={handleClearSearch}
            searchInputRef={effectiveSearchInputRef}
            searchPlaceholder={resolvedSearchPlaceholder}
            toolbarFilters={toolbarFilters}
            toolbarActiveFilterCount={toolbarActiveFilterCount}
            toolbarAppliedFilters={toolbarAppliedFilters}
            activeFilterChips={authorizedFilterChips}
            onRemoveFilterChip={onRemoveFilterChip}
            onClearAllFilters={onClearAllFilters}
            filterFields={authorizedFilterFields}
            filterGroup={sanitizedFilterGroup}
            onApplyFilterGroup={onApplyFilterGroup}
            toolbarLeading={toolbarLeading}
            toolbarTrailing={toolbarTrailing}
            orderedColumns={orderedColumns}
            defaultColumns={authorizedColumns}
            effectiveVisibility={effectiveVisibility}
            persistedVisibility={preferences.columnVisibility}
            effectivePinning={preferences.columnPinning}
            columnsPanelDraftMode={columnsPanelDraftMode}
            onApplyColumnDraft={handleApplyColumnDraft}
            sortableColumns={sortableColumns}
            activeSortColumn={resolvedActiveSortColumn}
            activeSortDirection={resolvedActiveSortDirection}
            onSortSelect={handleSortSelect}
            showSortButton={showSortButton}
            groupableColumns={groupableColumns}
            groupBy={activeGroupBy}
            onGroupByChange={groupableColumns.length > 0 ? handleGroupByChange : onGroupByChange}
            showColumnToggle={showColumnToggle}
            onToggleColumnVisibility={handleToggleColumnVisibility}
            onReorderColumns={handleReorderColumns}
            onToggleColumnPin={handleToggleColumnPin}
            onResetColumns={handleResetColumns}
            enableDensityToggle={enableDensityToggle}
            density={effectiveDensity}
            onDensityChange={handleDensityChange}
            selectedIds={effectiveSelectedIds}
            currentPageRowIds={rowIdsInOrder}
            currentPageRowCount={rowIdsInOrder.length}
            allPageSelected={allSelected}
            totalMatchingCount={resolvedTotalMatchingCount}
            enableSelectAllMatching={enableSelectAllMatching}
            selectAllMatching={effectiveSelectAllMatching}
            excludedIds={excludedIds}
            selectionScopeKey={derivedSelectionScopeSignature}
            onSelectAllMatchingChange={handleSelectAllMatchingChange}
            bulkActions={bulkActions}
            onBulkActionExecute={onBulkActionExecute}
            onClearSelection={resolvedClearSelection}
            enableSavedViews={enableSavedViews}
            savedViews={effectiveSavedViews}
            activeSavedViewId={effectiveActiveSavedViewId}
            onApplySavedView={handleApplySavedView}
            onSaveNewView={handleSaveNewView}
            onDeleteSavedView={handleDeleteSavedView}
            enableFocusMode={enableFocusMode}
            focusMode={effectiveFocusMode}
            onFocusModeChange={handleFocusModeChange}
            onExport={resolvedExportHandler}
            onCopyToClipboard={resolvedClipboardHandler}
            onRefresh={onRefresh}
            onOpenSavedViews={onOpenSavedViews}
          />
        )}

        {/* Non-blocking 2px background refresh hairline when standalone (outer QueryUiStateFrame owns it when embeddedInLoadingRegion) */}
        {refreshing && !loading && !embeddedInLoadingRegion && (
          <div
            aria-hidden="true"
            data-testid="datagrid-refresh-hairline"
            className={styles.refreshHairline}
          />
        )}

        {/* Mobile Sleek 3-Line Cards (< md) */}
        <DataGridMobileList
          rows={rows}
          mobileColumns={mobileColumns}
          loading={loading}
          hasSelection={hasSelection}
          effectiveSelectedIds={
            effectiveSelectAllMatching
              ? rowIdsInOrder.filter((id) => !excludedIds.includes(id))
              : effectiveSelectedIds
          }
          selectedRowId={selectedRowId}
          onToggleOne={handleToggleOne}
          onRowClick={onRowClick}
          getRowHref={getRowHref}
          getItemDisplayName={getItemDisplayName}
          onNavigateRow={navigateRowHref}
          actions={authorizedRowActions}
          hasCustomActionRenderer={Boolean(customActionRenderer)}
          renderRowActionControl={renderRowActionControl}
          renderMobileCard={renderMobileCard}
          resolvedEmptyNode={resolvedEmptyNode}
        />

        {/* Desktop Table View (>= md) */}
        <div ref={tableContainerRef} className="relative hidden min-w-0 md:block">
          <div className="relative [&>div]:max-h-[70dvh]">
            {showStartShadow && (
              <div
                aria-hidden="true"
                data-scroll-fade="start"
                className="pointer-events-none absolute inset-y-0 start-0 z-20 w-4 bg-nx-surface"
                style={{
                  maskImage:
                    direction === "rtl"
                      ? "linear-gradient(to left, black, transparent)" // taste-skill-ignore
                      : "linear-gradient(to right, black, transparent)", // taste-skill-ignore
                  WebkitMaskImage:
                    direction === "rtl"
                      ? "linear-gradient(to left, black, transparent)" // taste-skill-ignore
                      : "linear-gradient(to right, black, transparent)", // taste-skill-ignore
                }}
              />
            )}
            {showEndShadow && (
              <div
                aria-hidden="true"
                data-scroll-fade="end"
                className="pointer-events-none absolute inset-y-0 end-0 z-20 w-4 bg-nx-surface"
                style={{
                  maskImage:
                    direction === "rtl"
                      ? "linear-gradient(to right, black, transparent)" // taste-skill-ignore
                      : "linear-gradient(to left, black, transparent)", // taste-skill-ignore
                  WebkitMaskImage:
                    direction === "rtl"
                      ? "linear-gradient(to right, black, transparent)" // taste-skill-ignore
                      : "linear-gradient(to left, black, transparent)", // taste-skill-ignore
                }}
              />
            )}

            <Table
              ref={tableElementRef}
              dir={direction}
              aria-colcount={totalColSpan}
              aria-rowcount={resolvedTotalMatchingCount + 1}
              className="relative"
            >
              <TableHeader
                sticky
                className="sticky top-0 z-10 border-b border-nx-line bg-nx-surface [&_th]:bg-nx-surface"
              >
                {table.getHeaderGroups().map((headerGroup) => {
                  let headColIdx = 1;
                  return (
                    <TableRow
                      key={headerGroup.id}
                      aria-rowindex={1}
                      className="border-b border-nx-line bg-nx-surface hover:bg-nx-surface"
                    >
                      {hasSelection && (
                        <TableHead
                          aria-colindex={headColIdx++}
                          style={
                            pinLayout.selectionStartOffset !== undefined
                              ? { insetInlineStart: `${pinLayout.selectionStartOffset}px` }
                              : undefined
                          }
                          className={cn(
                            "w-12 text-center text-[13px] font-medium text-nx-ink-2",
                            headCheckDensityClass,
                            pinLayout.selectionStartOffset !== undefined &&
                              "sticky start-0 z-20 border-e border-nx-line bg-nx-surface",
                          )}
                        >
                          <span className={styles.touchCheckboxWrap}>
                            <Checkbox
                              checked={
                                effectiveSelectAllMatching && excludedIds.length === 0
                                  ? true
                                  : allSelected
                                    ? true
                                    : someSelected || effectiveSelectAllMatching
                                      ? "indeterminate"
                                      : false
                              }
                              onCheckedChange={(checked) => handleToggleAll(Boolean(checked))}
                              aria-label={t("table.selectAll", {
                                defaultValue: "Select all rows",
                              })}
                            />
                          </span>
                        </TableHead>
                      )}

                      {hasExpandableRows && (
                        <TableHead
                          aria-colindex={headColIdx++}
                          style={
                            pinLayout.expandStartOffset !== undefined
                              ? { insetInlineStart: `${pinLayout.expandStartOffset}px` }
                              : undefined
                          }
                          className={cn(
                            "w-10 text-center text-[13px] font-medium text-nx-ink-2",
                            headDensityClass,
                            pinLayout.expandStartOffset !== undefined &&
                              "sticky z-20 border-e border-nx-line bg-nx-surface",
                          )}
                        >
                          <span className="sr-only">
                            {t("common.details", { defaultValue: "Details" })}
                          </span>
                        </TableHead>
                      )}

                      {headerGroup.headers.map((header) => {
                        const thisHeadColIdx = headColIdx++;
                        const canSort = header.column.getCanSort();
                        const isSorted =
                          sortColumn !== undefined
                            ? resolvedActiveSortColumn === header.column.id
                              ? (resolvedActiveSortDirection ?? "asc")
                              : false
                            : header.column.getIsSorted();
                        const meta = (header.column.columnDef.meta ?? {}) as {
                          columnConfig?: DataGridColumn<TItem>;
                        };
                        const colCfg = meta.columnConfig;
                        const isNumeric = Boolean(colCfg?.numeric);
                        const effectiveAlign: DataGridColumnAlign =
                          colCfg?.align ?? (isNumeric ? "end" : "start");
                        const isResizable =
                          enableColumnResizing && Boolean(colCfg) && colCfg?.resizable !== false;
                        const resizedPx = colCfg ? effectiveColumnWidths[colCfg.key] : undefined;
                        const pinEntry = colCfg ? pinLayout.columnOffsets[colCfg.key] : undefined;
                        const isConstrainedPrimaryHead =
                          isNarrowContainer &&
                          Boolean(colCfg && (colCfg.locked || colCfg.key === primaryColumnKey));
                        const effectiveHeadMinWidth =
                          colCfg?.minWidth && !resizedPx
                            ? isConstrainedPrimaryHead
                              ? Math.min(colCfg.minWidth, NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX)
                              : colCfg.minWidth
                            : undefined;

                        const ariaSortValue = canSort
                          ? isSorted === "asc"
                            ? "ascending"
                            : isSorted === "desc"
                              ? "descending"
                              : "none"
                          : undefined;
                        const toggleHandler = header.column.getToggleSortingHandler();

                        const headerStyle: React.CSSProperties = {
                          ...(resizedPx
                            ? { width: `${resizedPx}px`, minWidth: `${resizedPx}px` }
                            : colCfg?.width
                              ? { width: colCfg.width, minWidth: colCfg.width }
                              : {}),
                          ...(effectiveHeadMinWidth
                            ? { minWidth: `${effectiveHeadMinWidth}px` }
                            : {}),
                          ...(colCfg?.maxWidth ? { maxWidth: `${colCfg.maxWidth}px` } : {}),
                          ...getPinnedCellStyle(pinEntry),
                        };

                        const currentWidthValue =
                          resizedPx ??
                          (colCfg ? measuredWidths[colCfg.key] : undefined) ??
                          parseCssWidthPx(colCfg?.width) ??
                          effectiveHeadMinWidth ??
                          colCfg?.minWidth ??
                          160;
                        const minW =
                          effectiveHeadMinWidth ?? colCfg?.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH;
                        const maxW = Math.max(minW, colCfg?.maxWidth ?? DEFAULT_MAX_COLUMN_WIDTH);

                        return (
                          <TableHead
                            key={header.id}
                            ref={(el) => {
                              if (colCfg) headerCellRefs.current[colCfg.key] = el;
                            }}
                            aria-colindex={thisHeadColIdx}
                            variant={isNumeric ? "numeric" : "default"}
                            sortable={canSort}
                            sortDirection={isSorted || null}
                            aria-sort={ariaSortValue}
                            tabIndex={canSort ? 0 : undefined}
                            style={Object.keys(headerStyle).length > 0 ? headerStyle : undefined}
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
                              "relative whitespace-nowrap text-[13px] font-medium text-nx-ink-2",
                              headDensityClass,
                              resolveAlignClass(effectiveAlign),
                              canSort &&
                                "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nx-accent",
                              colCfg?.className,
                              getPinnedCellClasses(pinEntry, true),
                            )}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}

                            {isResizable && colCfg && (
                              <div
                                // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
                                role="separator"
                                aria-orientation="vertical"
                                aria-label={t("crud.table.resizeColumn", {
                                  column: colCfg.label,
                                  defaultValue: `Resize ${colCfg.label}`,
                                })}
                                aria-valuenow={currentWidthValue}
                                aria-valuemin={minW}
                                aria-valuemax={maxW}
                                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                                tabIndex={0}
                                data-testid={`resize-handle-${colCfg.key}`}
                                onClick={(e) => e.stopPropagation()}
                                onPointerDown={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  startColumnResize(
                                    colCfg,
                                    e.clientX,
                                    headerCellRefs.current[colCfg.key],
                                  );
                                }}
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  resetSingleColumnWidth(colCfg.key);
                                }}
                                onKeyDown={(e) => {
                                  const step = e.shiftKey ? 32 : 16;
                                  if (e.key === "ArrowRight") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    const delta = direction === "rtl" ? -step : step;
                                    applyColumnWidth(colCfg, currentWidthValue + delta);
                                  } else if (e.key === "ArrowLeft") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    const delta = direction === "rtl" ? step : -step;
                                    applyColumnWidth(colCfg, currentWidthValue + delta);
                                  } else if (e.key === "Home") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    applyColumnWidth(colCfg, minW);
                                  } else if (e.key === "End") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    applyColumnWidth(colCfg, maxW);
                                  }
                                }}
                                className="group/resizer absolute inset-y-1 end-0 z-10 flex w-2 cursor-col-resize touch-none select-none items-center justify-center focus-visible:bg-nx-accent-wash focus-visible:outline-none"
                              >
                                <span
                                  aria-hidden="true"
                                  className="h-4 w-0.5 rounded-full bg-transparent transition-colors duration-nx-micro group-hover/resizer:bg-nx-accent group-focus-visible/resizer:bg-nx-accent"
                                />
                              </div>
                            )}
                          </TableHead>
                        );
                      })}

                      {hasVisibleActions && (
                        <TableHead
                          aria-colindex={headColIdx++}
                          style={
                            stickyActions
                              ? { insetInlineEnd: `${pinLayout.actionsEndOffset ?? 0}px` }
                              : undefined
                          }
                          className={cn(
                            "whitespace-nowrap text-end text-[13px] font-medium text-nx-ink-2",
                            headDensityClass,
                            customActionRenderer ? "w-auto" : "w-16",
                            stickyActions &&
                              getStickyActionsClasses({
                                isHeader: true,
                                hasRightPinned: pinLayout.hasRightPinned,
                                hasHorizontalOverflow,
                              }),
                          )}
                        >
                          {t("table.actions", { defaultValue: "Actions" })}
                        </TableHead>
                      )}
                    </TableRow>
                  );
                })}
              </TableHeader>

              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, rIdx) => (
                    <TableRow
                      key={`skeleton-${rIdx}`}
                      className="relative border-b border-nx-line transition-none hover:bg-transparent"
                    >
                      {hasSelection && (
                        <TableCell className={cn("w-12 text-center", cellDensityClass)}>
                          <Skeleton className="mx-auto size-4 rounded-nx-sm" />
                        </TableCell>
                      )}
                      {hasExpandableRows && (
                        <TableCell className={cn("w-10 text-center", cellDensityClass)}>
                          <Skeleton className="mx-auto size-4 rounded-nx-sm" />
                        </TableCell>
                      )}
                      {visibleLeafColumns.map((col) => {
                        const meta = (col.columnDef.meta ?? {}) as {
                          columnConfig?: DataGridColumn<TItem>;
                        };
                        const colCfg = meta.columnConfig;
                        const pinEntry = colCfg ? pinLayout.columnOffsets[colCfg.key] : undefined;
                        return (
                          <TableCell
                            key={col.id}
                            style={{
                              ...(colCfg?.width ? { width: colCfg.width } : {}),
                              ...getPinnedCellStyle(pinEntry),
                            }}
                            className={cn(
                              cellDensityClass,
                              colCfg?.className,
                              getPinnedCellClasses(pinEntry, false),
                            )}
                          >
                            <Skeleton className="h-4 w-full max-w-[160px] rounded-nx-sm" />
                          </TableCell>
                        );
                      })}
                      {hasVisibleActions && (
                        <TableCell
                          style={
                            stickyActions
                              ? { insetInlineEnd: `${pinLayout.actionsEndOffset ?? 0}px` }
                              : undefined
                          }
                          className={cn(
                            "text-end",
                            cellDensityClass,
                            stickyActions &&
                              getStickyActionsClasses({
                                hasRightPinned: pinLayout.hasRightPinned,
                                hasHorizontalOverflow,
                              }),
                          )}
                        >
                          <Skeleton className="ms-auto h-7 w-7 rounded-nx-md" />
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={totalColSpan} className="h-32 text-center text-nx-ink-3">
                      {resolvedEmptyNode}
                    </TableCell>
                  </TableRow>
                ) : rowGroups ? (
                  rowGroups.map((group, groupIndex) => {
                    const isCollapsed = isGroupCollapsedEntry(collapsedGroups, group.key);
                    const groupCol = orderedColumns.find((c) => c.key === activeGroupBy);
                    const groupStartIndex = rowGroups
                      .slice(0, groupIndex)
                      .reduce(
                        (sum, prevGroup) =>
                          sum +
                          (isGroupCollapsedEntry(collapsedGroups, prevGroup.key)
                            ? 0
                            : prevGroup.rows.length),
                        0,
                      );
                    return (
                      <React.Fragment key={`group-${group.key}`}>
                        <TableRow
                          data-testid={`group-divider-${group.key}`}
                          className="border-b border-nx-line bg-nx-raised hover:bg-nx-raised"
                        >
                          <TableCell colSpan={totalColSpan} className="px-3 py-1.5">
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-expanded={!isCollapsed}
                                onClick={() =>
                                  setCollapsedGroups((prev) => ({
                                    ...prev,
                                    [group.key]: !isGroupCollapsedEntry(prev, group.key),
                                  }))
                                }
                                className={cn(
                                  "h-7 min-h-0 gap-1.5 px-2 text-xs font-semibold text-nx-ink",
                                  styles.touchRowTarget,
                                )}
                              >
                                {isCollapsed ? (
                                  direction === "rtl" ? (
                                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                                  )
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {groupCol && (
                                  <span className="font-normal text-nx-ink-3">
                                    {groupCol.label}:
                                  </span>
                                )}
                                <span>{group.label}</span>
                              </Button>
                              <span className="rounded-full border border-nx-line bg-nx-surface px-2 py-0.5 text-xs font-medium text-nx-ink-2 tabular-nums">
                                <bdi dir="ltr">{group.rows.length}</bdi>
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                        {!isCollapsed &&
                          group.rows.map((row, rowIdx) =>
                            renderDataRow(row, groupStartIndex + rowIdx),
                          )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <>
                    {virtualPaddingTop > 0 && (
                      <tr aria-hidden="true">
                        <td
                          colSpan={totalColSpan}
                          aria-hidden="true"
                          className="border-0 p-0"
                          style={{ height: `${virtualPaddingTop}px` }}
                        >
                          <span className="sr-only" />
                        </td>
                      </tr>
                    )}

                    {shouldVirtualize
                      ? virtualItems.map((vItem) => {
                          const row = rows[vItem.index];
                          return row ? renderDataRow(row, vItem.index) : null;
                        })
                      : rows.map((row, rowIdx) => renderDataRow(row, rowIdx))}

                    {virtualPaddingBottom > 0 && (
                      <tr aria-hidden="true">
                        <td
                          colSpan={totalColSpan}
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

        {/* Fused Bottom Footer inside `[data-scripe-grid-surface]` */}
        {rawPagination && (
          <DataGridFooter
            pagination={rawPagination}
            fallbackItemCount={filteredData.length}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
}

export const TanStackCrudTable = memo(TanStackCrudTableInner) as typeof TanStackCrudTableInner;
