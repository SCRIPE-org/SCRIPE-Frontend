"use client";
import { useState, useCallback } from "react";
import type { TanStackCrudTableProps } from "./types";

const EMPTY_EXPANDED_IDS: string[] = [];

type ExpansionOptions = Pick<
  TanStackCrudTableProps,
  "expandedRowIds" | "onExpandedRowIdsChange"
> & { queryScope: string };
export function useDataGridExpansion({
  queryScope,
  expandedRowIds,
  onExpandedRowIdsChange,
}: ExpansionOptions) {
  // Discard the previous grid's IDs before a row with the same ID can render.
  const [state, setState] = useState({ queryScope, ids: EMPTY_EXPANDED_IDS });
  if (state.queryScope !== queryScope) setState({ queryScope, ids: EMPTY_EXPANDED_IDS });
  const internalExpandedIds = state.queryScope === queryScope ? state.ids : EMPTY_EXPANDED_IDS;
  const effectiveExpandedIds = expandedRowIds ?? internalExpandedIds;
  const toggleExpandedRow = useCallback(
    (rowId: string) => {
      const exists = effectiveExpandedIds.includes(rowId);
      const next = exists
        ? effectiveExpandedIds.filter((id) => id !== rowId)
        : [...effectiveExpandedIds, rowId];
      if (expandedRowIds === undefined) {
        setState({ queryScope, ids: next });
      }
      onExpandedRowIdsChange?.(next);
    },
    [queryScope, effectiveExpandedIds, expandedRowIds, onExpandedRowIdsChange],
  );

  return { effectiveExpandedIds, toggleExpandedRow };
}
