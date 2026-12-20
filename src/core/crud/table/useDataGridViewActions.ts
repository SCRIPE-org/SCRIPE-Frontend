import type { SortingState } from "@tanstack/react-table";
import type {
  DataGridColumn,
  DataGridDensity,
  DataGridFilterField,
  DataGridFilterGroup,
  DataGridSavedViewSnapshot,
  TanStackCrudTablePagination,
  TanStackCrudTableProps,
} from "./types";
import type { UseDataGridPreferencesResult } from "./useDataGridPreferences";
import {
  reconcileSavedViewDraft,
  reconcileSavedViewSnapshot,
  useDataGridSavedViews,
} from "./useDataGridSavedViews";

type ViewOptions<T> = Pick<
  TanStackCrudTableProps<T>,
  | "tableId"
  | "enableSavedViews"
  | "savedViews"
  | "activeSavedViewId"
  | "onApplySavedView"
  | "onSaveCurrentView"
  | "onDeleteSavedView"
  | "onColumnWidthsChange"
  | "onSearch"
  | "onSortChange"
  | "onApplyFilterGroup"
  | "onPageSizeChange"
  | "onViewModeChange"
  | "sortColumn"
  | "viewMode"
> & {
  authorizedColumns: DataGridColumn<T>[];
  authorizedFilterFields: DataGridFilterField[];
  isFieldRestricted: (field: unknown) => boolean;
  gridPreferences: UseDataGridPreferencesResult;
  rawPagination?: TanStackCrudTablePagination;
  effectiveColumnWidths: Record<string, number>;
  effectiveDensity: DataGridDensity;
  activeGroupBy: string | null;
  resolvedActiveSortColumn?: string;
  resolvedActiveSortDirection?: "asc" | "desc";
  sanitizedFilterGroup?: DataGridFilterGroup;
  searchTerm: string;
  setManualResponsiveShow: (keys: string[]) => void;
  handleDensityChange: (density: DataGridDensity) => void;
  handleGroupByChange: (key: string | null) => void;
  handleSortSelect: (key: string, direction: "asc" | "desc") => void;
  setSorting: (sorting: SortingState) => void;
  setSearchTerm: (term: string) => void;
  setLastEmittedSearch: (term: string) => void;
};

export function useDataGridViewActions<T>({
  tableId,
  enableSavedViews,
  savedViews: savedViewsProp,
  activeSavedViewId: activeSavedViewIdProp,
  onApplySavedView,
  onSaveCurrentView,
  onDeleteSavedView,
  onColumnWidthsChange,
  onSearch,
  onSortChange,
  onApplyFilterGroup,
  onPageSizeChange,
  onViewModeChange,
  sortColumn,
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
  setSorting,
  setSearchTerm,
  setLastEmittedSearch,
}: ViewOptions<T>) {
  const {
    preferences,
    setColumnVisibility: setPersistedVisibility,
    setColumnOrder: setPersistedColumnOrder,
    setColumnSizing: setPersistedColumnSizing,
    setColumnPinning: setPersistedColumnPinning,
  } = gridPreferences;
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

  function reconcile(raw: DataGridSavedViewSnapshot) {
    const clean = reconcileSavedViewSnapshot(
      raw,
      authorizedColumns,
      authorizedFilterFields,
      isFieldRestricted,
    );
    if (!clean) return null;
    // A controlled view can specify only a query. Leave absent layout preferences untouched.
    for (const key of [
      "columnVisibility",
      "columnOrder",
      "columnSizing",
      "columnPinning",
      "density",
    ] as const) {
      if (raw[key] === undefined) delete clean[key];
    }
    return clean;
  }
  function handleSaveNewView(viewName: string) {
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
      const draft = reconcileSavedViewDraft(
        payload,
        authorizedColumns,
        authorizedFilterFields,
        isFieldRestricted,
      );
      if (draft) onSaveCurrentView(draft);
      return;
    }
    savedViewsStore.saveView(payload);
  }
  function handleApplySavedView(raw: DataGridSavedViewSnapshot) {
    const view = reconcile(raw);
    if (!view) return;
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
      onApplyFilterGroup(view.filterGroup ?? { logic: "AND", rules: [] });
    }
    if (view.pageSize) {
      const sizeHandler = rawPagination?.onPageSizeChange ?? onPageSizeChange;
      sizeHandler?.(view.pageSize);
    }
    if (view.viewMode) {
      onViewModeChange?.(view.viewMode);
    }
    onApplySavedView?.(view);
  }
  function handleDeleteSavedView(viewId: string) {
    if (onDeleteSavedView) {
      onDeleteSavedView(viewId);
      return;
    }
    savedViewsStore.deleteView(viewId);
  }
  return {
    effectiveSavedViews,
    effectiveActiveSavedViewId,
    handleSaveNewView,
    handleApplySavedView,
    handleDeleteSavedView,
  };
}
