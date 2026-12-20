import type { ReactNode } from "react";
import type { GenericCrudViewProps } from "./components/generic-crud-view-props";
import type { TanStackCrudTableProps, DataGridBulkAction } from "./table/types";

type Grid<T> = TanStackCrudTableProps<T>;

interface ToolbarOptions<T> {
  props: Pick<
    GenericCrudViewProps<T>,
    "config" | "toolbarFilters" | "toolbarActiveFilterCount" | "toolbarAppliedFilters"
  >;
  model: {
    refreshItems?: () => unknown;
    refresh?: () => unknown;
    setSelectedItems: (ids: string[]) => void;
  };
  leading?: ReactNode;
  trailing?: ReactNode;
  density: Grid<T>["density"];
  onDensityChange: Grid<T>["onDensityChange"];
  focusMode: boolean;
  onFocusModeChange: Grid<T>["onFocusModeChange"];
  onExport: () => void;
  hasPriorityTiers: boolean;
  ownsBulkBar: boolean;
  bulkActions: DataGridBulkAction[];
}

/** Defaults only. A screen's customTableProps are spread after these options. */
export function crudTableDefaults<T>(options: ToolbarOptions<T>): Partial<Grid<T>> {
  const { props, model } = options;
  const { config } = props;
  const custom = config?.customTableProps;
  const defaults: Partial<Grid<T>> = {};
  if (config?.integratedToolbar) {
    defaults.toolbarTestId = "crud-integrated-toolbar";
    defaults.hideToolbar = false;
    defaults.toolbarLeading = options.leading;
    defaults.toolbarTrailing = options.trailing;
    if (custom?.onRefresh) defaults.onRefresh = custom.onRefresh;
    else if (typeof model.refreshItems === "function")
      defaults.onRefresh = () => {
        void model.refreshItems?.();
      };
    else if (typeof model.refresh === "function")
      defaults.onRefresh = () => {
        void model.refresh?.();
      };
    const onExport =
      custom?.onExport ?? (config.bulkOptions?.enableCsvExport ? options.onExport : undefined);
    if (onExport) defaults.onExport = onExport;
    const onOpen = custom?.onOpenSavedViews ?? config.onManageSavedViews;
    if (onOpen) defaults.onOpenSavedViews = onOpen;
  }
  if (config?.integratedToolbar || config?.enableDensityToggle !== undefined) {
    defaults.enableDensityToggle = Boolean(config.enableDensityToggle);
    if (options.density !== undefined) defaults.density = options.density;
    defaults.onDensityChange = options.onDensityChange;
  }
  const filters = custom?.toolbarFilters ?? props.toolbarFilters ?? config?.toolbarFilters;
  const count =
    custom?.toolbarActiveFilterCount ??
    props.toolbarActiveFilterCount ??
    config?.toolbarActiveFilterCount;
  const applied =
    custom?.toolbarAppliedFilters ?? props.toolbarAppliedFilters ?? config?.toolbarAppliedFilters;
  if (filters !== undefined) defaults.toolbarFilters = filters;
  if (count !== undefined) defaults.toolbarActiveFilterCount = count;
  if (applied !== undefined) defaults.toolbarAppliedFilters = applied;
  if (config?.enableColumnResizing !== undefined)
    defaults.enableColumnResizing = config.enableColumnResizing;
  if (config?.enableFocusMode !== undefined) {
    defaults.enableFocusMode = config.enableFocusMode;
    defaults.focusMode = options.focusMode;
    defaults.onFocusModeChange = options.onFocusModeChange;
  }
  if (config?.embedded) defaults.embedded = true;
  if (options.hasPriorityTiers && custom?.enableResponsiveColumns === undefined)
    defaults.enableResponsiveColumns = true;
  if (options.ownsBulkBar && config?.enableBulkActions === true) {
    if (options.bulkActions.length > 0) defaults.bulkActions = options.bulkActions;
    defaults.onClearSelection = () => model.setSelectedItems([]);
  }
  return defaults;
}

interface RowOptions<T> {
  props: Pick<
    GenericCrudViewProps<T>,
    "config" | "renderDetailDrawer" | "getRowHref" | "onRowClick"
  >;
  selectedRowId: string | null;
  drawerItem: T | null;
}

interface RowActions<T> {
  selectRow: (item: T) => void;
  openRecord: (item: T) => void;
  openDrawer: (item: T) => void;
}

/** Resolve row behavior without invoking focus or selection callbacks during render. */
export function crudTableRows<T>({ props, selectedRowId, drawerItem }: RowOptions<T>) {
  const { config } = props;
  const custom = config?.customTableProps;
  const split = config?.layoutPreset === "operational-split";
  const drawer = props.renderDetailDrawer ?? config?.renderDetailDrawer;
  const explicit = props.onRowClick ?? config?.onRowClick;
  const onCustomClick = custom?.onRowClick;
  const href = props.getRowHref ?? config?.getRowHref ?? custom?.getRowHref;
  const activate =
    split || config?.recordExperience || drawer || explicit || onCustomClick
      ? (row: T, actions: RowActions<T>) => {
          if (split) {
            actions.selectRow(row);
          } else if (config?.recordExperience) {
            actions.openRecord(row);
          } else if (drawer) {
            actions.openDrawer(row);
          }
          explicit?.(row);
          onCustomClick?.(row);
        }
      : undefined;
  return {
    activate,
    getRowHref: href ? (row: T) => href(row) : undefined,
    getItemDisplayName: custom?.getItemDisplayName ?? config?.getItemDisplayName,
    selectedRowId: split
      ? selectedRowId
      : (custom?.selectedRowId ??
        (drawerItem ? String((drawerItem as { id?: unknown }).id ?? "") : undefined)),
  };
}
