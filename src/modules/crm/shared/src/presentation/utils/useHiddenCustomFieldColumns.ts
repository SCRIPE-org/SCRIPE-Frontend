"use client";

import { useMemo } from "react";
import { useCustomFieldColumns } from "@core/crud/customFieldsExtension";
import type { DataGridColumn } from "@core/crud/table/types";

/**
 * Fetches dynamic CustomFields columns for a CRM entity and assigns
 * `priority: "detail"` and `defaultHidden: true` so they are available in the
 * Columns menu without introducing horizontal overflow at narrow viewports.
 */
export function useHiddenCustomFieldColumns<TItem extends { id?: string; activityId?: string }>(
  entityTypeKey: string,
  items: readonly TItem[],
): DataGridColumn<TItem>[] {
  const ownerIds = useMemo(
    () =>
      items
        .map((item) => String(item.id ?? item.activityId ?? ""))
        .filter((id) => id.length > 0),
    [items],
  );

  const { columns: rawColumns } = useCustomFieldColumns(entityTypeKey, ownerIds);

  return useMemo(
    () =>
      rawColumns.map((col) => ({
        ...(col as DataGridColumn<TItem>),
        priority: "detail" as const,
        defaultHidden: true,
      })),
    [rawColumns],
  );
}
