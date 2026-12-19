import { useCallback, useState } from "react";
import type { CrudConfig } from "../crud-config";
import type { CrudSavedView, CrudTableDensity } from "../types";

type SavedViewOptions = Pick<
  CrudConfig<unknown>,
  "savedViews" | "activeSavedViewId" | "onSavedViewChange" | "clientSideSorting"
>;

interface Sorting {
  handleSortChange?: (column: string, direction: "asc" | "desc") => void;
}

/** The caller owns the active ID. A selection applies density before notifying the caller. */
export function useCrudSavedViews(config: SavedViewOptions | undefined, viewModel: Sorting) {
  const [tableDensityOverride, setTableDensityOverride] = useState<CrudTableDensity>();
  const { savedViews, activeSavedViewId, onSavedViewChange } = config ?? {};
  const isClientSideSorting = config?.clientSideSorting === true;
  const activeSavedView =
    savedViews?.find((view) => view.id === activeSavedViewId) ??
    savedViews?.find((view) => view.isDefault) ??
    savedViews?.[0];

  const handleSelectSavedView = useCallback(
    (view: CrudSavedView) => {
      if (view.density) setTableDensityOverride(view.density);
      if (
        view.sortColumn &&
        !isClientSideSorting &&
        typeof viewModel?.handleSortChange === "function"
      ) {
        viewModel.handleSortChange(view.sortColumn, view.sortDirection ?? "asc");
      }
      onSavedViewChange?.(view);
    },
    [onSavedViewChange, isClientSideSorting, viewModel],
  );

  function selectById(id: string) {
    const view = savedViews?.find((entry) => entry.id === id);
    if (view) handleSelectSavedView(view);
  }

  return {
    activeSavedView,
    tableDensityOverride,
    setTableDensityOverride,
    isClientSideSorting,
    handleSelectSavedView,
    selectById,
  };
}
