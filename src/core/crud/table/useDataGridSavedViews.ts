"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useAppStore } from "@core/store/useAppStore";
import { sanitizeFilterGroupForFls } from "./dataGridFlsAndExport";
import { reconcileDataGridPreferences } from "./useDataGridPreferences";
import type { DataGridColumn, DataGridFilterField, DataGridSavedViewSnapshot } from "./types";

export const DATAGRID_SAVED_VIEWS_PREFIX = "scripe:datagrid-views:v1";
const MAX_SAVED_VIEWS_PER_TABLE = 25;

/**
 * Builds the `(tenantId, userId, tableId)`-scoped localStorage key for DataGrid Saved Views.
 * Strictly isolated from `S05-DEC-01` personal record presentation preferences (`SCRIPE-820`/`826`).
 */
export function buildDataGridSavedViewsKey(params: {
  tenantId?: string | null;
  userId?: string | null;
  tableId?: string;
  enabled?: boolean;
}): string | null {
  const { tenantId, userId, tableId, enabled = true } = params;
  if (!enabled || !tableId || !tableId.trim()) return null;
  const safeTenant = tenantId?.trim() || "default";
  const safeUser = userId?.trim() || "anon";
  return `${DATAGRID_SAVED_VIEWS_PREFIX}:${safeTenant}:${safeUser}:${tableId.trim()}`;
}

/**
 * Validates and reconciles a stored Saved View snapshot against live authorized columns,
 * filter fields, and FLS restrictions (`V06.1 S04` `G-05` + Binding Amendment A):
 * - Strips unknown or FLS-restricted columns, sort keys, group keys, and filter predicates
 * - Rejects any cached row payloads or DEC-01 record presentation-host fields (`viewMode` is grid view mode only)
 */
export function reconcileSavedViewSnapshot<TItem>(
  raw: unknown,
  authorizedColumns: DataGridColumn<TItem>[],
  authorizedFilterFields: ReadonlyArray<DataGridFilterField> = [],
  isRestricted: (fieldName: unknown) => boolean = () => false,
): DataGridSavedViewSnapshot | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const id = typeof src.id === "string" ? src.id.trim() : "";

  if (!id) return null;
  const draft = reconcileSavedViewDraft(
    src,
    authorizedColumns,
    authorizedFilterFields,
    isRestricted,
  );
  if (!draft) return null;
  return {
    ...draft,
    id,
    createdAt:
      typeof src.createdAt === "string" && src.createdAt.trim()
        ? src.createdAt
        : new Date(0).toISOString(),
  };
}

type SavedViewDraft = Omit<DataGridSavedViewSnapshot, "id" | "createdAt">;

/** Apply the same field and layout policy before handing an unsaved view to its owner. */
export function reconcileSavedViewDraft<TItem>(
  src: Record<string, unknown>,
  authorizedColumns: DataGridColumn<TItem>[],
  authorizedFilterFields: ReadonlyArray<DataGridFilterField>,
  isRestricted: (fieldName: unknown) => boolean,
): SavedViewDraft | null {
  const name = typeof src.name === "string" ? src.name.trim() : "";
  if (!name) return null;
  const colKeySet = new Set(authorizedColumns.map((c) => c.key));
  const filterKeySet =
    authorizedFilterFields.length > 0
      ? new Set(authorizedFilterFields.map((f) => f.key))
      : colKeySet;

  const reconciledLayout = reconcileDataGridPreferences(
    {
      columnVisibility: src.columnVisibility,
      columnOrder: src.columnOrder,
      columnSizing: src.columnSizing,
      columnPinning: src.columnPinning,
      density: src.density,
      viewMode: src.viewMode,
    },
    authorizedColumns,
  );

  const rawSortCol = typeof src.sortColumn === "string" ? src.sortColumn.trim() : undefined;
  const sortColumn =
    rawSortCol && colKeySet.has(rawSortCol) && !isRestricted(rawSortCol) ? rawSortCol : undefined;
  const sortDirection: "asc" | "desc" | undefined = sortColumn
    ? src.sortDirection === "desc"
      ? "desc"
      : "asc"
    : undefined;

  const rawGroupBy =
    src.groupBy === null ? null : typeof src.groupBy === "string" ? src.groupBy.trim() : undefined;
  const groupBy =
    rawGroupBy === null
      ? null
      : rawGroupBy && colKeySet.has(rawGroupBy) && !isRestricted(rawGroupBy)
        ? rawGroupBy
        : undefined;

  const sanitizedFilterGroup = src.filterGroup
    ? sanitizeFilterGroupForFls(
        src.filterGroup as DataGridSavedViewSnapshot["filterGroup"],
        filterKeySet,
        isRestricted,
      )
    : undefined;

  const pageSize =
    typeof src.pageSize === "number" && Number.isFinite(src.pageSize) && src.pageSize > 0
      ? Math.min(500, Math.round(src.pageSize))
      : undefined;

  return {
    schemaVersion: 1,
    name: name.slice(0, 80),
    ...(typeof src.searchQuery === "string" ? { searchQuery: src.searchQuery.slice(0, 200) } : {}),
    ...(sanitizedFilterGroup ? { filterGroup: sanitizedFilterGroup } : {}),
    ...(sortColumn ? { sortColumn, sortDirection } : {}),
    ...(groupBy !== undefined ? { groupBy } : {}),
    columnVisibility: reconciledLayout.columnVisibility,
    columnOrder: reconciledLayout.columnOrder,
    columnSizing: reconciledLayout.columnSizing,
    ...(reconciledLayout.columnPinning ? { columnPinning: reconciledLayout.columnPinning } : {}),
    density: reconciledLayout.density,
    ...(pageSize ? { pageSize } : {}),
    ...(reconciledLayout.viewMode ? { viewMode: reconciledLayout.viewMode } : {}),
  };
}

function readSavedViewsFromStorage(storageKey: string | null): unknown[] {
  if (!storageKey || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSavedViewsToStorage(
  storageKey: string | null,
  views: DataGridSavedViewSnapshot[],
): void {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(views));
  } catch {
    /* ignore storage quota or private-mode errors */
  }
}

export interface UseDataGridSavedViewsOptions<TItem = unknown> {
  tableId?: string;
  enabled?: boolean;
  authorizedColumns: DataGridColumn<TItem>[];
  authorizedFilterFields?: ReadonlyArray<DataGridFilterField>;
  isRestricted?: (fieldName: unknown) => boolean;
  tenantId?: string | null;
  userId?: string | null;
}

export function useDataGridSavedViews<TItem = unknown>({
  tableId,
  enabled = false,
  authorizedColumns,
  authorizedFilterFields = [],
  isRestricted = () => false,
  tenantId,
  userId,
}: UseDataGridSavedViewsOptions<TItem>) {
  const adminContext = useAdminContext();
  const storeUser = useAppStore((s) => s.user);

  const resolvedTenantId = tenantId ?? adminContext?.activeTenantId ?? storeUser?.tenantId ?? null;
  const resolvedUserId = userId ?? storeUser?.id ?? storeUser?.username ?? null;

  const storageKey = useMemo(
    () =>
      buildDataGridSavedViewsKey({
        tenantId: resolvedTenantId,
        userId: resolvedUserId,
        tableId,
        enabled,
      }),
    [resolvedTenantId, resolvedUserId, tableId, enabled],
  );

  const reconcileAll = useCallback(
    (rawList: unknown[]): DataGridSavedViewSnapshot[] => {
      const out: DataGridSavedViewSnapshot[] = [];
      const seenIds = new Set<string>();
      for (const entry of rawList) {
        const clean = reconcileSavedViewSnapshot(
          entry,
          authorizedColumns,
          authorizedFilterFields,
          isRestricted,
        );
        if (clean && !seenIds.has(clean.id)) {
          seenIds.add(clean.id);
          out.push(clean);
        }
      }
      return out.slice(0, MAX_SAVED_VIEWS_PER_TABLE);
    },
    [authorizedColumns, authorizedFilterFields, isRestricted],
  );

  const [rawSavedViews, setRawSavedViews] = useState<unknown[]>(() =>
    readSavedViewsFromStorage(storageKey),
  );
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [prevStorageKey, setPrevStorageKey] = useState(storageKey);
  const [persistSeq, setPersistSeq] = useState(0);
  const handledSeqRef = useRef(0);

  if (storageKey !== prevStorageKey) {
    setPrevStorageKey(storageKey);
    setRawSavedViews(readSavedViewsFromStorage(storageKey));
    setActiveViewId(null);
  }

  const savedViews = useMemo(() => reconcileAll(rawSavedViews), [rawSavedViews, reconcileAll]);

  useEffect(() => {
    if (persistSeq === handledSeqRef.current) return;
    handledSeqRef.current = persistSeq;
    writeSavedViewsToStorage(storageKey, savedViews);
  }, [persistSeq, savedViews, storageKey]);

  const saveView = useCallback(
    (
      draft: Omit<DataGridSavedViewSnapshot, "schemaVersion" | "id" | "createdAt"> & {
        id?: string;
      },
    ): DataGridSavedViewSnapshot | null => {
      const trimmedName = draft.name.trim();
      if (!trimmedName) return null;
      const generatedId =
        draft.id ?? `view-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      const candidate = reconcileSavedViewSnapshot(
        {
          ...draft,
          schemaVersion: 1,
          id: generatedId,
          name: trimmedName,
          createdAt: new Date().toISOString(),
        },
        authorizedColumns,
        authorizedFilterFields,
        isRestricted,
      );
      if (!candidate) return null;
      setRawSavedViews((prev) => {
        const reconciledPrev = reconcileAll(prev).filter((v) => v.id !== candidate.id);
        return [candidate, ...reconciledPrev].slice(0, MAX_SAVED_VIEWS_PER_TABLE);
      });
      setActiveViewId(candidate.id);
      setPersistSeq((s) => s + 1);
      return candidate;
    },
    [authorizedColumns, authorizedFilterFields, isRestricted, reconcileAll],
  );

  const deleteView = useCallback((viewId: string) => {
    setRawSavedViews((prev) =>
      prev.filter((entry) => {
        if (!entry || typeof entry !== "object") return false;
        return (entry as { id?: string }).id !== viewId;
      }),
    );
    setActiveViewId((prev) => (prev === viewId ? null : prev));
    setPersistSeq((s) => s + 1);
  }, []);

  return {
    storageKey,
    savedViews,
    activeViewId,
    setActiveViewId,
    saveView,
    deleteView,
  };
}
