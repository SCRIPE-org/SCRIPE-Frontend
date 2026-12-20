"use client";
import { useState, useMemo, useCallback } from "react";
import { applyColumnOrder, resolveEffectiveColumnVisibility } from "./dataGridUtils";
import type { DataGridColumn, DataGridColumnPin, TanStackCrudTableProps } from "./types";
import type { UseDataGridPreferencesResult } from "./useDataGridPreferences";

type ColumnOptions<T> = Pick<TanStackCrudTableProps<T>, "onColumnWidthsChange"> & {
  queryScope: string;
  authorizedColumns: DataGridColumn<T>[];
  gridPreferences: UseDataGridPreferencesResult;
  enableResponsiveColumns: boolean;
  reservedResponsiveWidthPx: number;
};
export function useDataGridColumns<TItem>({
  queryScope,
  authorizedColumns,
  gridPreferences,
  enableResponsiveColumns,
  reservedResponsiveWidthPx,
  onColumnWidthsChange,
}: ColumnOptions<TItem>) {
  const {
    preferences,
    setColumnVisibility: setPersistedVisibility,
    setColumnOrder: setPersistedColumnOrder,
    setColumnPinning: setPersistedColumnPinning,
    resetColumns: resetPersistedColumns,
    applyColumnDraft,
  } = gridPreferences;
  const [lastScope, setLastScope] = useState(queryScope);
  const [containerWidth, setContainerWidth] = useState(0);
  const [manualResponsiveShow, setManualResponsiveShow] = useState<string[]>([]);

  if (lastScope !== queryScope) {
    setLastScope(queryScope);
    setManualResponsiveShow([]);
  }
  const { columnOrder, columnPinning, columnVisibility } = preferences;
  // Apply persisted column order + persisted logical pinning cleanly before building TanStack columns
  const orderedColumns = useMemo(() => {
    const ordered = applyColumnOrder(authorizedColumns, columnOrder);
    const pinMap = columnPinning;
    if (!pinMap) return ordered;
    return ordered.map((col) => {
      if (col.pinnable === false || !Object.hasOwn(pinMap, col.key)) return col;
      return { ...col, pin: pinMap[col.key] };
    });
  }, [authorizedColumns, columnOrder, columnPinning]);

  const manualResponsiveShowSet = useMemo(
    () => new Set(manualResponsiveShow),
    [manualResponsiveShow],
  );

  const effectiveVisibility = useMemo(
    () =>
      resolveEffectiveColumnVisibility({
        orderedColumns,
        persistedVisibility: columnVisibility,
        enableResponsiveColumns,
        containerWidth,
        manualResponsiveShow: manualResponsiveShowSet,
        reservedWidthPx: reservedResponsiveWidthPx,
      }),
    [
      orderedColumns,
      columnVisibility,
      enableResponsiveColumns,
      containerWidth,
      manualResponsiveShowSet,
      reservedResponsiveWidthPx,
    ],
  );

  const visibleDataColumns = useMemo(
    () => orderedColumns.filter((col) => effectiveVisibility[col.key] !== false),
    [orderedColumns, effectiveVisibility],
  );

  // Derive mobile card slots from FLS-authorized orderedColumns (respecting user prefs & hideOnMobile)
  const mobileColumns = useMemo(
    () =>
      orderedColumns.filter((col) => {
        if (col.locked) return true;
        if (col.hideOnMobile) return false;
        const userPrefValue = Object.hasOwn(columnVisibility, col.key)
          ? columnVisibility[col.key]
          : undefined;
        return userPrefValue !== undefined ? userPrefValue !== false : !col.defaultHidden;
      }),
    [orderedColumns, columnVisibility],
  );

  const sortableColumns = useMemo(
    () => orderedColumns.filter((col) => Boolean(col.sortable)),
    [orderedColumns],
  );

  const groupableColumns = useMemo(
    () => orderedColumns.filter((col) => Boolean(col.groupable)),
    [orderedColumns],
  );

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
          const prevUserPref = Object.hasOwn(columnVisibility, col.key)
            ? columnVisibility[col.key]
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
    [applyColumnDraft, authorizedColumns, onColumnWidthsChange, columnVisibility],
  );

  return {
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
  };
}
