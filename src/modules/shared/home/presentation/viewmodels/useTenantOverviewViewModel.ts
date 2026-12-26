"use client";

import { useMemo, useCallback, useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission, usePermissions } from "@core/hooks/use-permission";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useQueryUiState } from "@core/query/useQueryUiState";
import type { QueryUiStateSource, ResolvedQueryUiState } from "@core/query/queryUiStateTypes";
import {
  getTenantOverviewLayout,
  getTenantRepository,
  updateTenantOverviewLayout,
} from "@core/services/module-bridges";
import { SYSTEM_PERMISSIONS, type PermissionCode } from "@core/common/types/permissions";
import type { TenantOverviewLayoutDto } from "@core/common/types/tenant-settings.types";
import { useOverviewViewModel } from "./useOverviewViewModel";
import { usePresentationMode } from "./usePresentationMode";
import { buildTenantOverviewLiveData } from "./tenantOverviewMapper";
import {
  DEFAULT_TENANT_OVERVIEW_LAYOUT,
  getWidgetDefinition,
  isWidgetEligible,
  sanitizeOverviewWidgetsForApi,
  type WidgetAccessContext,
} from "../components/tenant-command-center/tenantWidgetRegistry";
import type { TenantOverviewLayout } from "../components/tenant-command-center/tenantCustomizationTypes";

export type TenantOverviewLayoutProvenance = "server" | "offline-cache" | "default";

interface CachedLayoutReadResult {
  layout: TenantOverviewLayout;
  provenance: "offline-cache" | "default";
}

const OVERVIEW_LAYOUT_CACHE_PREFIX = "scr_tenant_overview_layout_";
const LOCAL_SETTINGS_REQUIRED_ERROR = "Tenant.LocalSettingsRequired";
const CONCURRENCY_CONFLICT_ERRORS = new Set(["ENTITY_CONCURRENCY_CONFLICT", "ConcurrencyConflict"]);

const extractTenantOverviewScope = (key: readonly unknown[]): unknown =>
  Array.isArray(key) && key.length >= 3 ? key[2] : undefined;

interface PartialQueryResult<TData, TError> {
  status?: "pending" | "error" | "success";
  fetchStatus?: "fetching" | "paused" | "idle";
  data: TData | undefined;
  error?: TError | null;
  isLoading?: boolean;
  isFetching?: boolean;
  isRefetching?: boolean;
  isPlaceholderData?: boolean;
  isStale?: boolean;
  dataUpdatedAt?: number;
  errorUpdatedAt?: number;
}

function toQueryUiStateSource<TData, TError = unknown>(
  query: PartialQueryResult<TData, TError>,
  queryKey: readonly unknown[],
): QueryUiStateSource<TData, TError> {
  const inferredStatus =
    query.status ?? (query.error ? "error" : query.isLoading ? "pending" : "success");
  const inferredFetchStatus =
    query.fetchStatus ?? (query.isFetching || query.isRefetching ? "fetching" : "idle");

  return {
    status: inferredStatus,
    fetchStatus: inferredFetchStatus,
    data: query.data,
    error: (query.error ?? null) as TError | null,
    isFetching: query.isFetching ?? query.isRefetching ?? inferredFetchStatus === "fetching",
    isPlaceholderData: query.isPlaceholderData,
    isStale: query.isStale,
    dataUpdatedAt: query.dataUpdatedAt,
    errorUpdatedAt: query.errorUpdatedAt,
    queryKey,
  };
}

function getLayoutCacheKey(tenantId: string | null | undefined): string | null {
  return tenantId ? `${OVERVIEW_LAYOUT_CACHE_PREFIX}${tenantId}` : null;
}

function readCachedTenantOverviewLayout(
  tenantId: string | null | undefined,
): CachedLayoutReadResult {
  if (typeof window === "undefined") {
    return { layout: DEFAULT_TENANT_OVERVIEW_LAYOUT, provenance: "default" };
  }
  const cacheKey = getLayoutCacheKey(tenantId);
  if (!cacheKey) {
    return { layout: DEFAULT_TENANT_OVERVIEW_LAYOUT, provenance: "default" };
  }

  try {
    const cached = localStorage.getItem(cacheKey);
    if (!cached) {
      return { layout: DEFAULT_TENANT_OVERVIEW_LAYOUT, provenance: "default" };
    }

    const parsed = JSON.parse(cached) as { widgets?: unknown };
    if (Array.isArray(parsed?.widgets) && parsed.widgets.length > 0) {
      const sanitized = sanitizeOverviewWidgetsForApi(
        parsed.widgets as Parameters<typeof sanitizeOverviewWidgetsForApi>[0],
      );
      if (sanitized.length > 0) {
        return { layout: { version: 1, widgets: sanitized }, provenance: "offline-cache" };
      }
    }
  } catch {
    // Ignore storage access errors (SecurityError) and malformed browser cache
  }

  return { layout: DEFAULT_TENANT_OVERVIEW_LAYOUT, provenance: "default" };
}

function writeCachedTenantOverviewLayout(
  tenantId: string | null | undefined,
  layout: TenantOverviewLayout | null,
): void {
  if (typeof window === "undefined") return;
  const cacheKey = getLayoutCacheKey(tenantId);
  if (!cacheKey) return;

  try {
    if (layout && layout.widgets.length > 0) {
      localStorage.setItem(cacheKey, JSON.stringify(layout));
    } else {
      localStorage.removeItem(cacheKey);
    }
  } catch {
    // Ignore QuotaExceededError / SecurityError so server-confirmed saves never fail falsely
  }
}

function extractApiErrorInfo(err: unknown): { status?: number; code?: string; message: string } {
  if (!err || typeof err !== "object") {
    return { message: "" };
  }
  const record = err as {
    status?: number;
    code?: string;
    message?: string;
    details?: Record<string, unknown> | null;
  };
  const details = record.details && typeof record.details === "object" ? record.details : null;
  const status =
    typeof record.status === "number"
      ? record.status
      : typeof details?.statusCode === "number"
        ? details.statusCode
        : typeof details?.status === "number"
          ? details.status
          : undefined;
  const code =
    (typeof details?.errorCode === "string" && details.errorCode) ||
    (typeof details?.error === "string" && details.error) ||
    (typeof details?.code === "string" && details.code) ||
    (typeof record.code === "string" && record.code) ||
    undefined;

  return {
    status,
    code,
    message: typeof record.message === "string" ? record.message : "",
  };
}

export function useTenantOverviewViewModel() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const contextTenantId = useCurrentTenantId();
  const { activeTenantId: adminTenantId, activeTenantName, isImpersonating } = useAdminContext();
  const tenantId = contextTenantId || adminTenantId;
  const { isPresentationMode, togglePresentationMode } = usePresentationMode();

  const { has: can } = usePermissions();
  const workspaceGroups = useNavigationStore((s) => s.workspaceGroups);
  const isModuleEnabled = useCallback(
    (moduleKey: string): boolean => {
      const normalized = moduleKey.trim().toLowerCase();
      if (!normalized) return false;
      return workspaceGroups.some(
        (group) => !group.isLocked && group.workspaceKey.trim().toLowerCase() === normalized,
      );
    },
    [workspaceGroups],
  );
  const widgetAccess = useMemo<WidgetAccessContext>(
    () => ({
      hasPermission: (permission: PermissionCode) => can(permission),
      isModuleEnabled,
    }),
    [can, isModuleEnabled],
  );
  const hasDashboardPermission = can("dashboard.view");
  const hasTenantViewPermission =
    can("tenants.view_self") || can("tenants.view_details") || can("tenants.view");
  const hasTenantSettingsViewPermission = can(SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW);
  const canUpdateCustomization = usePermission(SYSTEM_PERMISSIONS.TENANT_SETTINGS_UPDATE);
  // Both GET (for live rowVersion) and PUT require `tenant_settings.view` + `tenant_settings.update` without impersonation
  const canCustomize =
    hasTenantSettingsViewPermission && canUpdateCustomization && !isImpersonating;

  const overviewVm = useOverviewViewModel(hasDashboardPermission);

  const statsQueryKey = useMemo(() => ["tenant", "overview-stats", tenantId] as const, [tenantId]);
  const detailsQueryKey = useMemo(
    () => ["tenant", "overview-details", tenantId] as const,
    [tenantId],
  );
  const layoutQueryKey = useMemo(
    () => ["tenant", "overview-layout", tenantId] as const,
    [tenantId],
  );
  const isStatsEnabled = !!tenantId && (hasDashboardPermission || can("tenants.view_details"));
  const isDetailsEnabled = !!tenantId && hasTenantViewPermission;
  const isLayoutEnabled = !!tenantId && hasTenantSettingsViewPermission;

  // Fetch Tenant Stats from Identity API
  const statsQuery = useQuery({
    queryKey: statsQueryKey,
    queryFn: async () => (await getTenantRepository()).getStats(tenantId!),
    enabled: isStatsEnabled,
    staleTime: 60 * 1000,
    retry: 1,
  });

  // Fetch Tenant Profile Details
  const detailsQuery = useQuery({
    queryKey: detailsQueryKey,
    queryFn: async () => (await getTenantRepository()).getById(tenantId!),
    enabled: isDetailsEnabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Fetch governed overview layout from dedicated server endpoint (decoupled from tenant display defaults)
  const overviewLayoutQuery = useQuery({
    queryKey: layoutQueryKey,
    queryFn: () => getTenantOverviewLayout(),
    enabled: isLayoutEnabled,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const overviewScopeKey = tenantId ?? "system";
  const summaryQueryKey = useMemo(
    () => ["overview", "summary", overviewScopeKey] as const,
    [overviewScopeKey],
  );
  const recentActivityQueryKey = useMemo(
    () => ["overview", "recent-activity", overviewScopeKey] as const,
    [overviewScopeKey],
  );
  const loginActivityQueryKey = useMemo(
    () => ["overview", "login-activity", overviewScopeKey, 14] as const,
    [overviewScopeKey],
  );

  const statsUiState = useQueryUiState(toQueryUiStateSource(statsQuery, statsQueryKey), {
    enabled: isStatsEnabled,
    isContextReady: tenantId !== undefined,
    scopeKey: tenantId,
    queryKey: statsQueryKey,
    extractScopeKey: extractTenantOverviewScope,
    requireScopeProvenance: true,
  });
  const detailsUiState = useQueryUiState(toQueryUiStateSource(detailsQuery, detailsQueryKey), {
    enabled: isDetailsEnabled,
    isContextReady: tenantId !== undefined,
    scopeKey: tenantId,
    queryKey: detailsQueryKey,
    extractScopeKey: extractTenantOverviewScope,
    requireScopeProvenance: true,
  });
  const overviewLayoutUiState = useQueryUiState(
    toQueryUiStateSource(overviewLayoutQuery, layoutQueryKey),
    {
      enabled: isLayoutEnabled,
      isContextReady: tenantId !== undefined,
      scopeKey: tenantId,
      queryKey: layoutQueryKey,
      extractScopeKey: extractTenantOverviewScope,
      requireScopeProvenance: true,
      allowOfflineCache: true,
      isEmpty: () => false,
    },
  );
  const summaryUiState = useQueryUiState(
    toQueryUiStateSource(overviewVm.summary, summaryQueryKey),
    {
      enabled: hasDashboardPermission,
      scopeKey: overviewScopeKey,
      queryKey: summaryQueryKey,
      extractScopeKey: extractTenantOverviewScope,
      requireScopeProvenance: true,
    },
  );
  const recentActivityUiState = useQueryUiState(
    toQueryUiStateSource(overviewVm.recentActivity, recentActivityQueryKey),
    {
      enabled: hasDashboardPermission,
      scopeKey: overviewScopeKey,
      queryKey: recentActivityQueryKey,
      extractScopeKey: extractTenantOverviewScope,
      requireScopeProvenance: true,
    },
  );
  const loginActivityUiState = useQueryUiState(
    toQueryUiStateSource(overviewVm.loginActivity, loginActivityQueryKey),
    {
      enabled: hasDashboardPermission,
      scopeKey: overviewScopeKey,
      queryKey: loginActivityQueryKey,
      extractScopeKey: extractTenantOverviewScope,
      requireScopeProvenance: true,
    },
  );

  const refetchAll = useCallback(() => {
    overviewVm.refetchAll();
    if (tenantId) {
      statsQuery.refetch();
      detailsQuery.refetch();
      if (hasTenantSettingsViewPermission) {
        overviewLayoutQuery.refetch();
      }
    }
  }, [
    overviewVm,
    tenantId,
    statsQuery,
    detailsQuery,
    overviewLayoutQuery,
    hasTenantSettingsViewPermission,
  ]);

  const summaryData = summaryUiState.safeData;
  const statsData = statsUiState.safeData;
  const detailsData = detailsUiState.safeData;
  const recentActivityData = recentActivityUiState.safeData;
  const safeLoginActivity = loginActivityUiState.safeData;

  const liveData = useMemo(() => {
    return buildTenantOverviewLiveData({
      summary: summaryData,
      stats: statsData,
      details: detailsData,
      recentActivity: recentActivityData,
      activeTenantName,
      t,
    });
  }, [activeTenantName, detailsData, recentActivityData, summaryData, statsData, t]);

  // ══════════════════════════════════════════════════════════
  // Dashboard Workspace Layout & Customization State
  // ══════════════════════════════════════════════════════════

  const initialCachedLayout = useMemo(
    () =>
      hasTenantSettingsViewPermission
        ? readCachedTenantOverviewLayout(tenantId)
        : { layout: DEFAULT_TENANT_OVERVIEW_LAYOUT, provenance: "default" as const },
    // Initial snapshot read only; tenant/permission transitions reset via effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [layout, setLayout] = useState<TenantOverviewLayout>(initialCachedLayout.layout);
  const [layoutProvenance, setLayoutProvenance] = useState<TenantOverviewLayoutProvenance>(
    initialCachedLayout.provenance,
  );
  const [isEditing, setIsEditing] = useState(false);
  const [draftLayout, setDraftLayout] = useState<TenantOverviewLayout>(initialCachedLayout.layout);
  const [isSavingLayout, setIsSavingLayout] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [localSettingsRequired, setLocalSettingsRequired] = useState(false);

  const rowVersionRef = useRef<string | null>(null);
  const isEditingRef = useRef(false);
  const previousTenantIdRef = useRef(tenantId);
  const previousHasViewRef = useRef(hasTenantSettingsViewPermission);

  useEffect(() => {
    isEditingRef.current = isEditing;
  }, [isEditing]);

  // Reset tenant-scoped cache & concurrency state when active tenant or view permission changes
  useEffect(() => {
    if (
      previousTenantIdRef.current === tenantId &&
      previousHasViewRef.current === hasTenantSettingsViewPermission
    ) {
      return;
    }
    previousTenantIdRef.current = tenantId;
    previousHasViewRef.current = hasTenantSettingsViewPermission;
    rowVersionRef.current = null;
    const nextCached = hasTenantSettingsViewPermission
      ? readCachedTenantOverviewLayout(tenantId)
      : { layout: DEFAULT_TENANT_OVERVIEW_LAYOUT, provenance: "default" as const };
    queueMicrotask(() => {
      setLayout(nextCached.layout);
      setLayoutProvenance(nextCached.provenance);
      setDraftLayout(nextCached.layout);
      setIsEditing(false);
      setIsLibraryOpen(false);
      setLocalSettingsRequired(false);
    });
  }, [tenantId, hasTenantSettingsViewPermission]);

  // Teardown edit mode & widget library immediately on live impersonation start or role downgrade
  useEffect(() => {
    if (canCustomize || (!isEditing && !isLibraryOpen)) return;
    queueMicrotask(() => {
      setDraftLayout(layout);
      setIsEditing(false);
      setIsLibraryOpen(false);
      setLocalSettingsRequired(false);
    });
  }, [canCustomize, isEditing, isLibraryOpen, layout]);

  const applyServerLayoutSnapshot = useCallback(
    (snapshot: TenantOverviewLayoutDto, preserveDraft = false) => {
      rowVersionRef.current = snapshot.rowVersion ?? null;
      const sanitized = sanitizeOverviewWidgetsForApi(snapshot.widgets ?? []);
      const nextLayout: TenantOverviewLayout =
        sanitized.length > 0 ? { version: 1, widgets: sanitized } : DEFAULT_TENANT_OVERVIEW_LAYOUT;
      setLayout(nextLayout);
      setLayoutProvenance("server");
      if (!preserveDraft) {
        setDraftLayout(nextLayout);
      }
      writeCachedTenantOverviewLayout(tenantId, sanitized.length > 0 ? nextLayout : null);
    },
    [tenantId],
  );

  // Hydrate server layout and live RowVersion strictly from scope-fenced safeData
  useEffect(() => {
    const snapshot = overviewLayoutUiState.safeData;
    if (!hasTenantSettingsViewPermission || !snapshot) return;
    rowVersionRef.current = snapshot.rowVersion ?? null;
    queueMicrotask(() => {
      applyServerLayoutSnapshot(snapshot, isEditingRef.current);
    });
  }, [hasTenantSettingsViewPermission, overviewLayoutUiState.safeData, applyServerLayoutSnapshot]);

  const enterEditMode = useCallback(() => {
    if (!canCustomize) return;
    setDraftLayout(layout);
    setIsEditing(true);
  }, [canCustomize, layout]);

  const cancelEditMode = useCallback(() => {
    setDraftLayout(layout);
    setIsEditing(false);
    setLocalSettingsRequired(false);
  }, [layout]);

  const hasUnsavedChanges = useMemo(() => {
    return JSON.stringify(draftLayout) !== JSON.stringify(layout);
  }, [draftLayout, layout]);

  const updateDraftLayout = useCallback((newLayout: TenantOverviewLayout) => {
    setDraftLayout(newLayout);
  }, []);

  const handleLayoutWriteError = useCallback(
    async (err: unknown, mode: "save" | "restore") => {
      const { status, code, message } = extractApiErrorInfo(err);

      if (status === 409 && code === LOCAL_SETTINGS_REQUIRED_ERROR) {
        setLocalSettingsRequired(true);
        toastError({
          title:
            t("tenantCommandCenter.customization.localSettingsRequiredTitle") ||
            "Local Settings Required",
          description:
            t("tenantCommandCenter.customization.localSettingsRequiredDesc") ||
            "This sub-tenant inherits settings from its parent organization. An authorized administrator must initialize local tenant settings via a security policy update before saving a custom overview layout.",
        });
        return;
      }

      if (status === 409 && ((code && CONCURRENCY_CONFLICT_ERRORS.has(code)) || !code)) {
        const refreshed = await overviewLayoutQuery.refetch();
        if (refreshed?.data) {
          applyServerLayoutSnapshot(refreshed.data, true);
        }
        toastError({
          title:
            t("tenantCommandCenter.customization.concurrencyConflictTitle") ||
            "Layout Modified Elsewhere",
          description:
            t("tenantCommandCenter.customization.concurrencyConflictDesc") ||
            "Another session updated this overview layout. The latest server version has been loaded—review your changes and save again.",
        });
        return;
      }

      if (mode === "save") {
        toastError({
          title:
            t("tenantCommandCenter.customization.saveFailed") || "Failed to save dashboard layout",
          description: message || "An unexpected error occurred while saving.",
        });
      } else {
        toastError({
          title:
            t("tenantCommandCenter.customization.restoreFailed") ||
            "Failed to restore default layout",
          description: message,
        });
      }
    },
    [applyServerLayoutSnapshot, overviewLayoutQuery, t, toastError],
  );

  const snapshotRowVersion = overviewLayoutQuery.data?.rowVersion ?? null;

  const resolveCurrentRowVersion = useCallback(async (): Promise<string | null> => {
    const cachedVersion = rowVersionRef.current ?? snapshotRowVersion;
    if (cachedVersion) return cachedVersion;
    if (!hasTenantSettingsViewPermission) return null;
    const refreshed = await overviewLayoutQuery.refetch();
    const fetchedVersion = refreshed?.data?.rowVersion ?? null;
    if (refreshed?.data) {
      rowVersionRef.current = fetchedVersion;
    }
    return fetchedVersion;
  }, [hasTenantSettingsViewPermission, overviewLayoutQuery, snapshotRowVersion]);

  const saveLayout = useCallback(async () => {
    if (!canCustomize) {
      return;
    }

    setIsSavingLayout(true);
    try {
      const sanitizedWidgets = sanitizeOverviewWidgetsForApi(draftLayout.widgets);
      const currentRowVersion = await resolveCurrentRowVersion();

      // Persist strictly via dedicated overview-layout endpoint (`widgets` only — XOR rule)
      const saved = await updateTenantOverviewLayout({
        version: 1,
        widgets: sanitizedWidgets,
        rowVersion: currentRowVersion,
      });

      const resolvedWidgets =
        saved && Array.isArray(saved.widgets) && saved.widgets.length > 0
          ? sanitizeOverviewWidgetsForApi(saved.widgets)
          : sanitizedWidgets;
      const nextLayout: TenantOverviewLayout =
        resolvedWidgets.length > 0
          ? { version: 1, widgets: resolvedWidgets }
          : DEFAULT_TENANT_OVERVIEW_LAYOUT;

      rowVersionRef.current = saved?.rowVersion ?? null;
      writeCachedTenantOverviewLayout(tenantId, resolvedWidgets.length > 0 ? nextLayout : null);
      queryClient.invalidateQueries({
        queryKey: ["tenant", "overview-layout", tenantId],
      });

      setLayout(nextLayout);
      setLayoutProvenance("server");
      setDraftLayout(nextLayout);
      setLocalSettingsRequired(false);
      setIsEditing(false);

      toastSuccess({
        title: t("tenantCommandCenter.customization.layoutSavedTitle") || "Dashboard Layout Saved",
        description:
          t("tenantCommandCenter.customization.layoutSavedDesc") ||
          "Your custom overview layout has been saved and applied across sessions.",
      });
    } catch (err: unknown) {
      await handleLayoutWriteError(err, "save");
    } finally {
      setIsSavingLayout(false);
    }
  }, [
    canCustomize,
    draftLayout.widgets,
    resolveCurrentRowVersion,
    tenantId,
    queryClient,
    toastSuccess,
    t,
    handleLayoutWriteError,
  ]);

  const restoreDefaultLayout = useCallback(async () => {
    if (!canCustomize) {
      return;
    }

    if (isEditing) {
      setDraftLayout(DEFAULT_TENANT_OVERVIEW_LAYOUT);
      toastSuccess({
        title: t("tenantCommandCenter.customization.draftReset") || "Draft Reset to Default",
        description:
          t("tenantCommandCenter.customization.draftResetDesc") ||
          "Default layout loaded. Click 'Save Layout' to apply.",
      });
      return;
    }

    setIsSavingLayout(true);
    try {
      const sanitizedDefaults = sanitizeOverviewWidgetsForApi(
        DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets,
      );
      const currentRowVersion = await resolveCurrentRowVersion();

      const saved = await updateTenantOverviewLayout({
        version: 1,
        widgets: sanitizedDefaults,
        rowVersion: currentRowVersion,
      });

      rowVersionRef.current = saved?.rowVersion ?? null;
      writeCachedTenantOverviewLayout(tenantId, null);
      queryClient.invalidateQueries({
        queryKey: ["tenant", "overview-layout", tenantId],
      });

      setLayout(DEFAULT_TENANT_OVERVIEW_LAYOUT);
      setLayoutProvenance("server");
      setDraftLayout(DEFAULT_TENANT_OVERVIEW_LAYOUT);
      setLocalSettingsRequired(false);

      toastSuccess({
        title: t("tenantCommandCenter.customization.defaultRestored") || "Default Layout Restored",
        description:
          t("tenantCommandCenter.customization.defaultRestoredDesc") ||
          "The organization overview has been reset to its default layout.",
      });
    } catch (err: unknown) {
      await handleLayoutWriteError(err, "restore");
    } finally {
      setIsSavingLayout(false);
    }
  }, [
    canCustomize,
    isEditing,
    resolveCurrentRowVersion,
    tenantId,
    queryClient,
    toastSuccess,
    t,
    handleLayoutWriteError,
  ]);

  const rawActiveLayout = isEditing ? draftLayout : layout;
  const activeLayout = useMemo<TenantOverviewLayout>(
    () => ({
      ...rawActiveLayout,
      widgets: rawActiveLayout.widgets.filter((item) =>
        isWidgetEligible(getWidgetDefinition(item.widgetId), widgetAccess),
      ),
    }),
    [rawActiveLayout, widgetAccess],
  );

  const isScopeSwitching =
    statsUiState.isScopeSwitching ||
    detailsUiState.isScopeSwitching ||
    overviewLayoutUiState.isScopeSwitching ||
    summaryUiState.isScopeSwitching ||
    recentActivityUiState.isScopeSwitching ||
    loginActivityUiState.isScopeSwitching;

  const isLayoutFromOfflineCache =
    layoutProvenance === "offline-cache" || overviewLayoutUiState.isOfflineCache;

  const mergeSummaryAndStatsUiState = useCallback(
    (
      summaryState: ResolvedQueryUiState<unknown, unknown>,
      statsState: ResolvedQueryUiState<unknown, unknown>,
    ): ResolvedQueryUiState<unknown, unknown> => {
      if (summaryState.state === "scope-switch") return summaryState;
      if (statsState.state === "scope-switch") return statsState;
      if (summaryState.state === "denied" && statsState.state === "denied") return summaryState;
      if (summaryState.state === "initial-loading") return summaryState;
      if (statsState.state === "initial-loading") return statsState;
      if (summaryState.safeData !== undefined) return summaryState;
      if (statsState.safeData !== undefined) return statsState;
      if (summaryState.state === "error") return summaryState;
      if (statsState.state === "error") return statsState;
      return summaryState.state === "confirmed-empty" ? summaryState : statsState;
    },
    [],
  );

  const widgetUiStates = useMemo<Record<string, ResolvedQueryUiState<unknown, unknown>>>(() => {
    const mergedSummaryAndStats = mergeSummaryAndStatsUiState(summaryUiState, statsUiState);
    return {
      heroBanner: summaryUiState,
      kpiCards: mergedSummaryAndStats,
      needsAttention: summaryUiState,
      usageGrid: mergedSummaryAndStats,
      recentActivity: recentActivityUiState,
      activityCharts: loginActivityUiState,
    };
  }, [
    mergeSummaryAndStatsUiState,
    summaryUiState,
    statsUiState,
    recentActivityUiState,
    loginActivityUiState,
  ]);

  return {
    data: liveData,
    safeLoginActivity,
    isPresentationMode,
    togglePresentationMode,
    isImpersonating,
    overviewVm,
    refetchAll,
    isRefreshing:
      summaryUiState.isRefetching ||
      statsUiState.isRefetching ||
      overviewLayoutUiState.isRefetching,
    hasDashboardPermission: overviewVm.hasDashboardPermission,
    widgetAccess,
    // Query UI-state & cache provenance contracts (UX-DEC-02)
    statsUiState,
    detailsUiState,
    overviewLayoutUiState,
    summaryUiState,
    recentActivityUiState,
    loginActivityUiState,
    widgetUiStates,
    isScopeSwitching,
    layoutProvenance,
    isLayoutFromOfflineCache,
    // Customization interface
    canCustomize,
    isEditing,
    activeLayout,
    hasUnsavedChanges,
    isSavingLayout,
    isLibraryOpen,
    localSettingsRequired,
    setIsLibraryOpen,
    enterEditMode,
    cancelEditMode,
    saveLayout,
    restoreDefaultLayout,
    updateDraftLayout,
  };
}
