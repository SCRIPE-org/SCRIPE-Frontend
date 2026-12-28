"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getActivePrincipalKey, persistedPrincipalKey } from "@core/common/active-principal";
import { useUserContext } from "@core/hooks/useUserContext";
import { useAppStore } from "@core/store/useAppStore";
import { clampColumnWidth } from "./dataGridUtils";
import type {
  DataGridColumn,
  DataGridColumnPin,
  DataGridDensity,
  DataGridPreferences,
} from "./types";

export const DATAGRID_PREFERENCES_PREFIX = "scripe:datagrid:v1";

/**
 * Normalizes raw density strings into the 3-step `DataGridDensity` contract
 * (`"compact" | "default" | "comfortable"`), mapping `"balanced" -> "default"`
 * and `"spacious" -> "comfortable"` safely.
 */
export function normalizeDataGridDensity(
  raw: unknown,
  fallback: DataGridDensity = "comfortable",
): DataGridDensity {
  if (raw === "compact" || raw === "default" || raw === "comfortable") {
    return raw;
  }
  if (raw === "balanced") return "default";
  if (raw === "spacious") return "comfortable";
  return fallback;
}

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
  /** In-memory query owner, independent of whether preference persistence is enabled. */
  readonly queryOwner?: string;
  storageKey: string | null;
  preferences: DataGridPreferences;
  setColumnVisibility: (
    updater: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>),
  ) => void;
  setColumnOrder: (updater: string[] | ((prev: string[]) => string[])) => void;
  setColumnSizing: (
    updater: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>),
  ) => void;
  setColumnPinning: (
    updater:
      | Record<string, DataGridColumnPin>
      | ((prev: Record<string, DataGridColumnPin>) => Record<string, DataGridColumnPin>),
  ) => void;
  applyColumnDraft: (draft: {
    columnVisibility: Record<string, boolean>;
    columnOrder: string[];
    columnPinning?: Record<string, DataGridColumnPin>;
    resetSizing?: boolean;
  }) => void;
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
  } = {},
): DataGridPreferences {
  const { columnVisibility, columnOrder } = buildDefaultColumnState(columns);
  return {
    columnVisibility,
    columnOrder,
    columnSizing: {},
    density: normalizeDataGridDensity(defaults.defaultDensity, "comfortable"),
    viewMode: defaults.defaultViewMode,
    summaryExpanded: defaults.defaultSummaryExpanded,
  };
}

function sanitizeColumnPinningMap<TItem>(
  rawPinning: unknown,
  columns: DataGridColumn<TItem>[],
): Record<string, DataGridColumnPin> | undefined {
  if (!rawPinning || typeof rawPinning !== "object" || Array.isArray(rawPinning)) {
    return undefined;
  }
  const source = rawPinning as Record<string, unknown>;
  const cleaned: Record<string, DataGridColumnPin> = {};
  let count = 0;
  for (const col of columns) {
    if (col.pinnable === false) continue;
    if (!Object.hasOwn(source, col.key)) continue;
    const candidate = source[col.key];
    if (candidate === "left" || candidate === "right" || candidate === "none") {
      cleaned[col.key] = candidate;
      count += 1;
    }
  }
  return count > 0 ? cleaned : undefined;
}

/**
 * Validates and reconciles raw stored preferences against live `columns`:
 * - Prunes stale column keys from visibility, order, sizing, and pinning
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
  } = {},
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
      if (typeof candidate === "string" && liveByKey.has(candidate) && !seenOrder.has(candidate)) {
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
          col.maxWidth,
        );
      }
    }
  }

  const columnPinning = sanitizeColumnPinningMap(source.columnPinning, columns);
  const density = normalizeDataGridDensity(source.density, base.density);

  const viewMode =
    typeof source.viewMode === "string" && source.viewMode.trim().length > 0
      ? source.viewMode
      : base.viewMode;

  const summaryExpanded =
    typeof source.summaryExpanded === "boolean" ? source.summaryExpanded : base.summaryExpanded;

  const result: DataGridPreferences = {
    columnVisibility,
    columnOrder,
    columnSizing,
    density,
    viewMode,
    summaryExpanded,
  };
  if (columnPinning) {
    result.columnPinning = columnPinning;
  }
  return result;
}

const ACTIVITY_TABLE = "user.apikeys.activity";
const RETAINED_ACTIVITY_TABLE = "admin.apikeys.activity";

function readPreferencesFromStorage(
  storageKey: string | null,
  fallbackKey: string | null,
): unknown {
  if (!storageKey || typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(storageKey) ??
      (fallbackKey ? window.localStorage.getItem(fallbackKey) : null);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writePreferencesToStorage(
  storageKey: string | null,
  prefs: DataGridPreferences | null,
): void {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(prefs));
  } catch {
    /* ignore storage quota or private-mode errors */
  }
}

function removePreferencesFromStorage(storageKey: string | null, fallbackKey: string | null): void {
  // Persist an explicit reset so a later mount cannot resurrect the retained layout.
  if (fallbackKey) return writePreferencesToStorage(storageKey, null);
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    /* ignore storage errors */
  }
}

/**
 * Persists per-tenant, per-user, per-table DataGrid column visibility, ordering,
 * column sizing, logical pinning, 3-step density, view mode, and summary strip state
 * safely across SSR and CSR.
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
  const userContext = useUserContext();
  const storeUser = useAppStore((s) => s.user);

  const resolvedTenantId = tenantId ?? userContext?.activeTenantId ?? storeUser?.tenantId ?? null;
  const resolvedUserId = userId ?? storeUser?.id ?? storeUser?.username ?? null;

  const table = tableId?.trim();
  const activityPrincipal = useAppStore((s) =>
    table === ACTIVITY_TABLE &&
    persistPreferences &&
    s.principalType === "user" &&
    !s.isAuthTransitioning
      ? persistedPrincipalKey(s)
      : null,
  );
  // Neither key contains a principal family. A customer account with the same
  // tenant and ID must not see or reset an operational user's layout.
  const ownsActivity =
    !!activityPrincipal &&
    activityPrincipal === getActivePrincipalKey() &&
    resolvedTenantId === userContext?.activeTenantId &&
    !!resolvedUserId &&
    resolvedUserId === storeUser?.id &&
    resolvedUserId.trim() === resolvedUserId &&
    !resolvedUserId.includes(":") &&
    resolvedUserId !== "anon";

  // Platform and drill-down sessions keep their current preferences. Recovery
  // additionally requires the user's own explicit, unambiguous tenant.
  const ownsRetainedActivity =
    ownsActivity &&
    !!resolvedTenantId &&
    resolvedTenantId === storeUser?.tenantId &&
    resolvedTenantId.trim() === resolvedTenantId &&
    !resolvedTenantId.includes(":") &&
    resolvedTenantId !== "default" &&
    resolvedTenantId !== "platform";

  const scope = { tenantId: resolvedTenantId, userId: resolvedUserId, persistPreferences };
  const storageKey =
    table === RETAINED_ACTIVITY_TABLE || (table === ACTIVITY_TABLE && !ownsActivity)
      ? null
      : buildDataGridPreferencesKey({ ...scope, tableId });
  const fallbackKey = ownsRetainedActivity
    ? buildDataGridPreferencesKey({ ...scope, tableId: RETAINED_ACTIVITY_TABLE })
    : null;

  const columnsSignature = useMemo(
    () =>
      columns
        .map(
          (c) =>
            `${c.key}:${c.defaultHidden ? "1" : "0"}:${c.locked ? "1" : "0"}:${c.pinnable === false ? "0" : "1"}`,
        )
        .join("|"),
    [columns],
  );

  const defaults = useMemo(
    () => ({ defaultDensity, defaultViewMode, defaultSummaryExpanded }),
    [defaultDensity, defaultViewMode, defaultSummaryExpanded],
  );

  const [preferences, setPreferences] = useState<DataGridPreferences>(() => {
    const stored = readPreferencesFromStorage(storageKey, fallbackKey);
    return reconcileDataGridPreferences(stored, columns, defaults);
  });

  const [owner, setOwner] = useState({ storageKey, fallbackKey });
  // Keep the owner object specific to this mount of the layout. Work scheduled by
  // a previous owner must also expire when switching away and back to the same key.
  const liveOwner = useRef<typeof owner | null>(owner);
  useLayoutEffect(() => {
    liveOwner.current = owner;
    return () => {
      liveOwner.current = null;
    };
  }, [owner]);
  const isCurrent = useCallback(() => {
    if (liveOwner.current !== owner) return false;
    if (table !== ACTIVITY_TABLE || !owner.storageKey) return true;
    const state = useAppStore.getState();
    return (
      !state.isAuthTransitioning &&
      persistedPrincipalKey(state) === activityPrincipal &&
      getActivePrincipalKey() === activityPrincipal
    );
  }, [owner, activityPrincipal, table]);
  const [prevColumnsSignature, setPrevColumnsSignature] = useState(columnsSignature);
  const [prevDefaultDensity, setPrevDefaultDensity] = useState(defaultDensity);
  const [hasStoredOverride, setHasStoredOverride] = useState<boolean>(
    () => readPreferencesFromStorage(storageKey, fallbackKey) !== null,
  );
  const [persistRequest, setPersistRequest] = useState<{
    action: "idle" | "write";
    seq: number;
  }>({ action: "idle", seq: 0 });
  const lastHandledSeqRef = useRef(0);

  if (storageKey !== owner.storageKey || fallbackKey !== owner.fallbackKey) {
    setOwner({ storageKey, fallbackKey });
    setPrevColumnsSignature(columnsSignature);
    setPrevDefaultDensity(defaultDensity);
    const stored = readPreferencesFromStorage(storageKey, fallbackKey);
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
        nextDefaults,
      ),
    );
  }

  useEffect(() => {
    if (persistRequest.seq === lastHandledSeqRef.current) return;
    lastHandledSeqRef.current = persistRequest.seq;
    if (persistRequest.action === "write" && isCurrent()) {
      writePreferencesToStorage(owner.storageKey, preferences);
    }
  }, [persistRequest, preferences, owner, isCurrent]);

  const setColumnVisibility = useCallback(
    (
      updater:
        | Record<string, boolean>
        | ((prev: Record<string, boolean>) => Record<string, boolean>),
    ) => {
      if (!isCurrent()) return;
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
    [columns, isCurrent],
  );

  const setColumnOrder = useCallback(
    (updater: string[] | ((prev: string[]) => string[])) => {
      if (!isCurrent()) return;
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) => {
        const rawNext = typeof updater === "function" ? updater(prev.columnOrder) : updater;
        const reconciled = reconcileDataGridPreferences(
          { ...prev, columnOrder: rawNext },
          columns,
          defaults,
        );
        return { ...prev, columnOrder: reconciled.columnOrder };
      });
    },
    [columns, defaults, isCurrent],
  );

  const setColumnSizing = useCallback(
    (
      updater: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>),
    ) => {
      if (!isCurrent()) return;
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) => {
        const rawNext = typeof updater === "function" ? updater(prev.columnSizing) : updater;
        const reconciled = reconcileDataGridPreferences(
          { ...prev, columnSizing: rawNext },
          columns,
          defaults,
        );
        return { ...prev, columnSizing: reconciled.columnSizing };
      });
    },
    [columns, defaults, isCurrent],
  );

  const setColumnPinning = useCallback(
    (
      updater:
        | Record<string, DataGridColumnPin>
        | ((prev: Record<string, DataGridColumnPin>) => Record<string, DataGridColumnPin>),
    ) => {
      if (!isCurrent()) return;
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) => {
        const current = prev.columnPinning ?? {};
        const rawNext = typeof updater === "function" ? updater(current) : updater;
        const sanitized = sanitizeColumnPinningMap(rawNext, columns);
        const nextPrefs: DataGridPreferences = { ...prev };
        if (sanitized) {
          nextPrefs.columnPinning = sanitized;
        } else {
          delete nextPrefs.columnPinning;
        }
        return nextPrefs;
      });
    },
    [columns, isCurrent],
  );

  const applyColumnDraft = useCallback(
    (draft: {
      columnVisibility: Record<string, boolean>;
      columnOrder: string[];
      columnPinning?: Record<string, DataGridColumnPin>;
      resetSizing?: boolean;
    }) => {
      if (!isCurrent()) return;
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) =>
        reconcileDataGridPreferences(
          {
            ...prev,
            columnVisibility: draft.columnVisibility,
            columnOrder: draft.columnOrder,
            columnPinning: draft.columnPinning,
            columnSizing: draft.resetSizing ? {} : prev.columnSizing,
          },
          columns,
          defaults,
        ),
      );
    },
    [columns, defaults, isCurrent],
  );

  const setDensity = useCallback(
    (density: DataGridDensity) => {
      if (!isCurrent()) return;
      const normalized = normalizeDataGridDensity(density, "comfortable");
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) =>
        prev.density === normalized ? prev : { ...prev, density: normalized },
      );
    },
    [isCurrent],
  );

  const setViewMode = useCallback(
    (viewMode: string | undefined) => {
      if (!isCurrent()) return;
      if (viewMode !== undefined) {
        setHasStoredOverride(true);
        setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      }
      setPreferences((prev) => {
        if (viewMode === undefined) {
          if (prev.viewMode === undefined) return prev;
          const next = { ...prev };
          delete next.viewMode;
          return next;
        }
        return prev.viewMode === viewMode ? prev : { ...prev, viewMode };
      });
    },
    [isCurrent],
  );

  const setSummaryExpanded = useCallback(
    (summaryExpanded: boolean | undefined) => {
      if (!isCurrent()) return;
      setHasStoredOverride(true);
      setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
      setPreferences((prev) =>
        prev.summaryExpanded === summaryExpanded ? prev : { ...prev, summaryExpanded },
      );
    },
    [isCurrent],
  );

  const resetColumns = useCallback(() => {
    if (!isCurrent()) return;
    const { columnVisibility, columnOrder } = buildDefaultColumnState(columns);
    setPersistRequest((prev) => ({ action: "write", seq: prev.seq + 1 }));
    setPreferences((prev) => {
      const next: DataGridPreferences = {
        ...prev,
        columnVisibility,
        columnOrder,
        columnSizing: {},
      };
      delete next.columnPinning;
      return next;
    });
  }, [columns, isCurrent]);

  const resetPreferences = useCallback(() => {
    if (!isCurrent()) return;
    setHasStoredOverride(false);
    setPersistRequest((prev) => ({ action: "idle", seq: prev.seq }));
    removePreferencesFromStorage(storageKey, fallbackKey);
    setPreferences(buildDefaultDataGridPreferences(columns, defaults));
  }, [columns, defaults, storageKey, fallbackKey, isCurrent]);

  return {
    queryOwner: JSON.stringify([resolvedTenantId, resolvedUserId]),
    storageKey,
    preferences,
    setColumnVisibility,
    setColumnOrder,
    setColumnSizing,
    setColumnPinning,
    applyColumnDraft,
    setDensity,
    setViewMode,
    setSummaryExpanded,
    resetColumns,
    resetPreferences,
  };
}
