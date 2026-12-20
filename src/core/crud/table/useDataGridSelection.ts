import { useMemo, useCallback, useState, useRef, useEffect } from "react";
import type { TanStackCrudTableProps, DataGridFilterChip, DataGridFilterGroup } from "./types";

const EMPTY_SELECTED_IDS: string[] = [];
type SelectionOptions = Pick<
  TanStackCrudTableProps,
  | "selectedIds"
  | "selectedItems"
  | "selectAllMatching"
  | "onSelectAllMatchingChange"
  | "onSelectItem"
  | "onSelectAll"
  | "onSelectionChange"
  | "onClearSelection"
  | "selectionScopeKey"
  | "invalidateSelectionOnQueryChange"
  | "resource"
> & {
  rowIdsInOrder: string[];
  excludedIds: string[];
  authorizedFilterChips: DataGridFilterChip[];
  sanitizedFilterGroup?: DataGridFilterGroup;
  appliedSearch: string;
};

export function useDataGridSelection({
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
}: SelectionOptions) {
  const derivedSelectionScopeSignature = useMemo(
    () =>
      selectionScopeKey ??
      JSON.stringify({
        s: appliedSearch,
        fg: sanitizedFilterGroup ?? null,
        chips: authorizedFilterChips.map((c) => `${c.id}:${c.valueLabel}`),
        r: resource ?? "",
      }),
    [selectionScopeKey, appliedSearch, sanitizedFilterGroup, authorizedFilterChips, resource],
  );

  // Never render a new query with the previous query's uncontrolled bulk selection.
  const [matchingScope, setMatchingScope] = useState<string | null>(null);
  if (matchingScope !== null && matchingScope !== derivedSelectionScopeSignature) {
    setMatchingScope(null);
  }
  const effectiveSelectAllMatching =
    selectAllMatching ?? matchingScope === derivedSelectionScopeSignature;
  const handleSelectAllMatchingChange = useCallback(
    (nextAllMatching: boolean) => {
      if (selectAllMatching === undefined) {
        setMatchingScope(nextAllMatching ? derivedSelectionScopeSignature : null);
      }
      onSelectAllMatchingChange?.(nextAllMatching);
    },
    [onSelectAllMatchingChange, selectAllMatching, derivedSelectionScopeSignature],
  );
  const effectiveSelectedIds = selectedIds ?? selectedItems ?? EMPTY_SELECTED_IDS;
  const selectedSet = useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds]);
  const excludedSet = useMemo(() => new Set(excludedIds), [excludedIds]);
  const isRowChecked = useCallback(
    (id: string) => (effectiveSelectAllMatching ? !excludedSet.has(id) : selectedSet.has(id)),
    [effectiveSelectAllMatching, excludedSet, selectedSet],
  );
  const allSelected =
    rowIdsInOrder.length > 0 &&
    effectiveSelectedIds.length >= rowIdsInOrder.length &&
    rowIdsInOrder.every((id) => selectedSet.has(id));
  const someSelected =
    effectiveSelectedIds.length > 0 &&
    !allSelected &&
    rowIdsInOrder.some((id) => selectedSet.has(id));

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
          ? selectedSet.has(rowId)
            ? effectiveSelectedIds
            : [...effectiveSelectedIds, rowId]
          : effectiveSelectedIds.filter((id) => id !== rowId);
        onSelectionChange(next);
      }
    },
    [
      effectiveSelectAllMatching,
      effectiveSelectedIds,
      selectedSet,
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

  const selectedCount = effectiveSelectedIds.length;
  const previous = useRef({
    scope: derivedSelectionScopeSignature,
    matching: effectiveSelectAllMatching,
  });
  useEffect(() => {
    const prior = previous.current;
    previous.current = {
      scope: derivedSelectionScopeSignature,
      matching: effectiveSelectAllMatching,
    };
    if (prior.scope === derivedSelectionScopeSignature) return;
    if (selectAllMatching ?? prior.matching) onSelectAllMatchingChange?.(false);
    if (invalidateSelectionOnQueryChange && selectedCount > 0) {
      resolvedClearSelection?.();
    }
  }, [
    derivedSelectionScopeSignature,
    effectiveSelectAllMatching,
    selectedCount,
    onSelectAllMatchingChange,
    selectAllMatching,
    invalidateSelectionOnQueryChange,
    resolvedClearSelection,
  ]);

  return {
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
  };
}
