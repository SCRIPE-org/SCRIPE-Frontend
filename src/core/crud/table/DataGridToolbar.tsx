"use client";

import React, { useMemo, useState } from "react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@core/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@core/ui/sheet";
import { cn } from "@core/common/utils";
import { usePermissions } from "@core/hooks/use-permission";
import { useCrudI18n } from "../hooks/useCrudI18n";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Check,
  ChevronRight,
  Columns3,
  Download,
  Filter,
  Layers,
  MoreHorizontal,
  RefreshCw,
  Rows3,
  Search,
  X,
} from "lucide-react";
import { DataGridColumnsPanel } from "./DataGridColumnsPanel";
import type { DataGridBulkAction, DataGridColumn, DataGridDensity } from "./types";

type MobileWorkbenchSheet =
  | "closed"
  | "options"
  | "sort"
  | "columns"
  | "group"
  | "density"
  | "filters";

export interface DataGridToolbarProps<TItem = Record<string, unknown>> {
  toolbarTestId?: string;
  showSearchBar: boolean;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onClearSearch?: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  searchPlaceholder: string;
  toolbarFilters?: React.ReactNode;
  toolbarActiveFilterCount?: number;
  toolbarAppliedFilters?: React.ReactNode;
  toolbarLeading?: React.ReactNode;
  toolbarTrailing?: React.ReactNode;
  orderedColumns: DataGridColumn<TItem>[];
  effectiveVisibility: Record<string, boolean>;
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
  onResetColumns: () => void;
  enableDensityToggle: boolean;
  density: DataGridDensity;
  onDensityChange: (density: DataGridDensity) => void;
  selectedIds: string[];
  bulkActions?: DataGridBulkAction[];
  onClearSelection?: () => void;
  onExport?: () => void;
  onRefresh?: () => void;
  onOpenSavedViews?: () => void;
}

/**
 * Single-row workbench control bar docked flush inside `[data-scripe-grid-surface]`.
 * Supports desktop Sort/Columns/More popovers, zero-shift in-place Bulk Action swap,
 * and mobile `< md` bottom sheets (`View options`, `Sort`, `Columns`, `Filters`, `Density`).
 */
export function DataGridToolbar<TItem>({
  toolbarTestId = "datagrid-toolbar",
  showSearchBar,
  searchTerm,
  onSearchChange,
  onClearSearch,
  searchInputRef,
  searchPlaceholder,
  toolbarFilters,
  toolbarActiveFilterCount,
  toolbarAppliedFilters,
  toolbarLeading,
  toolbarTrailing,
  orderedColumns,
  effectiveVisibility,
  sortableColumns,
  activeSortColumn,
  activeSortDirection,
  onSortSelect,
  showSortButton,
  groupableColumns,
  groupBy,
  onGroupByChange,
  showColumnToggle,
  onToggleColumnVisibility,
  onReorderColumns,
  onResetColumns,
  enableDensityToggle,
  density,
  onDensityChange,
  selectedIds,
  bulkActions,
  onClearSelection,
  onExport,
  onRefresh,
  onOpenSavedViews,
}: DataGridToolbarProps<TItem>) {
  const { t } = useCrudI18n();
  const { has } = usePermissions();

  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<MobileWorkbenchSheet>("closed");

  const selectedCount = selectedIds.length;
  const visibleBulkActions = (bulkActions ?? []).filter(
    (action) => !action.requiredPermission || has(action.requiredPermission),
  );
  const showBulkBar =
    selectedCount > 0 && (visibleBulkActions.length > 0 || Boolean(onClearSelection));

  const hiddenCount = useMemo(
    () => orderedColumns.filter((col) => effectiveVisibility[col.key] === false).length,
    [orderedColumns, effectiveVisibility],
  );

  const showGroupMenu = groupableColumns.length > 0 && Boolean(onGroupByChange);
  const showDensityOption = enableDensityToggle;
  const showMoreMenu =
    showSortButton ||
    showGroupMenu ||
    Boolean(onOpenSavedViews) ||
    showColumnToggle ||
    showDensityOption ||
    Boolean(onExport) ||
    Boolean(onRefresh);

  const hasMobileFilters = Boolean(toolbarFilters || toolbarLeading);
  const activeFilterCount = toolbarActiveFilterCount ?? 0;
  const densityDisplayLabel =
    density === "compact"
      ? t("crud.kanban.density_compact", { defaultValue: "Compact" })
      : t("crud.table.densityDefault", { defaultValue: "Default" });

  const renderSortOptionsList = (closeAfterSelect: () => void) => (
    <div className="space-y-1">
      {sortableColumns.map((col) => {
        const isColActive = Boolean(
          activeSortColumn && activeSortColumn.toLowerCase() === col.key.toLowerCase(),
        );
        const currentDir: "asc" | "desc" = isColActive ? (activeSortDirection ?? "asc") : "asc";
        const nextToggleDir: "asc" | "desc" = isColActive && currentDir === "asc" ? "desc" : "asc";

        return (
          <div
            key={col.key}
            data-active={isColActive ? "true" : undefined}
            className={cn(
              "flex items-center gap-1 rounded-nx-sm px-1.5 py-1 transition-colors duration-nx-micro",
              isColActive ? "bg-nx-accent-wash text-nx-accent" : "hover:bg-nx-hover text-nx-ink",
            )}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onSortSelect?.(col.key, nextToggleDir);
                closeAfterSelect();
              }}
              className={cn(
                "h-7 flex-1 justify-start gap-2 px-1.5 text-xs font-medium",
                isColActive
                  ? "text-nx-accent hover:bg-transparent hover:text-nx-accent"
                  : "text-nx-ink hover:bg-transparent",
              )}
            >
              <ArrowUpDown
                className={cn("size-3.5 shrink-0", isColActive && "text-nx-accent")}
                aria-hidden="true"
              />
              <span className="truncate">{col.label}</span>
              {isColActive && (
                <Check className="ms-auto size-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${col.label} (${t("crud.table.sortAsc", { defaultValue: "Ascending" })})`}
              aria-pressed={isColActive && currentDir === "asc"}
              onClick={() => {
                onSortSelect?.(col.key, "asc");
                closeAfterSelect();
              }}
              className={cn(
                "h-6 w-6 p-0",
                isColActive && currentDir === "asc"
                  ? "bg-nx-accent-fill text-nx-on-fill hover:bg-nx-accent-fill"
                  : "text-nx-ink-3 hover:text-nx-ink",
              )}
            >
              <ArrowUp className="size-3" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${col.label} (${t("crud.table.sortDesc", { defaultValue: "Descending" })})`}
              aria-pressed={isColActive && currentDir === "desc"}
              onClick={() => {
                onSortSelect?.(col.key, "desc");
                closeAfterSelect();
              }}
              className={cn(
                "h-6 w-6 p-0",
                isColActive && currentDir === "desc"
                  ? "bg-nx-accent-fill text-nx-on-fill hover:bg-nx-accent-fill"
                  : "text-nx-ink-3 hover:text-nx-ink",
              )}
            >
              <ArrowDown className="size-3" aria-hidden="true" />
            </Button>
          </div>
        );
      })}
    </div>
  );

  const renderMoreDropdown = () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("crud.table.viewOptions", { defaultValue: "View options" })}
          data-testid="datagrid-more-trigger"
          className="h-8 w-8 shrink-0 border-nx-line p-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-semibold text-nx-ink-2">
          {t("crud.table.viewOptions", { defaultValue: "View options" })}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {showSortButton && (
          <DropdownMenuItem
            onClick={() => {
              setIsSortOpen(true);
            }}
            className="text-xs"
          >
            <ArrowUpDown className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.sortBy", { defaultValue: "Sort by" })}</span>
          </DropdownMenuItem>
        )}

        {showGroupMenu && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-xs">
              <Layers className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.table.groupBy", { defaultValue: "Group by" })}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-48">
              <DropdownMenuRadioGroup
                value={groupBy ?? "__none__"}
                onValueChange={(val) => onGroupByChange?.(val === "__none__" ? null : val)}
              >
                <DropdownMenuRadioItem value="__none__" className="text-xs">
                  {t("crud.table.noGroup", { defaultValue: "None" })}
                </DropdownMenuRadioItem>
                {groupableColumns.map((col) => (
                  <DropdownMenuRadioItem key={col.key} value={col.key} className="text-xs">
                    {col.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {onOpenSavedViews && (
          <DropdownMenuItem onClick={onOpenSavedViews} className="text-xs">
            <Bookmark className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.savedViews.title", { defaultValue: "Saved views" })}</span>
          </DropdownMenuItem>
        )}

        {showColumnToggle && (
          <DropdownMenuItem
            onClick={() => {
              setIsColumnsOpen(true);
            }}
            className="text-xs"
          >
            <Columns3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.manageColumns", { defaultValue: "Manage columns" })}</span>
          </DropdownMenuItem>
        )}

        {showDensityOption && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-xs">
              <Rows3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.table.tableDensity", { defaultValue: "Table density" })}</span>
              <span className="ms-auto pe-1 text-[11px] text-nx-ink-3">{densityDisplayLabel}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-40">
              <DropdownMenuRadioGroup
                value={density}
                onValueChange={(value) => onDensityChange(value as DataGridDensity)}
              >
                <DropdownMenuRadioItem value="comfortable" className="text-xs">
                  {t("crud.kanban.density_comfortable", { defaultValue: "Comfortable" })}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="compact" className="text-xs">
                  {t("crud.kanban.density_compact", { defaultValue: "Compact" })}
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {(onExport || onRefresh) && <DropdownMenuSeparator />}

        {onExport && (
          <DropdownMenuItem onClick={onExport} className="text-xs">
            <Download className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.exportResults", { defaultValue: "Export results" })}</span>
          </DropdownMenuItem>
        )}

        {onRefresh && (
          <DropdownMenuItem onClick={onRefresh} className="text-xs">
            <RefreshCw className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("common.refresh", { defaultValue: "Refresh" })}</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div data-testid={toolbarTestId} className="border-b border-nx-line bg-nx-surface px-3 py-2">
      {showBulkBar ? (
        <div
          data-testid="datagrid-bulk-bar"
          className="flex min-h-8 flex-wrap items-center justify-between gap-2"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-nx-sm bg-nx-accent-fill text-nx-on-fill"
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-xs font-semibold text-nx-ink tabular-nums">
              {t("crud.table.selectedCount", {
                count: selectedCount,
                defaultValue: `${selectedCount} selected`,
              })}
            </span>
          </div>

          <div className="ms-auto flex flex-wrap items-center gap-1.5">
            {visibleBulkActions.map((action, idx) => {
              const meetsMin = !action.minItems || selectedCount >= action.minItems;
              const meetsMax = !action.maxItems || selectedCount <= action.maxItems;
              const isAllowed = meetsMin && meetsMax;
              return (
                <Button
                  key={idx}
                  type="button"
                  variant={action.variant ?? "outline"}
                  size="sm"
                  disabled={!isAllowed}
                  onClick={() => void action.onClick(selectedIds)}
                  className={cn("h-8 gap-1.5 px-2.5 text-xs", action.className)}
                >
                  {action.icon && <span aria-hidden="true">{action.icon}</span>}
                  <span>{action.label.replace("{count}", String(selectedCount))}</span>
                </Button>
              );
            })}

            {showMoreMenu && <div className="hidden md:block">{renderMoreDropdown()}</div>}

            {onClearSelection && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onClearSelection}
                aria-label={t("common.clearSelection", { defaultValue: "Clear Selection" })}
                className="h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
            {(showSearchBar || toolbarFilters || toolbarLeading) && (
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

                {(toolbarFilters || toolbarLeading) && (
                  <div className="hidden min-w-0 max-w-full flex-wrap items-center gap-1.5 overflow-hidden md:flex">
                    {toolbarFilters}
                    {toolbarLeading}
                  </div>
                )}
              </div>
            )}

            <div className="ms-auto flex max-w-full shrink-0 items-center gap-1.5">
              {/* Mobile (< md) compact filter + View options triggers */}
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
                  className="h-8 w-8 shrink-0 border-nx-line p-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink md:hidden"
                >
                  <MoreHorizontal className="size-4" aria-hidden="true" />
                </Button>
              )}

              {/* Desktop (>= md) workbench controls */}
              <div className="hidden max-w-full flex-wrap items-center justify-end gap-1.5 md:flex">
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
                        className="h-8 shrink-0 gap-1.5 border-nx-line text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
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
                        effectiveVisibility={effectiveVisibility}
                        onToggleColumnVisibility={onToggleColumnVisibility}
                        onReorderColumns={onReorderColumns}
                        onResetColumns={onResetColumns}
                        onClose={() => setIsColumnsOpen(false)}
                      />
                    </PopoverContent>
                  </Popover>
                )}

                {toolbarTrailing && (
                  <div className="flex min-w-0 max-w-full items-center gap-1.5">
                    {toolbarTrailing}
                  </div>
                )}

                {showMoreMenu && renderMoreDropdown()}
              </div>
            </div>
          </div>

          {toolbarAppliedFilters && (
            <div
              data-testid="datagrid-applied-filters"
              className="mt-2 flex flex-wrap items-center gap-1.5"
            >
              {toolbarAppliedFilters}
            </div>
          )}
        </>
      )}

      {/* Mobile Bottom Sheet Portal */}
      <Sheet
        open={mobileSheet !== "closed"}
        onOpenChange={(open) => {
          if (!open) setMobileSheet("closed");
        }}
      >
        <SheetContent side="bottom" className="p-4">
          {mobileSheet === "options" && (
            <>
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">
                  {t("crud.table.viewOptions", { defaultValue: "View options" })}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("crud.table.viewOptions", { defaultValue: "View options" })}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-1">
                {showSortButton && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setMobileSheet("sort")}
                    className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                  >
                    <ArrowUpDown className="size-4 text-nx-ink-3" aria-hidden="true" />
                    <span className="flex-1 text-start">
                      {t("crud.table.sortBy", { defaultValue: "Sort by" })}
                    </span>
                    <ChevronRight
                      className="size-4 text-nx-ink-3 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </Button>
                )}

                {showGroupMenu && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setMobileSheet("group")}
                    className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                  >
                    <Layers className="size-4 text-nx-ink-3" aria-hidden="true" />
                    <span className="flex-1 text-start">
                      {t("crud.table.groupBy", { defaultValue: "Group by" })}
                    </span>
                    <ChevronRight
                      className="size-4 text-nx-ink-3 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </Button>
                )}

                {onOpenSavedViews && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setMobileSheet("closed");
                      onOpenSavedViews();
                    }}
                    className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                  >
                    <Bookmark className="size-4 text-nx-ink-3" aria-hidden="true" />
                    <span className="flex-1 text-start">
                      {t("crud.savedViews.title", { defaultValue: "Saved views" })}
                    </span>
                    <ChevronRight
                      className="size-4 text-nx-ink-3 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </Button>
                )}

                {showColumnToggle && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setMobileSheet("columns")}
                    className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                  >
                    <Columns3 className="size-4 text-nx-ink-3" aria-hidden="true" />
                    <span className="flex-1 text-start">
                      {t("crud.table.manageColumns", { defaultValue: "Manage columns" })}
                    </span>
                    <ChevronRight
                      className="size-4 text-nx-ink-3 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </Button>
                )}

                {showDensityOption && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setMobileSheet("density")}
                    className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                  >
                    <Rows3 className="size-4 text-nx-ink-3" aria-hidden="true" />
                    <span className="flex-1 text-start">
                      {t("crud.table.tableDensity", { defaultValue: "Table density" })}
                    </span>
                    <span className="text-xs text-nx-ink-3">{densityDisplayLabel}</span>
                    <ChevronRight
                      className="size-4 text-nx-ink-3 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </Button>
                )}

                {(onExport || onRefresh) && (
                  <div className="my-2 border-t border-nx-line pt-2">
                    {onExport && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setMobileSheet("closed");
                          onExport();
                        }}
                        className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                      >
                        <Download className="size-4 text-nx-ink-3" aria-hidden="true" />
                        <span className="flex-1 text-start">
                          {t("crud.table.exportResults", { defaultValue: "Export results" })}
                        </span>
                        <ChevronRight
                          className="size-4 text-nx-ink-3 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </Button>
                    )}

                    {onRefresh && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setMobileSheet("closed");
                          onRefresh();
                        }}
                        className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                      >
                        <RefreshCw className="size-4 text-nx-ink-3" aria-hidden="true" />
                        <span className="flex-1 text-start">
                          {t("common.refresh", { defaultValue: "Refresh" })}
                        </span>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {mobileSheet === "sort" && (
            <>
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">
                  {t("crud.table.sortRecords", { defaultValue: "Sort records" })}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("crud.table.sortBy", { defaultValue: "Sort by" })}
                </SheetDescription>
              </SheetHeader>
              {renderSortOptionsList(() => setMobileSheet("closed"))}
            </>
          )}

          {mobileSheet === "columns" && (
            <>
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">
                  {t("crud.table.columns", { defaultValue: "Columns" })}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("crud.table.manageColumns", { defaultValue: "Manage columns" })}
                </SheetDescription>
              </SheetHeader>
              <DataGridColumnsPanel
                columns={orderedColumns}
                effectiveVisibility={effectiveVisibility}
                onToggleColumnVisibility={onToggleColumnVisibility}
                onReorderColumns={onReorderColumns}
                onResetColumns={onResetColumns}
                showHeader={false}
              />
            </>
          )}

          {mobileSheet === "group" && (
            <>
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">
                  {t("crud.table.groupBy", { defaultValue: "Group by" })}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("crud.table.groupBy", { defaultValue: "Group by" })}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    onGroupByChange?.(null);
                    setMobileSheet("closed");
                  }}
                  className={cn(
                    "h-10 w-full justify-start px-2 text-sm",
                    !groupBy && "bg-nx-accent-wash text-nx-accent",
                  )}
                >
                  <span>{t("crud.table.noGroup", { defaultValue: "None" })}</span>
                  {!groupBy && <Check className="ms-auto size-4" aria-hidden="true" />}
                </Button>
                {groupableColumns.map((col) => {
                  const isActive = groupBy === col.key;
                  return (
                    <Button
                      key={col.key}
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        onGroupByChange?.(col.key);
                        setMobileSheet("closed");
                      }}
                      className={cn(
                        "h-10 w-full justify-start px-2 text-sm",
                        isActive && "bg-nx-accent-wash text-nx-accent",
                      )}
                    >
                      <span>{col.label}</span>
                      {isActive && <Check className="ms-auto size-4" aria-hidden="true" />}
                    </Button>
                  );
                })}
              </div>
            </>
          )}

          {mobileSheet === "density" && (
            <>
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">
                  {t("crud.table.tableDensity", { defaultValue: "Table density" })}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("crud.table.tableDensity", { defaultValue: "Table density" })}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-1">
                {(["comfortable", "compact"] as const).map((option) => {
                  const isActive = density === option;
                  const label =
                    option === "compact"
                      ? t("crud.kanban.density_compact", { defaultValue: "Compact" })
                      : t("crud.kanban.density_comfortable", { defaultValue: "Comfortable" });
                  return (
                    <Button
                      key={option}
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        onDensityChange(option);
                        setMobileSheet("closed");
                      }}
                      className={cn(
                        "h-10 w-full justify-start px-2 text-sm",
                        isActive && "bg-nx-accent-wash text-nx-accent",
                      )}
                    >
                      <span>{label}</span>
                      {isActive && <Check className="ms-auto size-4" aria-hidden="true" />}
                    </Button>
                  );
                })}
              </div>
            </>
          )}

          {mobileSheet === "filters" && (
            <>
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">
                  {t("crud.table.filters", { defaultValue: "Filters" })}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("crud.table.filters", { defaultValue: "Filters" })}
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-wrap items-center gap-2">
                {toolbarFilters}
                {toolbarLeading}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
