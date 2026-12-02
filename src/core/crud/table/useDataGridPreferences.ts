"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useAppStore } from "@core/store/useAppStore";
import { clampColumnWidth } from "./dataGridUtils";
import type { DataGridColumn, DataGridDensity, DataGridPreferences } from "./types";

export const DATAGRID_PREFERENCES_PREFIX = "scripe:datagrid:v1";

export interface UseDataGridPreferencesOptions<TItem = unknown> {
  tableId?: string;
  columns: DataGridColumn<TItem>[];
  persistPreferences?: boolean;
  tenantId?: string | null;
  userId?: string | null;
  defaultDensity?: DataGridDensity;
  defaultViewMode?: string;
  defaultSummaryExpanded?: boolean;
}

export interface UseDataGridPreferencesResult {
  storageKey: string | null;
  preferences: DataGridPreferences;
  setColumnVisibility: (
    updater:
      | Record<string, boolean>
      | ((prev: Record<string, boolean>) => Record<string, boolean>)
  ) => void;
  setColumnOrder: (updater: string[] | ((prev: string[]) => string[])) => void;
  setColumnSizing: (
    updater:
      | Record<string, number>
      | ((prev: Record<string, number>) => Record<string, number>)
  ) => void;
  setDensity: (density: DataGridDensity) => void;
  setViewMode: (viewMode: string | undefined) => void;
  setSummaryExpanded: (expanded: boolean | undefined) => void;
  resetColumns: () => void;
  resetPreferences: () => void;
}

/**
 * Builds the scoped localStorage key for DataGrid preferences.
 */
export function buildDataGridPreferencesKey(params: {
  tenantId?: string | null;
  userId?: string | null;
  tableId?: string;
  persistPreferences?: boolean;
}): string | null {
  const { tenantId, userId, tableId, persistPreferences = true } = params;
  if (!tableId || persistPreferences === false) return null;
  const safeTenant = tenantId?.trim() || "default";
  const safeUser = userId?.trim() || "anon";
  return `${DATAGRID_PREFERENCES_PREFIX}:${safeTenant}:${safeUser}:${tableId.trim()}`;
}

function buildDefaultColumnState<TItem>(columns: DataGridColumn<TItem>[]): {
  columnVisibility: Record<string, boolean>;
  columnOrder: string[];
} {
  const columnVisibility: Record<string, boolean> = {};
  const columnOrder: string[] = [];
  for (const col of columns) {
    columnOrder.push(col.key);
    columnVisibility[col.key] = col.locked ? true : !col.defaultHidden;
  }
  return { columnVisibility, columnOrder };
}

/**
 * Produces baseline uncustomized preferences for the given `columns` and defaults.
 */
export function buildDefaultDataGridPreferences<TItem>(
  columns: DataGridColumn<TItem>[],
  defaults: {
    defaultDensity?: DataGridDensity;
    defaultViewMode?: string;
    defaultSummaryExpanded?: boolean;
  } = {}
): DataGridPreferences {
  const { columnVisibility, columnOrder } = buildDefaultColumnState(columns);
  return {
    columnVisibility,
    columnOrder,
    columnSizing: {},
    density: defaults.defaultDensity ?? "comfortable",
    viewMode: defaults.defaultViewMode,
    summaryExpanded: defaults.defaultSummaryExpanded,
  };
}

/**
 * Validates and reconciles raw stored preferences against live `columns`:
 * - Prunes stale column keys from visibility, order, and sizing
 * - Enforces `locked: true` columns visible
 * - Merges newly added columns while honoring `defaultHidden`
 */
export function reconcileDataGridPreferences<TItem>(
  raw: unknown,
  columns: DataGridColumn<TItem>[],
  defaults: {
    defaultDensity?: DataGridDensity;
    defaultViewMode?: string;
    defaultSummaryExpanded?: boolean;
  } = {}
): DataGridPreferences {
  const base = buildDefaultDataGridPreferences(columns, defaults);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return base;
  }
  const source = raw as Record<string, unknown>;
  const liveByKey = new Map<string, DataGridColumn<TItem>>();
  for (const col of columns) {
    if (!liveByKey.has(col.key)) {
      liveByKey.set(col.key, col);
    }
  }

  const columnVisibility: Record<string, boolean> = {};
  const rawVis =
    source.columnVisibility &&
    typeof source.columnVisibility === "object" &&
    !Array.isArray(source.columnVisibility)
      ? (source.columnVisibility as Record<string, unknown>)
      : null;

  for (const col of columns) {
    if (col.locked) {
      columnVisibility[col.key] = true;
    } else if (rawVis && Object.hasOwn(rawVis, col.key) && typeof rawVis[col.key] === "boolean") {
      columnVisibility[col.key] = rawVis[col.key] as boolean;
    } else {
      columnVisibility[col.key] = !col.defaultHidden;
    }
  }

  const columnOrder: string[] = [];
  const seenOrder = new Set<string>();
  if (Array.isArray(source.columnOrder)) {
    for (const candidate of source.columnOrder) {
      if (
        typeof candidate === "string" &&
        liveByKey.has(candidate) &&
        !seenOrder.has(candidate)
      ) {
        columnOrder.push(candidate);
        seenOrder.add(candidate);
      }
    }
  }
  for (const col of columns) {
    if (!seenOrder.has(col.key)) {
      columnOrder.push(col.key);
      seenOrder.add(col.key);
    }
  }

  const columnSizing: Record<string, number> = {};
  const rawSizing =
    source.columnSizing &&
    typeof source.columnSizing === "object" &&
    !Array.isArray(source.columnSizing)
      ? (source.columnSizing as Record<string, unknown>)
      : null;
  if (rawSizing) {
    for (const col of columns) {
      if (
        Object.hasOwn(rawSizing, col.key) &&
        typeof rawSizing[col.key] === "number" &&
        Number.isFinite(rawSizing[col.key]) &&
        (rawSizing[col.key] as number) > 0
      ) {
        columnSizing[col.key] = clampColumnWidth(
          rawSizing[col.key] as number,
          col.minWidth,
          col.maxWidth
        );
      }
    }
  }

  const density: DataGridDensity =
    source.density === "compact" || source.density === "comfortable"
      ? source.density
      : base.density;

  const viewMode =
    typeof source.viewMode === "string" && source.viewMode.trim().length > 0
      ? source.viewMode
      : base.viewMode;

  const summaryExpanded =
    typeof source.summaryExpanded === "boolean"
      ? source.summaryExpanded
      : base.summaryExpanded;

  return {
    columnVisibility,
    columnOrder,
    columnSizing,
    density,
    viewMode,
    summaryExpanded,
  };
}

function readPreferencesFromStorage(storageKey: string | null): unknown {
  if (!storageKey || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writePreferencesToStorage(storageKey: string | null, prefs: DataGridPreferences): void {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(prefs));
  } catch {
    /* ignore storage quota or private-mode errors */
  }
}

function removePreferencesFromStorage(storageKey: string | null): void {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    /* ignore storage errors */
  }
}

/**
 * Persists per-tenant, per-user, per-table DataGrid column visibility, ordering,
 * column sizing, density, view mode, and summary strip state safely across SSR and CSR.
 */
export function useDataGridPreferences<TItem = unknown>({
  tableId,
  columns,
  persistPreferences = true,
  tenantId,
  userId,
  defaultDensity = "comfortable",
  defaultViewMode,
  defaultSummaryExpanded,
}: UseDataGridPreferencesOptions<TItem>): UseDataGridPreferencesResult {
  const adminContext = useAdminContext();
  const storeUser = useAppStore((s) => s.user);

  const resolvedTenantId = tenantId ?? adminContext?.activeTenantId ?? storeUser?.tenantId ?? null;
  const resolvedUserId = userId ?? storeUser?.id ?? storeUser?.username ?? null;

  const storageKey = useMemo(
    () =>
      buildDataGridPreferencesKey({
        tenantId: resolvedTenantId,
        userId: resolvedUserId,
        tableId,
        persistPreferences,
      }),
    [resolvedTenantId, resolvedUserId, tableId, persistPreferences]
  );

  const columnsSignature = useMemo(
    () =>
      columns
        .map((c) => `${c.key}:${c.defaultHidden ? "1" : "0"}:${c.locked ? "1" : "0"}`)
        .join("|"),
    [columns]
  );

  const defaults = useMemo(
    () => ({ defaultDensity, defaultViewMode, defaultSummaryExpanded }),
    [defaultDensity, defaultViewMode, defaultSummaryExpanded]
  );

  const [preferences, setPreferences] = useState<DataGridPreferences>(() => {
    const stored = readPreferencesFromStorage(storageKey);
    return reconcileDataGridPreferences(stored, columns, defaults);
  });

  const [prevStorageKey, setPrevStorageKey] = useState(storageKey);
  const [prevColumnsSignature, setPrevColumnsSignature] = useState(columnsSignature);
  const [prevDefaultDensity, setPrevDefaultDensity] = useState(defaultDensity);
  const [hasStoredOverride, setHasStoredOverride] = useState<boolean>(
    () => readPreferencesFromStorage(storageKey) !== null
  );
  const [persistRequest, setPersistRequest] = useState<{
    action: "idle" | "write" | "remove";
    seq: number;
  }>({ action: "idle", seq: 0 });
  const lastHandledSeqRef = useRef(0);

  if (storageKey !== prevStorageKey) {
    setPrevStorageKey(storageKey);
    setPrevColumnsSignature(columnsSignature);
    setPrevDefaultDensity(defaultDensity);
    const stored = readPreferencesFromStorage(storageKey);
    setHasStoredOverride(stored !== null);
    setPersistRequest((prev) => ({ action: "idle", seq: prev.seq }));
    setPreferences(reconcileDataGridPreferences(stored, columns, defaults));
  } else if (columnsSignature !== prevColumnsSignature || defaultDensity !== prevDefaultDensity) {
    setPrevColumnsSignature(columnsSignature);
    setPrevDefaultDensity(defaultDensity);
    const nextDensity =
      !hasStoredOverride && defaultDensity !== prevDefaultDensity
        ? defaultDensity
        : preferences.density;
    const nextDefaults = {
      defaultDensity: nextDensity,
      defaultViewMode,
      defaultSummaryExpanded,
    };
    setPreferences((prev) =>
      reconcileDataGridPreferences(
        {
          ...prev,
          density:
            !hasStoredOverride && defaultDensity !== prevDefaultDensity
              ? defaultDensity
              : prev.density,
        },
        columns,
        nextDefaults
      )
    );
  }

  useEffect(() => {
    if (persistRequest.seq === lastHandledSeqRef.current) return;
    lastHandledSeqRef.current = persistRequest.seq;
    if (persistRequest.action === "write") {
      writePreferencesToStorage(storageKey, preferences);
    } else if (persistRequest.action === "remove") {
      removePreferencesFromStorage(storageKey);
    }
  }, [persistRequest, preferences, storageKey]);

  const setColumnVisibility = useCallback(
    (
      updater:
        | Record<string, boolean>
        | ((prev: Record<string, boolean>) => Record<string, boolean>)
    ) => {
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) => {
        const rawNext = typeof updater === "function" ? updater(prev.columnVisibility) : updater;
        const normalized: Record<string, boolean> = {};
        for (const col of columns) {
          if (col.locked) {
            normalized[col.key] = true;
          } else if (Object.hasOwn(rawNext, col.key)) {
            normalized[col.key] = rawNext[col.key] !== false;
          } else {
            normalized[col.key] = true;
          }
        }
        return { ...prev, columnVisibility: normalized };
      });
    },
    [columns]
  );

  const setColumnOrder = useCallback(
    (updater: string[] | ((prev: string[]) => string[])) => {
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) => {
        const rawNext = typeof updater === "function" ? updater(prev.columnOrder) : updater;
        const reconciled = reconcileDataGridPreferences(
          { ...prev, columnOrder: rawNext },
          columns,
          defaults
        );
        return { ...prev, columnOrder: reconciled.columnOrder };
      });
    },
    [columns, defaults]
  );

  const setColumnSizing = useCallback(
    (
      updater:
        | Record<string, number>
        | ((prev: Record<string, number>) => Record<string, number>)
    ) => {
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) => {
        const rawNext = typeof updater === "function" ? updater(prev.columnSizing) : updater;
        const reconciled = reconcileDataGridPreferences(
          { ...prev, columnSizing: rawNext },
          columns,
          defaults
        );
        return { ...prev, columnSizing: reconciled.columnSizing };
      });
    },
    [columns, defaults]
  );

  const setDensity = useCallback((density: DataGridDensity) => {
    setHasStoredOverride(true);
    setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
    setPreferences((prev) => (prev.density === density ? prev : { ...prev, density }));
  }, []);

  const setViewMode = useCallback((viewMode: string | undefined) => {
    setHasStoredOverride(true);
    setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
    setPreferences((prev) => (prev.viewMode === viewMode ? prev : { ...prev, viewMode }));
  }, []);

  const setSummaryExpanded = useCallback((summaryExpanded: boolean | undefined) => {
    setHasStoredOverride(true);
    setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
    setPreferences((prev) =>
      prev.summaryExpanded === summaryExpanded ? prev : { ...prev, summaryExpanded }
    );
  }, []);

  const resetColumns = useCallback(() => {
    const { columnVisibility, columnOrder } = buildDefaultColumnState(columns);
    setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
    setPreferences((prev) => ({
      ...prev,
      columnVisibility,
      columnOrder,
      columnSizing: {},
    }));
  }, [columns]);

  const resetPreferences = useCallback(() => {
    setHasStoredOverride(false);
    setPersistRequest((prev) => ({ action: "remove", seq: prev.seq + 1 }));
    removePreferencesFromStorage(storageKey);
    setPreferences(buildDefaultDataGridPreferences(columns, defaults));
  }, [columns, defaults, storageKey]);

  return {
    storageKey,
    preferences,
    setColumnVisibility,
    setColumnOrder,
    setColumnSizing,
    setDensity,
    setViewMode,
    setSummaryExpanded,
    resetColumns,
    resetPreferences,
  };
}
