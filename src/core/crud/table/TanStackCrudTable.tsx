/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { useState, useMemo, useCallback, memo } from "react";
import { useRouter } from "@core/routing/navigation";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
  type Row,
} from "@tanstack/react-table";
import { Table } from "@core/ui/table";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { Alert, AlertDescription } from "@core/ui/alert";
import { useDataGridRowActions } from "./DataGridRowActions";
import { useDataGridExport } from "./useDataGridExport";
import { useDataGridSelection } from "./useDataGridSelection";
import { useDataGridSorting } from "./useDataGridSorting";
import { useDataGridSearch } from "./useDataGridSearch";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { useSettings } from "@core/providers/settings-provider";
import { DataGridRow } from "./DataGridRow";
import { useDataGridGrouping } from "./useDataGridGrouping";
import { cn, getTableHoverEffectClasses } from "@core/common/utils";
import { Inbox, AlertCircle, RefreshCw } from "lucide-react";
import { buildColumnLayouts } from "./dataGridColumnLayout";
import { DataGridToolbar } from "./DataGridToolbar";
import { resolveDataGridPagination } from "./dataGridPagination";
import { DataGridFooter } from "./DataGridFooter";
import { DataGridMobileList } from "./DataGridMobileList";
import styles from "./datagrid.module.css";
import { useColumnSizing } from "./DataGridColumnResizer";
import { useDataGridPreferences } from "./useDataGridPreferences";
import { useDataGridViewActions } from "./useDataGridViewActions";
import {
  CUSTOM_ACTIONS_WIDTH_PX,
  EXPAND_COLUMN_WIDTH_PX,
  formatCellValue,
  WORKBENCH_BREAKPOINT_MEDIUM,
} from "./dataGridUtils";
import type { DataGridDensity, TanStackCrudTableProps } from "./types";
import { useDataGridAccess } from "./useDataGridAccess";
import { DataGridHeader } from "./DataGridHeader";
import { DataGridBody } from "./DataGridBody";
import { useDataGridViewport } from "./useDataGridViewport";
import { useDataGridExpansion } from "./useDataGridExpansion";
import { useDataGridColumns } from "./useDataGridColumns";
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

const EMPTY_EXCLUDED_IDS: string[] = [];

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
  const [internalFocusMode, setInternalFocusMode] = useState(false);

  const {
    isFieldRestricted,
    authorizedColumns,
    authorizedFilterFields,
    authorizedFilterChips,
    sanitizedFilterGroup,
  } = useDataGridAccess({
    resource,
    restrictedFields,
    columns,
    filterFields,
    activeFilterChips,
    filterGroup,
  });
  const defaultDensityFromSettings: DataGridDensity =
    settings.tableStyle === "compact" || settings.spacingSize === "compact"
      ? "compact"
      : "comfortable";

  const gridPreferences = useDataGridPreferences({
    tableId,
    columns: authorizedColumns,
    persistPreferences,
    defaultDensity: defaultDensityFromSettings,
    defaultViewMode,
    defaultSummaryExpanded,
  });
  const {
    preferences,
    setColumnSizing: setPersistedColumnSizing,
    setDensity: setPersistedDensity,
  } = gridPreferences;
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

  const sizing = useColumnSizing<TItem>({
    columnWidths,
    onColumnWidthsChange,
    persistedWidths: preferences.columnSizing,
    setPersistedColumnSizing,
    rtl: direction === "rtl",
    tableId,
    resource,
    enableColumnResizing,
  });
  const { effectiveColumnWidths } = sizing;

  const queryScope = JSON.stringify([gridPreferences.queryOwner, resource, tableId]);
  const { activeGroupBy, handleGroupByChange, collapsedGroups, toggleGroup } = useDataGridGrouping({
    groupBy,
    onGroupByChange,
    authorizedColumns,
    isFieldRestricted,
    queryScope,
  });

  const hasExpandableRows = Boolean(renderExpandedRow);

  const { effectiveExpandedIds, toggleExpandedRow } = useDataGridExpansion({
    queryScope,
    expandedRowIds,
    onExpandedRowIdsChange,
  });
  const tableStyle = overrideTableStyle || settings.tableStyle;
  const hasSelection =
    selectable !== undefined
      ? Boolean(selectable)
      : Boolean(onSelectItem || onSelectAll || onSelectionChange);

  const {
    rootContainerRef,
    effectiveSearchInputRef,
    showSearchBar,
    searchTerm,
    filteredData,
    handleSearchInputChange,
    handleClearSearch,
    applySearch,
    appliedSearch,
  } = useDataGridSearch({
    data,
    searchValue,
    onSearch,
    searchInputRef,
    embedded,
    queryScope,
    searchDebounceMs,
    authorizedColumns,
    isFieldRestricted,
  });

  const { authorizedRowActions, customActionRenderer, hasVisibleActions, renderRowActionControl } =
    useDataGridRowActions({
      actions,
      renderActions,
      renderRowActionButtons,
      loading,
      filteredData,
      label: t("table.actions", { defaultValue: "Actions" }),
    });
  const reservedResponsiveWidthPx =
    (hasSelection ? 44 : 0) +
    (hasExpandableRows ? EXPAND_COLUMN_WIDTH_PX : 0) +
    (hasVisibleActions ? (customActionRenderer ? CUSTOM_ACTIONS_WIDTH_PX : 72) : 0);

  const {
    orderedColumns,
    mobileColumns,
    effectiveVisibility,
    visibleDataColumns,
    sortableColumns,
    groupableColumns,
    containerWidth,
    setContainerWidth,
    setManualResponsiveShow,
    handleToggleColumnVisibility,
    handleReorderColumns,
    handleToggleColumnPin,
    handleResetColumns,
    handleApplyColumnDraft,
  } = useDataGridColumns({
    queryScope,
    authorizedColumns,
    gridPreferences,
    enableResponsiveColumns,
    reservedResponsiveWidthPx,
    onColumnWidthsChange,
  });
  const {
    tableContainerRef,
    headerCellRefs,
    showStartShadow,
    showEndShadow,
    hasHorizontalOverflow,
    measuredWidths,
    pinLayout,
  } = useDataGridViewport({
    direction,
    enableResponsiveColumns,
    setContainerWidth,
    visibleDataColumns,
    hasSelection,
    hasExpandableRows,
    hasVisibleActions,
    stickyActions,
    hasCustomActionRenderer: Boolean(customActionRenderer),
    effectiveColumnWidths,
    filteredData,
  });
  const tableColumns = useMemo<ColumnDef<TItem>[]>(() => {
    return orderedColumns.map((col) => ({
      id: col.key,
      accessorKey: col.key,
      header: () => col.label,
      enableSorting: Boolean(col.sortable),
      sortDescFirst: false,
      cell: ({ row }) => {
        const item = row.original;
        return col.render
          ? col.render(item[col.key], item, row.index)
          : formatCellValue(item[col.key]);
      },
    }));
  }, [orderedColumns]);

  const {
    sorting,
    setSorting,
    isServerSort,
    resolvedActiveSortColumn,
    resolvedActiveSortDirection,
    handleSortSelect,
    triggerColumnSort,
    clearSort,
  } = useDataGridSorting({
    orderedColumns,
    sortColumn,
    sortDirection,
    onSort,
    onSortChange,
    isFieldRestricted,
  });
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
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: isServerSort ? undefined : getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const visibleLeafColumns = table.getVisibleLeafColumns();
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
  const {
    allSelected,
    someSelected,
    effectiveSelectAllMatching,
    effectiveSelectedIds,
    handleSelectAllMatchingChange,
    handleToggleAll,
    handleToggleOne,
    resolvedClearSelection,
    derivedSelectionScopeSignature,
    isRowChecked,
  } = useDataGridSelection({
    rowIdsInOrder,
    selectedIds,
    selectedItems,
    excludedIds,
    selectAllMatching,
    onSelectAllMatchingChange,
    onSelectItem,
    onSelectAll,
    onSelectionChange,
    onClearSelection,
    selectionScopeKey,
    invalidateSelectionOnQueryChange,
    resource,
    sanitizedFilterGroup,
    authorizedFilterChips,
    appliedSearch,
    queryScope,
  });
  const { resolvedExportHandler, resolvedClipboardHandler } = useDataGridExport({
    rows,
    rowIdsInOrder,
    orderedColumns,
    isFieldRestricted,
    effectiveVisibility,
    effectiveSelectedIds,
    effectiveSelectAllMatching,
    excludedIds,
    exportFilename,
    tableId,
    resource,
    onExport,
    enableCsvExport,
    enableClipboardCopy,
  });

  const { rawPagination, resolvedTotalMatchingCount, pageRowOffset } = resolveDataGridPagination(
    {
      hidePagination,
      pagination,
      currentPage,
      page,
      pageSize,
      totalCount,
      onPageChange,
      onPageSizeChange,
      pageSizeOptions,
    },
    filteredData.length,
  );
  const {
    effectiveSavedViews,
    effectiveActiveSavedViewId,
    handleSaveNewView,
    handleApplySavedView,
    handleDeleteSavedView,
  } = useDataGridViewActions({
    tableId,
    enableSavedViews,
    savedViews: savedViewsProp,
    activeSavedViewId: activeSavedViewIdProp,
    onApplySavedView,
    onSaveCurrentView,
    onDeleteSavedView,
    onColumnWidthsChange,
    onApplyFilterGroup,
    onPageSizeChange,
    onViewModeChange,
    viewMode,
    authorizedColumns,
    authorizedFilterFields,
    isFieldRestricted,
    gridPreferences,
    rawPagination,
    effectiveColumnWidths,
    effectiveDensity,
    activeGroupBy,
    resolvedActiveSortColumn,
    resolvedActiveSortDirection,
    sanitizedFilterGroup,
    searchTerm,
    setManualResponsiveShow,
    handleDensityChange,
    handleGroupByChange,
    handleSortSelect,
    clearSort,
    applySearch,
  });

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

  const isNarrowContainer =
    enableResponsiveColumns && containerWidth > 0 && containerWidth < WORKBENCH_BREAKPOINT_MEDIUM;
  const { columnOffsets } = pinLayout;
  const layoutFor = useMemo(
    () =>
      buildColumnLayouts(orderedColumns, {
        columnWidths: effectiveColumnWidths,
        columnOffsets,
        isNarrowContainer,
      }),
    [orderedColumns, effectiveColumnWidths, columnOffsets, isNarrowContainer],
  );

  const totalColSpan =
    visibleLeafColumns.length +
    (hasSelection ? 1 : 0) +
    (hasExpandableRows ? 1 : 0) +
    (hasVisibleActions ? 1 : 0);

  const cellDensityClass =
    effectiveDensity === "compact"
      ? "py-2 px-2.5"
      : effectiveDensity === "default"
        ? "py-3 px-2.5"
        : "py-4 px-4";
  const cellCheckDensityClass =
    effectiveDensity === "compact" ? "py-2" : effectiveDensity === "default" ? "py-2.5" : "py-3";

  const selection = { hasSelection, isRowChecked, handleToggleOne };
  const expansion = { hasExpandableRows, effectiveExpandedIds, toggleExpandedRow };
  const rowLayout = {
    layoutFor,
    pinLayout,
    cellDensityClass,
    cellCheckDensityClass,
    totalColSpan,
    getRowClasses,
    stickyClasses: getStickyActionsClasses({
      hasRightPinned: pinLayout.hasRightPinned,
      hasHorizontalOverflow,
    }),
  };
  const renderDataRow = (
    row: Row<TItem>,
    displayIndex: number,
    measureRow?: React.RefCallback<HTMLTableRowElement>,
  ) => (
    <DataGridRow
      key={row.id}
      row={row}
      rowIndex={pageRowOffset + displayIndex + 2}
      virtualIndex={measureRow ? displayIndex : undefined}
      measureRow={measureRow}
      t={t}
      direction={direction}
      layout={rowLayout}
      selection={selection}
      expansion={expansion}
      selectedRowId={selectedRowId}
      getItemDisplayName={getItemDisplayName}
      stickyActions={stickyActions}
      renderExpandedRow={renderExpandedRow}
      isRowExpandable={isRowExpandable}
      getRowHref={getRowHref}
      onRowClick={onRowClick}
      navigateRowHref={navigateRowHref}
      actions={hasVisibleActions ? renderRowActionControl : undefined}
    />
  );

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
        className="min-w-0 overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface [border-color:color-mix(in_srgb,var(--nx-line)_68%,transparent)] [border-radius:1rem] shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
      >
        {shouldRenderToolbar && (
          <DataGridToolbar
            key={queryScope}
            toolbarTestId={toolbarTestId}
            showSearchBar={showSearchBar}
            searchTerm={searchTerm}
            appliedSearchTerm={appliedSearch}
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
            effectiveSelectAllMatching ? rowIdsInOrder.filter(isRowChecked) : effectiveSelectedIds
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
        <div ref={tableContainerRef} className="relative isolate hidden min-w-0 md:block">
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
              dir={direction}
              aria-colcount={totalColSpan}
              aria-rowcount={resolvedTotalMatchingCount + 1}
              className="relative"
            >
              <DataGridHeader
                headerGroups={table.getHeaderGroups()}
                layout={rowLayout}
                hasCustomActions={Boolean(customActionRenderer)}
                stickyHeaderClasses={getStickyActionsClasses({
                  isHeader: true,
                  hasRightPinned: pinLayout.hasRightPinned,
                  hasHorizontalOverflow,
                })}
                checked={
                  (effectiveSelectAllMatching && excludedIds.length === 0) || allSelected
                    ? true
                    : someSelected || effectiveSelectAllMatching
                      ? "indeterminate"
                      : false
                }
                hasSelection={hasSelection}
                hasExpandableRows={hasExpandableRows}
                hasVisibleActions={hasVisibleActions}
                stickyActions={stickyActions}
                handleToggleAll={handleToggleAll}
                sortColumn={sortColumn}
                resolvedActiveSortColumn={resolvedActiveSortColumn}
                resolvedActiveSortDirection={resolvedActiveSortDirection}
                triggerColumnSort={triggerColumnSort}
                enableColumnResizing={enableColumnResizing}
                headerCellRefs={headerCellRefs}
                sizing={sizing}
                measuredWidths={measuredWidths}
                effectiveDensity={effectiveDensity}
              />
              <DataGridBody
                layout={rowLayout}
                groupLabel={
                  activeGroupBy
                    ? orderedColumns.find((col) => col.key === activeGroupBy)?.label
                    : undefined
                }
                rows={rows}
                visibleLeafColumns={visibleLeafColumns}
                loading={loading}
                hasSelection={hasSelection}
                hasExpandableRows={hasExpandableRows}
                hasVisibleActions={hasVisibleActions}
                stickyActions={stickyActions}
                resolvedEmptyNode={resolvedEmptyNode}
                activeGroupBy={activeGroupBy}
                collapsedGroups={collapsedGroups}
                toggleGroup={toggleGroup}
                renderDataRow={renderDataRow}
                enableVirtualization={enableVirtualization}
                hasExpandedDetails={hasExpandableRows && effectiveExpandedIds.length > 0}
                virtualizationThreshold={virtualizationThreshold}
                effectiveDensity={effectiveDensity}
              />
            </Table>
          </div>
        </div>

        {/* Fused Bottom Footer inside `[data-scripe-grid-surface]` */}
        {rawPagination && (
          <DataGridFooter
            pagination={rawPagination}
            fallbackItemCount={resolvedTotalMatchingCount}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
}

export const TanStackCrudTable = memo(TanStackCrudTableInner) as typeof TanStackCrudTableInner;
