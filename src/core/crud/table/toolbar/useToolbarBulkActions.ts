"use client";
import { useMemo, useState } from "react";
import { usePermissions } from "@core/hooks/use-permission";
import { isPresentationModeMenuAction } from "../dataGridFlsAndExport";
import type { DataGridBulkAction, DataGridBulkSelectionTarget } from "../types";
import type { DataGridToolbarProps } from "../DataGridToolbar";
export function useToolbarBulkActions<TItem>({
  searchTerm,
  appliedSearchTerm,
  filterGroup,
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
}: Pick<
  DataGridToolbarProps<TItem>,
  | "searchTerm"
  | "appliedSearchTerm"
  | "filterGroup"
  | "selectedIds"
  | "currentPageRowIds"
  | "currentPageRowCount"
  | "allPageSelected"
  | "totalMatchingCount"
  | "enableSelectAllMatching"
  | "selectAllMatching"
  | "excludedIds"
  | "selectionScopeKey"
  | "onSelectAllMatchingChange"
  | "bulkActions"
  | "onBulkActionExecute"
  | "onClearSelection"
>) {
  const { has } = usePermissions();
  const [pendingBulkConfirm, setPendingBulkConfirm] = useState<{
    index: number;
    label: string;
    permission: DataGridBulkAction["requiredPermission"];
    target: DataGridBulkSelectionTarget;
    scopeKey: string;
  } | null>(null);
  const [isBulkConfirmBusy, setIsBulkConfirmBusy] = useState(false);

  const effectiveAppliedSearch = appliedSearchTerm ?? searchTerm;
  const currentBulkConfirmScopeKey = useMemo(
    () =>
      JSON.stringify({
        scope: selectionScopeKey,
        q: effectiveAppliedSearch,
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

  const selectedCount = selectAllMatching
    ? Math.max(0, totalMatchingCount - excludedIds.length)
    : selectedIds.length;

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
      totalMatchingCount: selectedCount,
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

  const canExecute = (action: DataGridBulkAction) =>
    (!action.minItems || selectedCount >= action.minItems) &&
    (!action.maxItems || selectedCount <= action.maxItems) &&
    (!selectAllMatching || canRunInAllMatching(action));
  const action = pendingBulkConfirm && bulkActions?.[pendingBulkConfirm.index];
  // Resolve against the current authorized list so a dialog cannot retain a revoked callback.
  const activePendingBulkConfirm =
    pendingBulkConfirm &&
    pendingBulkConfirm.scopeKey === currentBulkConfirmScopeKey &&
    action &&
    action.label === pendingBulkConfirm.label &&
    action.requiredPermission === pendingBulkConfirm.permission &&
    visibleBulkActions.includes(action) &&
    canExecute(action)
      ? { action, target: pendingBulkConfirm.target }
      : null;
  if (pendingBulkConfirm && !activePendingBulkConfirm) setPendingBulkConfirm(null);
  const triggerBulkAction = (action: DataGridBulkAction) => {
    if (
      !bulkActions ||
      isBulkConfirmBusy ||
      !visibleBulkActions.includes(action) ||
      !canExecute(action)
    )
      return;
    const target = buildBulkSelectionTarget();
    const needsConfirm =
      Boolean(action.requiresConfirmation || action.confirmTitle || action.confirmDescription) &&
      !action.confirmationHandledByHost;

    if (needsConfirm) {
      setPendingBulkConfirm({
        index: bulkActions.indexOf(action),
        label: action.label,
        permission: action.requiredPermission,
        target,
        scopeKey: currentBulkConfirmScopeKey,
      });
      return;
    }
    void runBulkActionNow(action, target);
  };
  const hasScopedBulkAction =
    visibleBulkActions.length === 0 || visibleBulkActions.some(canRunInAllMatching);
  const canOfferSelectAllMatching =
    enableSelectAllMatching &&
    Boolean(onSelectAllMatchingChange) &&
    hasScopedBulkAction &&
    totalMatchingCount > currentPageRowCount &&
    currentPageRowCount > 0 &&
    (allPageSelected || selectAllMatching);
  return {
    showBulkBar,
    visibleBulkActions,
    selectedCount,
    canExecute,
    triggerBulkAction,
    canOfferSelectAllMatching,
    activePendingBulkConfirm,
    isBulkConfirmBusy,
    dismiss: () => {
      if (!isBulkConfirmBusy) setPendingBulkConfirm(null);
    },
    confirm: async () => {
      if (isBulkConfirmBusy) return;
      if (!activePendingBulkConfirm) {
        setPendingBulkConfirm(null);
        return;
      }
      setIsBulkConfirmBusy(true);
      try {
        await runBulkActionNow(activePendingBulkConfirm.action, activePendingBulkConfirm.target);
        setPendingBulkConfirm(null);
      } finally {
        setIsBulkConfirmBusy(false);
      }
    },
  };
}
