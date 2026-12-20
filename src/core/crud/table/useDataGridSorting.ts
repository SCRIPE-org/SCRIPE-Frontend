import { useCallback, useMemo, useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import type { DataGridColumn, TanStackCrudTableProps } from "./types";
import { resolveSortColumnKey } from "./dataGridUtils";

type SortOptions<T> = Pick<
  TanStackCrudTableProps<T>,
  "sortColumn" | "sortDirection" | "onSort" | "onSortChange"
> & {
  orderedColumns: DataGridColumn<T>[];
  isFieldRestricted: (key: unknown) => boolean;
};

export function useDataGridSorting<T>({
  orderedColumns,
  sortColumn,
  sortDirection,
  onSort,
  onSortChange,
  isFieldRestricted,
}: SortOptions<T>) {
  const isServerSort = Boolean(onSortChange || onSort);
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

  const rawActiveSortColumn = sortColumn !== undefined ? sortColumn : sorting[0]?.id;
  const resolvedActiveSortColumn = useMemo(() => {
    const resolved = resolveSortColumnKey(orderedColumns, rawActiveSortColumn);
    return resolved && !isFieldRestricted(resolved) ? resolved : undefined;
  }, [orderedColumns, isFieldRestricted, rawActiveSortColumn]);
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
      onSortChange?.(columnId, nextDirection);
      onSort?.(columnId);
      if (!isServerSort || sortColumn === undefined)
        setSorting([{ id: columnId, desc: nextDirection === "desc" }]);
    },
    [isFieldRestricted, onSortChange, onSort, isServerSort, sortColumn],
  );

  const triggerColumnSort = useCallback(
    (columnId: string, toggleHandler?: (event: unknown) => void, event?: unknown) => {
      if (onSortChange) {
        const descending =
          resolvedActiveSortColumn === columnId && resolvedActiveSortDirection === "asc";
        handleSortSelect(columnId, descending ? "desc" : "asc");
        return;
      }
      if (isFieldRestricted(columnId)) return;
      onSort?.(columnId);
      if (!onSort || sortColumn === undefined) toggleHandler?.(event);
    },
    [
      onSortChange,
      resolvedActiveSortColumn,
      resolvedActiveSortDirection,
      handleSortSelect,
      isFieldRestricted,
      onSort,
      sortColumn,
    ],
  );

  function clearSort() {
    if (!resolvedActiveSortColumn) return;
    if (sortColumn === undefined) setSorting([]);
    onSortChange?.("", "asc");
  }
  return {
    sorting,
    setSorting,
    isServerSort,
    resolvedActiveSortColumn,
    resolvedActiveSortDirection,
    handleSortSelect,
    triggerColumnSort,
    clearSort,
  };
}
