"use client";

import React, { useMemo, useState } from "react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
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
import { cn, resolveIntlLocale } from "@core/common/utils";
import { usePermissions } from "@core/hooks/use-permission";
import { useCrudI18n } from "../hooks/useCrudI18n";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Check,
  ChevronRight,
  ClipboardCopy,
  Columns3,
  Download,
  Filter,
  Layers,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Rows3,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { DataGridActiveFilterChips } from "./DataGridActiveFilterChips";
import { DataGridColumnsPanel } from "./DataGridColumnsPanel";
import { DataGridFilterBuilder } from "./DataGridFilterBuilder";
import { isPresentationModeMenuAction, isValuelessFilterOperator } from "./dataGridFlsAndExport";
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

type MobileWorkbenchSheet =
  | "closed"
  | "options"
  | "sort"
  | "columns"
  | "group"
  | "density"
  | "filters"
  | "savedViews";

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
export function DataGridToolbar<TItem>({
  toolbarTestId = "datagrid-toolbar",
  showSearchBar,
  searchTerm,
  appliedSearchTerm,
  onSearchChange,
  onClearSearch,
  searchInputRef,
  searchPlaceholder,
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
  orderedColumns,
  defaultColumns,
  effectiveVisibility,
  persistedVisibility,
  effectivePinning,
  columnsPanelDraftMode = false,
  onApplyColumnDraft,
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
  onToggleColumnPin,
  onResetColumns,
  enableDensityToggle,
  density,
  onDensityChange,
  selectedIds,
  currentPageRowIds,
  currentPageRowCount = 0,
  allPageSelected = false,
  totalMatchingCount = 0,
  enableSelectAllMatching = false,
  selectAllMatching = false,
  excludedIds = [],
  selectionScopeKey,
  onSelectAllMatchingChange,
  bulkActions,
  onBulkActionExecute,
  onClearSelection,
  enableSavedViews = false,
  savedViews = [],
  activeSavedViewId = null,
  onApplySavedView,
  onSaveNewView,
  onDeleteSavedView,
  enableFocusMode = false,
  focusMode = false,
  onFocusModeChange,
  onExport,
  onCopyToClipboard,
  onRefresh,
  onOpenSavedViews,
}: DataGridToolbarProps<TItem>) {
  const { t, language } = useCrudI18n();
  const intlLocale = resolveIntlLocale(language);
  const { has } = usePermissions();

  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [isFilterBuilderOpen, setIsFilterBuilderOpen] = useState(false);
  const [isSavedViewsOpen, setIsSavedViewsOpen] = useState(false);
  const [newSavedViewName, setNewSavedViewName] = useState("");
  const [mobileSheet, setMobileSheet] = useState<MobileWorkbenchSheet>("closed");
  const [pendingBulkConfirm, setPendingBulkConfirm] = useState<{
    action: DataGridBulkAction;
    target: DataGridBulkSelectionTarget;
    scopeKey: string;
  } | null>(null);
  const [isBulkConfirmBusy, setIsBulkConfirmBusy] = useState(false);

  const effectiveAppliedSearch = appliedSearchTerm ?? searchTerm;
  const currentBulkConfirmScopeKey = useMemo(
    () =>
      JSON.stringify({
        q: selectionScopeKey ?? effectiveAppliedSearch,
        fg: filterGroup ?? null,
        sam: selectAllMatching,
        sel: selectedIds,
        ex: excludedIds,
        total: selectAllMatching
          ? Math.max(0, totalMatchingCount - excludedIds.length)
          : selectedIds.length,
      }),
    [
      effectiveAppliedSearch,
      excludedIds,
      filterGroup,
      selectAllMatching,
      selectedIds,
      selectionScopeKey,
      totalMatchingCount,
    ],
  );

  const activePendingBulkConfirm =
    pendingBulkConfirm && pendingBulkConfirm.scopeKey === currentBulkConfirmScopeKey
      ? pendingBulkConfirm
      : null;

  const effectiveMatchingSelectedCount = selectAllMatching
    ? Math.max(0, totalMatchingCount - excludedIds.length)
    : selectedIds.length;
  const selectedCount = effectiveMatchingSelectedCount;

  // Enforce PBAC & Binding Amendment A (zero presentation-mode items inside bulk bar)
  const visibleBulkActions = useMemo(
    () =>
      (bulkActions ?? []).filter(
        (action) =>
          (!action.requiredPermission || has(action.requiredPermission)) &&
          !isPresentationModeMenuAction(action as { id?: string; label?: string }),
      ),
    [bulkActions, has],
  );
  const showBulkBar =
    (selectedCount > 0 || selectAllMatching) &&
    (visibleBulkActions.length > 0 || Boolean(onClearSelection) || enableSelectAllMatching);

  const hiddenCount = useMemo(
    () => orderedColumns.filter((col) => effectiveVisibility[col.key] === false).length,
    [orderedColumns, effectiveVisibility],
  );

  const hasFilterBuilder = Boolean(filterFields && filterFields.length > 0 && onApplyFilterGroup);
  const filterRuleChips = useMemo<DataGridFilterChip[]>(() => {
    if (!hasFilterBuilder || !filterGroup || !filterGroup.rules.length) return [];
    return filterGroup.rules.map((rule) => {
      const fieldMeta = filterFields!.find((f) => f.key === rule.fieldKey);
      const valueless = isValuelessFilterOperator(rule.operator);
      const optionLabel = fieldMeta?.options?.find((o) => o.value === rule.value)?.label;
      return {
        id: `fg-${rule.id}`,
        fieldKey: rule.fieldKey,
        fieldLabel: fieldMeta?.label ?? rule.fieldKey,
        operatorLabel: t(`crud.table.op_${rule.operator}`, { defaultValue: rule.operator }),
        valueLabel: valueless ? "" : (optionLabel ?? rule.value ?? ""),
        onRemove: () => {
          const nextRules = filterGroup.rules.filter((r) => r.id !== rule.id);
          onApplyFilterGroup?.({ logic: filterGroup.logic, rules: nextRules });
        },
      };
    });
  }, [filterFields, filterGroup, hasFilterBuilder, onApplyFilterGroup, t]);

  const combinedChips = useMemo(
    () => [...filterRuleChips, ...(activeFilterChips ?? [])],
    [filterRuleChips, activeFilterChips],
  );

  const handleClearAllCombinedFilters = useMemo(() => {
    const canClearGroup = Boolean(hasFilterBuilder && filterGroup && filterGroup.rules.length > 0);
    if (!onClearAllFilters && !canClearGroup) return undefined;
    return () => {
      if (canClearGroup) {
        onApplyFilterGroup?.({ logic: "AND", rules: [] });
      }
      onClearAllFilters?.();
    };
  }, [filterGroup, hasFilterBuilder, onApplyFilterGroup, onClearAllFilters]);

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

  const hasMobileFilters = Boolean(toolbarFilters || toolbarLeading || hasFilterBuilder);
  const activeFilterCount =
    toolbarActiveFilterCount ??
    (combinedChips.length > 0 ? combinedChips.length : (filterGroup?.rules.length ?? 0));

  const densityDisplayLabel =
    density === "compact"
      ? t("crud.table.densityCompact", { defaultValue: "Compact" })
      : density === "default"
        ? t("crud.table.densityDefault", { defaultValue: "Default" })
        : t("crud.table.densityComfortable", { defaultValue: "Comfortable" });

  const canRunInAllMatching = (action: DataGridBulkAction) =>
    Boolean(onBulkActionExecute || action.onExecuteTarget);

  const buildBulkSelectionTarget = (): DataGridBulkSelectionTarget => {
    const hasOffPageIds = currentPageRowIds
      ? (() => {
          const pageIdSet = new Set(currentPageRowIds);
          return selectedIds.some((id) => !pageIdSet.has(id));
        })()
      : selectedIds.length > currentPageRowCount && currentPageRowCount > 0;
    return {
      mode: selectAllMatching ? "allMatching" : hasOffPageIds ? "explicitIds" : "page",
      selectedIds,
      excludedIds,
      totalMatchingCount: selectAllMatching ? effectiveMatchingSelectedCount : selectedIds.length,
      searchQuery: effectiveAppliedSearch || undefined,
      filterGroup,
    };
  };

  const runBulkActionNow = async (
    action: DataGridBulkAction,
    target: DataGridBulkSelectionTarget,
  ) => {
    if (onBulkActionExecute) {
      await onBulkActionExecute(action, target);
      return;
    }
    if (action.onExecuteTarget) {
      await action.onExecuteTarget(target);
      return;
    }
    if (target.mode === "allMatching") {
      return;
    }
    await action.onClick(target.selectedIds);
  };

  const triggerBulkAction = (action: DataGridBulkAction) => {
    const target = buildBulkSelectionTarget();
    if (target.mode === "allMatching" && !canRunInAllMatching(action)) {
      return;
    }
    const needsConfirm =
      Boolean(action.requiresConfirmation || action.confirmTitle || action.confirmDescription) &&
      !action.confirmationHandledByHost;

    if (needsConfirm) {
      setPendingBulkConfirm({ action, target, scopeKey: currentBulkConfirmScopeKey });
      return;
    }
    void runBulkActionNow(action, target);
  };

  const renderSavedViewsPanel = (closeOnSelect: () => void) => (
    <div data-testid="datagrid-saved-views-panel" className="flex flex-col gap-2.5">
      {onSaveNewView && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = newSavedViewName.trim();
            if (!trimmed) return;
            onSaveNewView(trimmed);
            setNewSavedViewName("");
          }}
          className="flex items-center gap-1.5"
        >
          <Input
            data-testid="datagrid-save-view-input"
            value={newSavedViewName}
            onChange={(e) => setNewSavedViewName(e.target.value)}
            placeholder={t("crud.table.saveViewPlaceholder", { defaultValue: "View name..." })}
            aria-label={t("crud.table.saveViewPlaceholder", { defaultValue: "View name..." })}
            className="h-8 flex-1 text-xs"
          />
          <Button
            type="submit"
            size="sm"
            data-testid="datagrid-save-view-submit"
            disabled={!newSavedViewName.trim()}
            className={cn("h-8 gap-1 px-2.5 text-xs", styles.touchRowTarget)}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>{t("crud.table.saveViewButton", { defaultValue: "Save" })}</span>
          </Button>
        </form>
      )}

      <div className="custom-scrollbar max-h-[220px] space-y-1 overflow-y-auto">
        {savedViews.length === 0 ? (
          <p className="py-3 text-center text-xs text-nx-ink-3">
            {t("crud.table.noSavedViewsYet", { defaultValue: "No saved views yet." })}
          </p>
        ) : (
          savedViews.map((view) => {
            const isActive = activeSavedViewId === view.id;
            return (
              <div
                key={view.id}
                data-testid={`datagrid-saved-view-item-${view.id}`}
                className={cn(
                  "flex items-center justify-between gap-1 rounded-nx-sm px-1.5 py-1",
                  isActive ? "bg-nx-accent-wash text-nx-accent" : "hover:bg-nx-hover",
                )}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onApplySavedView?.(view);
                    closeOnSelect();
                  }}
                  className={cn(
                    "h-7 flex-1 justify-start gap-2 px-1.5 text-xs font-medium",
                    styles.touchRowTarget,
                    isActive ? "text-nx-accent" : "text-nx-ink",
                  )}
                >
                  <Bookmark className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{view.name}</span>
                  {isActive && <Check className="ms-auto size-3.5 shrink-0" aria-hidden="true" />}
                </Button>
                {onDeleteSavedView && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    data-testid={`datagrid-delete-saved-view-${view.id}`}
                    onClick={() => onDeleteSavedView(view.id)}
                    aria-label={t("crud.table.deleteSavedView", {
                      name: view.name,
                      defaultValue: `Delete view ${view.name}`,
                    })}
                    className={cn(
                      "h-6 w-6 shrink-0 p-0 text-nx-ink-3 hover:text-nx-danger",
                      styles.touchTarget,
                    )}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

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
                styles.touchRowTarget,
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
          className={cn(
            "h-8 w-8 shrink-0 border-nx-line p-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
            styles.touchTarget,
          )}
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

        {(onOpenSavedViews || hasInlineSavedViewsManager) && (
          <DropdownMenuItem
            onClick={() => {
              if (hasInlineSavedViewsManager) {
                setIsSavedViewsOpen(true);
              } else {
                onOpenSavedViews?.();
              }
            }}
            className="text-xs"
          >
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
            <DropdownMenuSubContent className="w-44">
              <DropdownMenuRadioGroup
                value={density}
                onValueChange={(value) => onDensityChange(value as DataGridDensity)}
              >
                <DropdownMenuRadioItem value="compact" className="text-xs">
                  {t("crud.table.densityCompact", { defaultValue: "Compact" })}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="default" className="text-xs">
                  {t("crud.table.densityDefault", { defaultValue: "Default" })}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="comfortable" className="text-xs">
                  {t("crud.table.densityComfortable", { defaultValue: "Comfortable" })}
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {enableFocusMode && (
          <DropdownMenuItem onClick={() => onFocusModeChange?.(!focusMode)} className="text-xs">
            {focusMode ? (
              <Minimize2 className="size-3.5 text-nx-accent" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            )}
            <span>
              {focusMode
                ? t("crud.table.exitFocusMode", { defaultValue: "Exit focus" })
                : t("crud.table.focusTable", { defaultValue: "Focus table" })}
            </span>
          </DropdownMenuItem>
        )}

        {(onExport || onCopyToClipboard || onRefresh) && <DropdownMenuSeparator />}

        {onExport && (
          <DropdownMenuItem onClick={onExport} className="text-xs">
            <Download className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.exportResults", { defaultValue: "Export results" })}</span>
          </DropdownMenuItem>
        )}

        {onCopyToClipboard && (
          <DropdownMenuItem onClick={onCopyToClipboard} className="text-xs">
            <ClipboardCopy className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.copyToClipboard", { defaultValue: "Copy to clipboard" })}</span>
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

  const hasScopedBulkAction =
    visibleBulkActions.length === 0 || visibleBulkActions.some(canRunInAllMatching);
  const canOfferSelectAllMatching =
    enableSelectAllMatching &&
    Boolean(onSelectAllMatchingChange) &&
    hasScopedBulkAction &&
    totalMatchingCount > currentPageRowCount &&
    currentPageRowCount > 0 &&
    (allPageSelected || selectAllMatching);

  return (
    <div data-testid={toolbarTestId} className="border-b border-nx-line bg-nx-surface px-3 py-2">
      {showBulkBar ? (
        <div
          data-testid="datagrid-bulk-bar"
          className="flex min-h-8 flex-wrap items-center justify-between gap-2"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-nx-sm bg-nx-accent-fill text-nx-on-fill"
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-xs font-semibold text-nx-ink tabular-nums">
              {t("crud.table.selectedCount", {
                count: selectedCount.toLocaleString(intlLocale),
                defaultValue: `${selectedCount.toLocaleString(intlLocale)} selected`,
              })}
            </span>

            {canOfferSelectAllMatching &&
              (selectAllMatching ? (
                <span
                  data-testid="datagrid-all-matching-active"
                  className="rounded-full border border-nx-accent bg-nx-accent-wash px-2.5 py-0.5 text-xs font-semibold text-nx-accent tabular-nums"
                >
                  {t("crud.table.allMatchingSelectedNotice", {
                    count: effectiveMatchingSelectedCount,
                    defaultValue: `All ${effectiveMatchingSelectedCount} matching records selected.`,
                  })}
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-nx-ink-2">
                  <span className="tabular-nums">
                    {t("crud.table.allPageSelectedNotice", {
                      count: currentPageRowCount,
                      defaultValue: `All ${currentPageRowCount} on this page selected.`,
                    })}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    data-testid="datagrid-select-all-matching"
                    onClick={() => onSelectAllMatchingChange?.(true)}
                    className={cn(
                      "h-7 px-2.5 text-xs font-semibold text-nx-accent tabular-nums",
                      styles.touchRowTarget,
                    )}
                  >
                    <bdi dir="ltr">
                      {t("crud.table.selectAllMatching", {
                        count: totalMatchingCount,
                        defaultValue: `Select all ${totalMatchingCount} matching`,
                      })}
                    </bdi>
                  </Button>
                </div>
              ))}
          </div>

          <div className="ms-auto flex flex-wrap items-center gap-1.5">
            {visibleBulkActions.map((action, idx) => {
              const meetsMin = !action.minItems || selectedCount >= action.minItems;
              const meetsMax = !action.maxItems || selectedCount <= action.maxItems;
              const supportsCurrentScope = !selectAllMatching || canRunInAllMatching(action);
              const isAllowed = meetsMin && meetsMax && supportsCurrentScope;
              return (
                <Button
                  key={idx}
                  type="button"
                  variant={action.variant ?? "outline"}
                  size="sm"
                  disabled={!isAllowed}
                  onClick={() => triggerBulkAction(action)}
                  className={cn(
                    "h-8 gap-1.5 px-2.5 text-xs",
                    styles.touchRowTarget,
                    action.className,
                  )}
                >
                  {action.icon && <span aria-hidden="true">{action.icon}</span>}
                  <span>{action.label.replace("{count}", String(selectedCount))}</span>
                </Button>
              );
            })}

            {enableFocusMode && focusMode && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-pressed={true}
                data-testid="datagrid-exit-focus"
                onClick={() => onFocusModeChange?.(false)}
                className={cn("h-8 gap-1.5 px-2.5 text-xs font-semibold", styles.touchRowTarget)}
              >
                <Minimize2 className="size-3.5" aria-hidden="true" />
                <span>{t("crud.table.exitFocusMode", { defaultValue: "Exit focus" })}</span>
              </Button>
            )}

            {showMoreMenu && <div className="hidden md:block">{renderMoreDropdown()}</div>}

            {onClearSelection && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (selectAllMatching) {
                    onSelectAllMatchingChange?.(false);
                  }
                  onClearSelection();
                }}
                aria-label={t("common.clearSelection", { defaultValue: "Clear Selection" })}
                className={cn("h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink", styles.touchTarget)}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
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

              {showMoreMenu && renderMoreDropdown()}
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
          if (!open && !isBulkConfirmBusy) {
            setPendingBulkConfirm(null);
          }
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
          activePendingBulkConfirm?.action.confirmDescription ||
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
        onConfirm={async () => {
          if (!activePendingBulkConfirm) {
            setPendingBulkConfirm(null);
            return;
          }
          setIsBulkConfirmBusy(true);
          try {
            await runBulkActionNow(
              activePendingBulkConfirm.action,
              activePendingBulkConfirm.target,
            );
            setPendingBulkConfirm(null);
          } finally {
            setIsBulkConfirmBusy(false);
          }
        }}
      />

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

                {(onOpenSavedViews || hasInlineSavedViewsManager) && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      if (hasInlineSavedViewsManager) {
                        setMobileSheet("savedViews");
                      } else {
                        setMobileSheet("closed");
                        onOpenSavedViews?.();
                      }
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

                {enableFocusMode && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setMobileSheet("closed");
                      onFocusModeChange?.(!focusMode);
                    }}
                    className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                  >
                    {focusMode ? (
                      <Minimize2 className="size-4 text-nx-accent" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="size-4 text-nx-ink-3" aria-hidden="true" />
                    )}
                    <span className="flex-1 text-start">
                      {focusMode
                        ? t("crud.table.exitFocusMode", { defaultValue: "Exit focus" })
                        : t("crud.table.focusTable", { defaultValue: "Focus table" })}
                    </span>
                  </Button>
                )}

                {(onExport || onCopyToClipboard || onRefresh) && (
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

                    {onCopyToClipboard && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setMobileSheet("closed");
                          onCopyToClipboard();
                        }}
                        className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                      >
                        <ClipboardCopy className="size-4 text-nx-ink-3" aria-hidden="true" />
                        <span className="flex-1 text-start">
                          {t("crud.table.copyToClipboard", { defaultValue: "Copy to clipboard" })}
                        </span>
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
                onClose={() => setMobileSheet("closed")}
                showHeader={false}
              />
            </>
          )}

          {mobileSheet === "savedViews" && (
            <>
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">
                  {t("crud.savedViews.title", { defaultValue: "Saved views" })}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  {t("crud.savedViews.title", { defaultValue: "Saved views" })}
                </SheetDescription>
              </SheetHeader>
              {renderSavedViewsPanel(() => setMobileSheet("closed"))}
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
                    "h-11 w-full justify-start px-2 text-sm",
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
                        "h-11 w-full justify-start px-2 text-sm",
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
                {(["compact", "default", "comfortable"] as const).map((option) => {
                  const isActive = density === option;
                  const label =
                    option === "compact"
                      ? t("crud.table.densityCompact", { defaultValue: "Compact" })
                      : option === "default"
                        ? t("crud.table.densityDefault", { defaultValue: "Default" })
                        : t("crud.table.densityComfortable", { defaultValue: "Comfortable" });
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
                        "h-11 w-full justify-start px-2 text-sm",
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
              <div className="space-y-3">
                {hasFilterBuilder && (
                  <DataGridFilterBuilder
                    fields={filterFields!}
                    value={filterGroup}
                    onApply={(next) => onApplyFilterGroup?.(next)}
                    onClose={() => setMobileSheet("closed")}
                    showHeader={false}
                  />
                )}
                {(toolbarFilters || toolbarLeading) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {toolbarFilters}
                    {toolbarLeading}
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
