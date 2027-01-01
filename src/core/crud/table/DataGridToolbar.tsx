"use client";
import React, { useMemo, useState } from "react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { Input } from "@core/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import {
  ArrowUpDown,
  Bookmark,
  Columns3,
  Filter,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Search,
  X,
} from "lucide-react";
import { DataGridActiveFilterChips } from "./DataGridActiveFilterChips";
import { DataGridColumnsPanel } from "./DataGridColumnsPanel";
import { DataGridFilterBuilder } from "./DataGridFilterBuilder";
import styles from "./datagrid.module.css";
import type {
  DataGridBulkAction,
  DataGridBulkSelectionTarget,
  DataGridColumn,
  DataGridColumnPin,
  DataGridDensity,
  DataGridFilterChip,
  DataGridFilterField,
  DataGridFilterGroup,
  DataGridSavedViewSnapshot,
} from "./types";
import { SavedViewsPanel } from "./toolbar/SavedViewsPanel";
import { SortOptionsList } from "./toolbar/SortOptionsList";
import { ToolbarMoreMenu } from "./toolbar/ToolbarMoreMenu";
import { MobileToolbarSheet } from "./toolbar/MobileToolbarSheet";
import { useToolbarFilters } from "./toolbar/useToolbarFilters";
import { useToolbarBulkActions } from "./toolbar/useToolbarBulkActions";
import { ToolbarBulkBar } from "./toolbar/ToolbarBulkBar";
import type { MobileWorkbenchSheet } from "./toolbar/MobileToolbarSheet";
export interface DataGridToolbarProps<TItem = Record<string, unknown>> {
  toolbarTestId?: string;
  showSearchBar: boolean;
  searchTerm: string;
  /** Applied query string matching the currently displayed rows (used for bulk targets). */
  appliedSearchTerm?: string;
  onSearchChange: (value: string) => void;
  onClearSearch?: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  searchPlaceholder: string;
  toolbarFilters?: React.ReactNode;
  toolbarActiveFilterCount?: number;
  toolbarAppliedFilters?: React.ReactNode;
  activeFilterChips?: DataGridFilterChip[];
  onRemoveFilterChip?: (chipId: string) => void;
  onClearAllFilters?: () => void;
  filterFields?: DataGridFilterField[];
  filterGroup?: DataGridFilterGroup;
  onApplyFilterGroup?: (group: DataGridFilterGroup) => void;
  toolbarLeading?: React.ReactNode;
  toolbarTrailing?: React.ReactNode;
  orderedColumns: DataGridColumn<TItem>[];
  /** Unordered configured authorized columns used for draft-mode Reset defaults. */
  defaultColumns?: DataGridColumn<TItem>[];
  effectiveVisibility: Record<string, boolean>;
  /** Persisted user/configured column visibility excluding responsive auto-hiding (seeds draftMode). */
  persistedVisibility?: Record<string, boolean>;
  effectivePinning?: Record<string, DataGridColumnPin>;
  columnsPanelDraftMode?: boolean;
  onApplyColumnDraft?: (draft: {
    columnVisibility: Record<string, boolean>;
    columnOrder: string[];
    columnPinning: Record<string, DataGridColumnPin>;
    resetSizing?: boolean;
  }) => void;
  sortableColumns: DataGridColumn<TItem>[];
  activeSortColumn?: string;
  activeSortDirection?: "asc" | "desc";
  onSortSelect?: (columnKey: string, direction: "asc" | "desc") => void;
  showSortButton: boolean;
  groupableColumns: DataGridColumn<TItem>[];
  groupBy: string | null;
  onGroupByChange?: (columnKey: string | null) => void;
  showColumnToggle: boolean;
  onToggleColumnVisibility: (columnId: string, visible: boolean) => void;
  onReorderColumns: (nextOrder: string[]) => void;
  onToggleColumnPin?: (columnId: string, nextPin: DataGridColumnPin) => void;
  onResetColumns: () => void;
  enableDensityToggle: boolean;
  density: DataGridDensity;
  onDensityChange: (density: DataGridDensity) => void;
  selectedIds: string[];
  currentPageRowIds?: string[];
  currentPageRowCount?: number;
  allPageSelected?: boolean;
  totalMatchingCount?: number;
  enableSelectAllMatching?: boolean;
  selectAllMatching?: boolean;
  excludedIds?: string[];
  selectionScopeKey?: string;
  onSelectAllMatchingChange?: (allMatching: boolean) => void;
  bulkActions?: DataGridBulkAction[];
  onBulkActionExecute?: (
    action: DataGridBulkAction,
    target: DataGridBulkSelectionTarget,
  ) => void | Promise<void>;
  onClearSelection?: () => void;
  enableSavedViews?: boolean;
  savedViews?: DataGridSavedViewSnapshot[];
  activeSavedViewId?: string | null;
  onApplySavedView?: (view: DataGridSavedViewSnapshot) => void;
  onSaveNewView?: (name: string) => void;
  onDeleteSavedView?: (viewId: string) => void;
  enableFocusMode?: boolean;
  focusMode?: boolean;
  onFocusModeChange?: (focused: boolean) => void;
  onExport?: () => void;
  onCopyToClipboard?: () => void;
  onRefresh?: () => void;
  onOpenSavedViews?: () => void;
}

/**
 * Single-row adaptive workbench control bar docked flush inside `[data-scripe-grid-surface]`.
 * Supports desktop Sort/Columns/Filters/SavedViews/More popovers, 3-step density, Focus Table mode,
 * zero-shift Bulk Action bar with explicit `"Select all matching (N)"` scope clarity & confirmation
 * routing, and `< md` bottom sheets keeping Row 1 visible above the fold.
 */
export function DataGridToolbar<TItem>(props: DataGridToolbarProps<TItem>) {
  const {
    toolbarTestId = "datagrid-toolbar",
    showSearchBar,
    searchTerm,
    onSearchChange,
    onClearSearch,
    searchInputRef,
    searchPlaceholder,
    toolbarFilters,
    toolbarAppliedFilters,
    onRemoveFilterChip,
    filterFields,
    filterGroup,
    onApplyFilterGroup,
    toolbarLeading,
    toolbarTrailing,
    orderedColumns,
    defaultColumns,
    effectiveVisibility,
    persistedVisibility,
    effectivePinning,
    columnsPanelDraftMode = false,
    onApplyColumnDraft,
    activeSortColumn,
    showSortButton,
    groupableColumns,
    onGroupByChange,
    showColumnToggle,
    onToggleColumnVisibility,
    onReorderColumns,
    onToggleColumnPin,
    onResetColumns,
    enableDensityToggle,
    density,
    enableSavedViews = false,
    savedViews = [],
    activeSavedViewId = null,
    onApplySavedView,
    onSaveNewView,
    enableFocusMode = false,
    focusMode = false,
    onFocusModeChange,
    onExport,
    onCopyToClipboard,
    onRefresh,
    onOpenSavedViews,
  } = props;
  const { t } = useCrudI18n();
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [isFilterBuilderOpen, setIsFilterBuilderOpen] = useState(false);
  const [isSavedViewsOpen, setIsSavedViewsOpen] = useState(false);
  const [newSavedViewName, setNewSavedViewName] = useState("");
  const [mobileSheet, setMobileSheet] = useState<MobileWorkbenchSheet>("closed");
  const bulk = useToolbarBulkActions(props);
  const { activePendingBulkConfirm, isBulkConfirmBusy } = bulk;
  const {
    combinedChips,
    hasFilterBuilder,
    handleClearAllCombinedFilters,
    hasMobileFilters,
    activeFilterCount,
  } = useToolbarFilters(props);
  const hiddenCount = useMemo(
    () => orderedColumns.filter((col) => effectiveVisibility[col.key] === false).length,
    [orderedColumns, effectiveVisibility],
  );

  const hasInlineSavedViewsManager = Boolean(
    enableSavedViews && (onSaveNewView || onApplySavedView || savedViews.length > 0),
  );
  const showGroupMenu = groupableColumns.length > 0 && Boolean(onGroupByChange);
  const showDensityOption = enableDensityToggle;
  const showMoreMenu =
    showSortButton ||
    showGroupMenu ||
    Boolean(onOpenSavedViews) ||
    hasInlineSavedViewsManager ||
    showColumnToggle ||
    showDensityOption ||
    enableFocusMode ||
    Boolean(onExport) ||
    Boolean(onCopyToClipboard) ||
    Boolean(onRefresh);

  const densityDisplayLabel =
    density === "compact"
      ? t("crud.table.densityCompact", { defaultValue: "Compact" })
      : density === "default"
        ? t("crud.table.densityDefault", { defaultValue: "Default" })
        : t("crud.table.densityComfortable", { defaultValue: "Comfortable" });

  const renderSavedViewsPanel = (closeOnSelect: () => void) => (
    <SavedViewsPanel
      {...props}
      closeOnSelect={closeOnSelect}
      newSavedViewName={newSavedViewName}
      setNewSavedViewName={setNewSavedViewName}
    />
  );
  const renderSortOptionsList = (closeAfterSelect: () => void) => (
    <SortOptionsList {...props} closeAfterSelect={closeAfterSelect} />
  );
  const moreMenu = showMoreMenu ? (
    <ToolbarMoreMenu
      {...props}
      setIsSortOpen={setIsSortOpen}
      setIsColumnsOpen={setIsColumnsOpen}
      setIsSavedViewsOpen={setIsSavedViewsOpen}
      hasInlineSavedViewsManager={hasInlineSavedViewsManager}
      showGroupMenu={showGroupMenu}
      showDensityOption={showDensityOption}
      densityDisplayLabel={densityDisplayLabel}
    />
  ) : null;
  return (
    <div data-testid={toolbarTestId} className="border-b border-nx-line bg-nx-surface px-3 py-2">
      {bulk.showBulkBar ? (
        <ToolbarBulkBar {...props} bulk={bulk} moreMenu={moreMenu} />
      ) : (
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
          {(showSearchBar || toolbarFilters || toolbarLeading || hasFilterBuilder) && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 overflow-hidden">
              {showSearchBar && (
                <div className="relative min-w-[140px] flex-1 max-w-sm">
                  <Search
                    className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nx-ink-3"
                    aria-hidden="true"
                  />
                  <Input
                    ref={searchInputRef}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="h-8 ps-9 pe-8 text-sm md:text-xs"
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                  />
                  {searchTerm && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      data-testid="datagrid-search-clear"
                      onClick={() => (onClearSearch ? onClearSearch() : onSearchChange(""))}
                      aria-label={t("common.clear", { defaultValue: "Clear" })}
                      className="absolute end-1 top-1/2 h-6 w-6 -translate-y-1/2 p-0 text-nx-ink-3 hover:text-nx-ink"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              )}

              {(hasFilterBuilder || toolbarFilters || toolbarLeading) && (
                <div className="hidden min-w-0 max-w-full flex-wrap items-center gap-1.5 overflow-hidden md:flex">
                  {hasFilterBuilder && (
                    <Popover open={isFilterBuilderOpen} onOpenChange={setIsFilterBuilderOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          data-testid="datagrid-filter-builder-trigger"
                          className={cn(
                            "h-8 shrink-0 gap-1.5 border-nx-line text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
                            styles.touchRowTarget,
                            (filterGroup?.rules.length ?? 0) > 0 && "border-nx-accent text-nx-ink",
                          )}
                        >
                          <Filter
                            className={cn(
                              "size-3.5",
                              (filterGroup?.rules.length ?? 0) > 0
                                ? "text-nx-accent"
                                : "text-nx-ink-3",
                            )}
                            aria-hidden="true"
                          />
                          <span>{t("crud.table.filters", { defaultValue: "Filters" })}</span>
                          {(filterGroup?.rules.length ?? 0) > 0 && (
                            <Badge
                              variant="secondary"
                              className="h-4 min-w-4 rounded-full px-1 text-[10px] font-semibold tabular-nums"
                            >
                              {filterGroup!.rules.length}
                            </Badge>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-[460px] max-w-[92vw] p-3">
                        <DataGridFilterBuilder
                          fields={filterFields!}
                          value={filterGroup}
                          onApply={(next) => onApplyFilterGroup?.(next)}
                          onClose={() => setIsFilterBuilderOpen(false)}
                        />
                      </PopoverContent>
                    </Popover>
                  )}
                  {toolbarFilters}
                  {toolbarLeading}
                </div>
              )}
            </div>
          )}

          <div className="ms-auto flex max-w-full shrink-0 items-center gap-1.5">
            {/* Persistent Exit Focus button (visible across all viewports when Focus Table is active) */}
            {enableFocusMode && focusMode && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-pressed={true}
                data-testid="datagrid-exit-focus"
                onClick={() => onFocusModeChange?.(false)}
                className={cn(
                  "h-8 shrink-0 gap-1.5 px-2.5 text-xs font-semibold",
                  styles.touchRowTarget,
                )}
              >
                <Minimize2 className="size-3.5" aria-hidden="true" />
                <span>{t("crud.table.exitFocusMode", { defaultValue: "Exit focus" })}</span>
              </Button>
            )}

            {/* Mobile (< md) compact filter + View options triggers (keeps Row 1 above the fold) */}
            {hasMobileFilters && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                data-testid="datagrid-mobile-filter-trigger"
                aria-label={t("crud.table.filters", { defaultValue: "Filters" })}
                onClick={() => setMobileSheet("filters")}
                className={cn(
                  "relative h-8 w-8 shrink-0 border-nx-line p-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink md:hidden",
                  styles.touchTarget,
                  activeFilterCount > 0 && "border-nx-accent text-nx-ink",
                )}
              >
                <Filter className="size-3.5" aria-hidden="true" />
                {activeFilterCount > 0 && (
                  <span
                    data-testid="datagrid-mobile-filter-badge"
                    className="absolute -end-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-nx-accent-fill px-1 text-[10px] font-bold text-nx-on-fill tabular-nums"
                  >
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            )}

            {showMoreMenu && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                data-testid="datagrid-mobile-more-trigger"
                aria-label={t("crud.table.viewOptions", { defaultValue: "View options" })}
                onClick={() => setMobileSheet("options")}
                className={cn(
                  "h-8 w-8 shrink-0 border-nx-line p-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink md:hidden",
                  styles.touchTarget,
                )}
              >
                <MoreHorizontal className="size-4" aria-hidden="true" />
              </Button>
            )}

            {/* Desktop (>= md) workbench controls */}
            <div className="hidden max-w-full flex-wrap items-center justify-end gap-1.5 md:flex">
              {hasInlineSavedViewsManager && (
                <Popover open={isSavedViewsOpen} onOpenChange={setIsSavedViewsOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid="datagrid-saved-views-trigger"
                      className={cn(
                        "h-8 shrink-0 gap-1.5 border-nx-line text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
                        styles.touchRowTarget,
                        activeSavedViewId && "border-nx-accent text-nx-ink",
                      )}
                    >
                      <Bookmark
                        className={cn(
                          "size-3.5",
                          activeSavedViewId ? "text-nx-accent" : "text-nx-ink-3",
                        )}
                        aria-hidden="true"
                      />
                      <span>{t("crud.savedViews.title", { defaultValue: "Saved views" })}</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2 border-b border-nx-line pb-2">
                      <span className="text-xs font-semibold text-nx-ink">
                        {t("crud.savedViews.title", { defaultValue: "Saved views" })}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsSavedViewsOpen(false)}
                        aria-label={t("common.close", { defaultValue: "Close" })}
                        className="h-6 w-6 p-0 text-nx-ink-3 hover:text-nx-ink"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                    {renderSavedViewsPanel(() => setIsSavedViewsOpen(false))}
                  </PopoverContent>
                </Popover>
              )}

              {showSortButton && (
                <Popover open={isSortOpen} onOpenChange={setIsSortOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid="datagrid-sort-trigger"
                      className={cn(
                        "h-8 shrink-0 gap-1.5 border-nx-line text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
                        styles.touchRowTarget,
                        activeSortColumn && "border-nx-accent text-nx-ink",
                      )}
                    >
                      <ArrowUpDown
                        className={cn(
                          "size-3.5",
                          activeSortColumn ? "text-nx-accent" : "text-nx-ink-3",
                        )}
                        aria-hidden="true"
                      />
                      <span>{t("crud.table.sort", { defaultValue: "Sort" })}</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-64 p-2.5">
                    <div className="mb-2 flex items-center justify-between gap-2 border-b border-nx-line pb-2">
                      <span className="text-xs font-semibold text-nx-ink">
                        {t("crud.table.sortRecords", { defaultValue: "Sort records" })}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsSortOpen(false)}
                        aria-label={t("common.close", { defaultValue: "Close" })}
                        className="h-6 w-6 p-0 text-nx-ink-3 hover:text-nx-ink"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                    {renderSortOptionsList(() => setIsSortOpen(false))}
                  </PopoverContent>
                </Popover>
              )}

              {showColumnToggle && (
                <Popover open={isColumnsOpen} onOpenChange={setIsColumnsOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid="datagrid-columns-trigger"
                      className={cn(
                        "h-8 shrink-0 gap-1.5 border-nx-line text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
                        styles.touchRowTarget,
                      )}
                    >
                      <Columns3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                      <span>{t("crud.table.columns", { defaultValue: "Columns" })}</span>
                      {hiddenCount > 0 && (
                        <Badge
                          variant="secondary"
                          data-testid="datagrid-columns-badge"
                          className="h-4 min-w-4 rounded-full px-1 text-[10px] font-semibold tabular-nums"
                        >
                          {hiddenCount}
                        </Badge>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 p-3">
                    <DataGridColumnsPanel
                      columns={orderedColumns}
                      defaultColumns={defaultColumns}
                      effectiveVisibility={effectiveVisibility}
                      persistedVisibility={persistedVisibility}
                      effectivePinning={effectivePinning}
                      onToggleColumnVisibility={onToggleColumnVisibility}
                      onReorderColumns={onReorderColumns}
                      onToggleColumnPin={onToggleColumnPin}
                      onResetColumns={onResetColumns}
                      draftMode={columnsPanelDraftMode}
                      onApplyDraft={onApplyColumnDraft}
                      onClose={() => setIsColumnsOpen(false)}
                    />
                  </PopoverContent>
                </Popover>
              )}

              {enableFocusMode && !focusMode && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={false}
                  data-testid="datagrid-focus-trigger"
                  onClick={() => onFocusModeChange?.(true)}
                  className={cn(
                    "h-8 shrink-0 gap-1.5 border-nx-line text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
                    styles.touchRowTarget,
                  )}
                >
                  <Maximize2 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                  <span>{t("crud.table.focusTable", { defaultValue: "Focus table" })}</span>
                </Button>
              )}

              {toolbarTrailing && (
                <div className="flex min-w-0 max-w-full items-center gap-1.5">
                  {toolbarTrailing}
                </div>
              )}

              {moreMenu}
            </div>
          </div>
        </div>
      )}
      {/* Active filter chips stay visible ALWAYS — including in Focus Table mode & Bulk Selection mode (`DG-UX-08`) */}
      {(combinedChips.length > 0 || Boolean(toolbarAppliedFilters)) && (
        <DataGridActiveFilterChips
          chips={combinedChips}
          onRemoveChip={onRemoveFilterChip}
          onClearAll={handleClearAllCombinedFilters}
          extraContent={toolbarAppliedFilters}
        />
      )}
      {/* Standalone Bulk Action Confirmation Dialog (`D6-04` fix) */}
      <ConfirmationDialog
        open={activePendingBulkConfirm !== null}
        onOpenChange={(open) => {
          if (!open) bulk.dismiss();
        }}
        title={
          activePendingBulkConfirm?.action.confirmTitle ||
          activePendingBulkConfirm?.action.label.replace(
            "{count}",
            String(activePendingBulkConfirm?.target.totalMatchingCount ?? 0),
          ) ||
          ""
        }
        description={
          activePendingBulkConfirm?.action.confirmDescription?.replace(
            /\{\{?count\}?\}/g,
            String(activePendingBulkConfirm?.target.totalMatchingCount ?? 0),
          ) ||
          t("crud.confirm.bulkAction", {
            action: (activePendingBulkConfirm?.action.label ?? "").toLowerCase(),
            count: activePendingBulkConfirm?.target.totalMatchingCount ?? 0,
            defaultValue: `Are you sure you want to apply this action to ${activePendingBulkConfirm?.target.totalMatchingCount ?? 0} records?`,
          })
        }
        variant={
          activePendingBulkConfirm?.action.variant === "destructive" ? "destructive" : "default"
        }
        isLoading={isBulkConfirmBusy}
        preventAutoClose
        onConfirm={bulk.confirm}
      />
      <MobileToolbarSheet
        {...props}
        mobileSheet={mobileSheet}
        setMobileSheet={setMobileSheet}
        hasInlineSavedViewsManager={hasInlineSavedViewsManager}
        showGroupMenu={showGroupMenu}
        showDensityOption={showDensityOption}
        densityDisplayLabel={densityDisplayLabel}
        hasFilterBuilder={hasFilterBuilder}
        renderSavedViewsPanel={renderSavedViewsPanel}
        renderSortOptionsList={renderSortOptionsList}
      />{" "}
    </div>
  );
}
