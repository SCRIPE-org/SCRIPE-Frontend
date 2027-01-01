"use client";

import { useState, useCallback, useLayoutEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useApiKeyExpiryRefresh } from "./useApiKeyExpiryRefresh";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useApiKeyFeedbackTranslation } from "./useApiKeyFeedbackTranslation";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import { usePermissionCatalog } from "@core/hooks/use-permission-catalog";
import type { UpdateApiKeyDetailRequest } from "../../domain/entities/ApiKeyDetail";
import type { ChartParams, ActivityParams } from "../../domain/interfaces/IApiKeyDetailService";
import { usePermission } from "@core/hooks/use-permission";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import {
  isApiKeyLifecycleRestricted,
  useIsApiKeyFieldRestricted,
} from "./useApiKeyRestrictedFields";
import { apiKeyWriteFailure } from "./apiKeyWriteFailure";
import { useApiKeyIssuance } from "./useApiKeyIssuance";

type Write = "settings" | "scopes" | "revoke" | "delete";

export type ChartView = "volume" | "errors" | "response";
export type ChartRange = "24h" | "7d" | "30d";

function chartWindow(range: ChartRange = "24h") {
  const end = Date.now();
  const days = { "24h": 1, "7d": 7, "30d": 30 }[range];
  const params: ChartParams = {
    granularity: range === "24h" ? "hourly" : "daily",
    startDate: new Date(end - days * 86_400_000).toISOString(),
    endDate: new Date(end).toISOString(),
  };
  return { range, params };
}

const firstPage: ActivityParams = { page: 1, pageSize: 50 };

/** Keep a key's metadata, usage and writes bound to the requesting workspace. */
export function useApiKeyDetailViewModel(keyId: string) {
  const qc = useQueryClient();
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const t = useApiKeyFeedbackTranslation();
  const toast = useEnhancedToast();
  const repo = integrationsContainer.apiKeyDetailRepository;
  const apiKeyRepo = integrationsContainer.apiKeyRepository;

  const catalog = usePermissionCatalog();
  const permissionsLoading = catalog.isPending || catalog.isFetching || catalog.isPaused;
  const available = permissionsLoading || catalog.isError ? undefined : catalog.data;
  const currentCatalog = useRef(available);
  useLayoutEffect(() => {
    currentCatalog.current = available;
  }, [available]);

  // --- Detail Query ---
  const detailKey = ["apikey-detail", keyId, tenantScope] as const;
  const detailQuery = useQuery({
    queryKey: detailKey,
    queryFn: () => repo.getById(keyId),
    enabled: isScopeReady && !!keyId,
    // A deep link must revalidate on entry, even with a warm cache.
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: ({ state }) => {
      const status = state.error && "status" in state.error ? state.error.status : undefined;
      return status !== 401 && status !== 403 && status !== 404;
    },
  });

  const writeScope = JSON.stringify([tenantScope, epoch, keyId]);
  const [verifiedEntry, setVerifiedEntry] = useState<string | null>(null);
  const usageReady =
    isScopeReady &&
    !!keyId &&
    detailQuery.isFetchedAfterMount &&
    !detailQuery.isPlaceholderData &&
    !!detailQuery.data &&
    hasCurrentDetail();
  // Keep a mounted editor across a temporary readback failure, never an old
  // cached record from before this visit.
  const failure = detailQuery.error;
  const retainEditor = !failure || ("status" in failure && failure.status === 503);
  const verified =
    usageReady ||
    (isScopeReady &&
      verifiedEntry === writeScope &&
      !detailQuery.isPlaceholderData &&
      retainEditor);
  const nextEntry = verified ? writeScope : null;
  if (verifiedEntry !== nextEntry) setVerifiedEntry(nextEntry);

  // Disabling an observer alone does not cancel a paused retry.
  useLayoutEffect(() => {
    if (usageReady) return;
    void qc.cancelQueries({
      predicate: ({ queryKey }) =>
        queryKey[1] === keyId &&
        queryKey.at(-1) === tenantScope &&
        (queryKey[0] === "apikey-stats" ||
          queryKey[0] === "apikey-chart" ||
          queryKey[0] === "apikey-activity"),
    });
  }, [qc, keyId, tenantScope, usageReady]);

  // --- Stats Query (auto-refresh every 30s) ---
  const statsQuery = useQuery({
    queryKey: ["apikey-stats", keyId, tenantScope],
    queryFn: () => repo.getStats(keyId),
    enabled: usageReady,
    refetchInterval: 30_000,
    staleTime: 10_000,
  });

  // --- Chart Data ---
  const [chartView, setChartView] = useState<ChartView>("volume");
  const [{ range: chartRange, params: chartParams }, setChartWindow] = useState(chartWindow);

  const chartQuery = useQuery({
    queryKey: ["apikey-chart", keyId, chartParams, tenantScope],
    queryFn: () => repo.getChartData(keyId, chartParams),
    enabled: usageReady,
    staleTime: 60_000,
  });

  // --- Activity Log ---
  const [savedActivityParams, setActivityParams] = useState(firstPage);

  const restricted = useIsApiKeyFieldRestricted();
  const hideLifecycle = isApiKeyLifecycleRestricted(restricted);
  useApiKeyExpiryRefresh(
    isScopeReady && !hideLifecycle && detailQuery.data ? [detailQuery.data] : [],
  );
  const lifecycleStatus = hideLifecycle ? null : detailQuery.data?.status;
  const canUpdate = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_UPDATE) && !hideLifecycle;
  const rotation = useApiKeyIssuance(
    canUpdate && !!keyId && !detailQuery.isError && lifecycleStatus === "active",
    keyId,
    hideLifecycle ? undefined : detailQuery.data?.expiresAt,
  );

  const canDelete = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_DELETE);
  const canRevoke = canDelete && !hideLifecycle;
  const recordKey = JSON.stringify([
    tenantScope,
    epoch,
    keyId,
    isScopeReady,
    canUpdate,
    canDelete,
    hideLifecycle,
  ]);
  const [writeNotice, setWriteNotice] = useState<{
    kind: Write;
    recovery: ReturnType<typeof apiKeyWriteFailure>["recovery"];
  } | null>(null);
  const [pending, setPending] = useState<Write | "readback" | null>(null);
  const [record, setRecord] = useState({ key: recordKey, writeScope });
  if (record.key !== recordKey) {
    setRecord({ key: recordKey, writeScope });
    setWriteNotice(null);
    if (record.writeScope !== writeScope) {
      setPending(null);
      setChartView("volume");
      setChartWindow(chartWindow());
      setActivityParams(firstPage);
    }
  }
  // React applies the reset on the next render. Even a disabled query registers
  // its key immediately, so never pair a previous workspace's filters with this one.
  const activityParams = record.writeScope === writeScope ? savedActivityParams : firstPage;
  const activityQuery = useQuery({
    queryKey: ["apikey-activity", keyId, activityParams, tenantScope],
    queryFn: () => repo.getActivity(keyId, activityParams),
    enabled: usageReady,
    staleTime: 30_000,
  });

  // Invalidate callbacks on permission changes without releasing a write
  // that is still in flight for the same tenant, session and key.
  const live = useRef<typeof record | null>(null);
  const inFlight = useRef<typeof record | null>(null);
  useLayoutEffect(
    () => () => {
      inFlight.current = null;
    },
    [writeScope],
  );
  useLayoutEffect(() => {
    live.current = record;
    return () => {
      live.current = null;
    };
  }, [record]);

  function canRetryUsage() {
    return (
      usageReady && live.current === record && !isContextEpochStale(epoch) && hasCurrentDetail()
    );
  }

  function hasCurrentDetail() {
    const cached = qc.getQueryState(detailKey);
    return (
      cached?.status === "success" &&
      cached.fetchStatus === "idle" &&
      !cached.isInvalidated &&
      cached.data === detailQuery.data
    );
  }

  // Ordinary edits can only remove listed grants. Catalog visibility does not
  // authorize additions, and unlisted grants must survive the replacement.
  function currentScopeEdit(scopes: string) {
    if (!available?.length || currentCatalog.current !== available || !detailQuery.data)
      return false;
    const listed = new Set(available.map(({ code }) => code.toLowerCase()));
    const stored = new Set(detailQuery.data.scopesList.map((code) => code.toLowerCase()));
    const next = new Set(
      scopes
        .split(",")
        .map((code) => code.trim().toLowerCase())
        .filter(Boolean),
    );
    for (const code of next) if (!stored.has(code)) return false;
    for (const code of stored) if (!next.has(code) && !listed.has(code)) return false;
    return true;
  }

  // Use the repository directly: no automatic retries or retained request/error bodies.
  async function write(
    kind: Write,
    send: (idempotencyKey: string) => Promise<void>,
    message: string,
  ) {
    const owner = live.current;
    const editing = kind === "settings" || kind === "scopes";
    if (
      !owner ||
      owner !== record ||
      inFlight.current ||
      rotation.isLocked() ||
      !isScopeReady ||
      !keyId ||
      isContextEpochStale(epoch) ||
      !detailQuery.data ||
      !hasCurrentDetail() ||
      !(editing ? canUpdate : kind === "delete" ? canDelete : canRevoke) ||
      (kind !== "delete" && detailQuery.data.status !== "active")
    )
      return false;

    const idempotencyKey = crypto.randomUUID();
    inFlight.current = owner;
    setPending(kind);
    const current = () => live.current === owner && !isContextEpochStale(epoch);
    const sameRecord = () => inFlight.current === owner && !isContextEpochStale(epoch);
    let confirmed = false;
    try {
      try {
        await send(idempotencyKey);
        confirmed = true;
      } catch (cause) {
        const failure = apiKeyWriteFailure(cause);
        if (current()) {
          setWriteNotice({ kind, recovery: failure.recovery });
          toast.error({ title: t(failure.title) });
        }
        if (!sameRecord() || !failure.readBack) return false;
      }

      // A conflict means the record may have changed. A lost response may
      // hide a committed write. Reread before allowing another change.
      const refetchType = sameRecord() ? "active" : "none";
      void qc.invalidateQueries({ queryKey: ["apikeys"], refetchType });
      void qc.invalidateQueries({
        queryKey: ["apikey-insights", keyId],
        predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
        refetchType: kind === "delete" && confirmed && current() ? "none" : refetchType,
      });
      if (editing && current()) setPending("readback");
      await qc.invalidateQueries({
        queryKey: detailKey,
        exact: true,
        // Only a confirmed removal with its original permission context can
        // navigate away. Otherwise the detail must verify whether it still exists.
        refetchType: kind === "delete" && confirmed && current() ? "none" : refetchType,
      });
      if (editing) {
        const detail = qc.getQueryState(detailKey);
        void qc.invalidateQueries({
          queryKey: ["apikey-stats", keyId, tenantScope],
          exact: true,
          refetchType:
            sameRecord() &&
            detail?.status === "success" &&
            detail.fetchStatus === "idle" &&
            !detail.isInvalidated
              ? "active"
              : "none",
        });
      }
      if (!confirmed || !current()) return false;
      setWriteNotice((previous) => (previous?.kind === kind ? null : previous));
      toast.success({ title: t(message) });
      return true;
    } finally {
      if (inFlight.current === owner) {
        inFlight.current = null;
        setPending(null);
      }
    }
  }

  const handleChartRangeChange = useCallback((range: ChartRange) => {
    setChartWindow(chartWindow(range));
  }, []);

  function changeActivity(patch: Partial<ActivityParams>) {
    if (live.current !== record || isContextEpochStale(epoch)) return;
    setActivityParams((previous) => ({ ...previous, ...patch }));
  }

  return {
    // Data
    detail: verified ? detailQuery.data : undefined,
    stats: statsQuery.data,
    chartData: chartQuery.data ?? [],
    activity: activityQuery.data,
    rotatedKey: rotation.secret,
    canUpdate,
    canDelete,
    canRevoke,
    lifecycleStatus,
    recordKey,
    isScopeReady,
    // Loading states
    isDetailLoading: detailQuery.isLoading || (!verified && detailQuery.isFetching),
    detailPaused: detailQuery.isPaused,
    verifyingDetail:
      detailQuery.isPaused ||
      (detailQuery.isRefetching && qc.getQueryState(detailKey)?.isInvalidated === true),
    isStatsLoading: statsQuery.isLoading,
    // Cached metrics can remain visible, but first-use guidance needs a completed read this visit.
    statsSettled:
      usageReady &&
      statsQuery.isSuccess &&
      statsQuery.isFetchedAfterMount &&
      !statsQuery.isPlaceholderData &&
      statsQuery.fetchStatus === "idle",
    isChartLoading: chartQuery.isLoading,
    isActivityLoading: activityQuery.isLoading,
    // Errors
    detailError: detailQuery.error,
    writeNotice,
    retryDetail: detailQuery.refetch,
    statsFailed: statsQuery.isError,
    chartFailed: chartQuery.isError,
    activityFailed: activityQuery.isError,
    retryStats: () => canRetryUsage() && statsQuery.refetch(),
    retryChart: () => canRetryUsage() && chartQuery.refetch(),
    // Mutations
    update: async (request: UpdateApiKeyDetailRequest) => {
      const detail = detailQuery.data;
      const optionalFlagshipFields = new Set<keyof UpdateApiKeyDetailRequest>([
        "useCase",
        "iconKey",
        "iconColor",
        "allowedOrigins",
        "ownerUserId",
        "notifyOnExpiry",
        "notifyOnUnusualActivity",
        "expiresAt",
        "clearExpiration",
      ]);
      if (
        !detail ||
        "environment" in request ||
        (Object.keys(request) as (keyof UpdateApiKeyDetailRequest)[]).some((field) => {
          const flsKey = field === "clearExpiration" ? "expiresAt" : field;
          if (restricted(flsKey)) return true;
          if (field === "clearExpiration") return false;
          return (
            (!optionalFlagshipFields.has(field) && detail[field] === undefined) ||
            (field === "name" && !detail.name.trim())
          );
        })
      )
        return false;
      if (request.scopes !== undefined && !currentScopeEdit(request.scopes)) return false;
      return write(
        request.scopes === undefined ? "settings" : "scopes",
        (idempotencyKey) => repo.update(keyId, request, idempotencyKey),
        request.scopes === undefined
          ? "apikeys.updateToast.successSettings"
          : "apikeys.updateToast.successScopes",
      );
    },
    isUpdating: pending === "settings" || pending === "scopes",
    savingEditor: pending === "settings" || pending === "scopes" ? pending : null,
    rotate: () => {
      if (live.current === record && !inFlight.current && hasCurrentDetail())
        return rotation.issue((idempotencyKey) => repo.rotate(keyId, idempotencyKey));
    },
    isRotating: rotation.pending,
    rotationUnconfirmed: rotation.unconfirmed,
    rotationReceiptLost: rotation.receiptLost,
    acknowledgeRotation: rotation.acknowledge,
    revokeKey: () =>
      write(
        "revoke",
        (idempotencyKey) => apiKeyRepo.revoke(keyId, idempotencyKey),
        "apikeys.revokeToast.successMsg",
      ),
    isRevoking: pending === "revoke",
    deleteKey: () =>
      write(
        "delete",
        (idempotencyKey) => repo.deletePermanently(keyId, idempotencyKey),
        "apikeys.deleteToast.successMsg",
      ),
    isDeleting: pending === "delete",
    isBusy: pending !== null || rotation.pending || detailQuery.isFetching || detailQuery.isPaused,
    permissions: catalog.data ?? [],
    isPermissionsLoading: permissionsLoading,
    permissionsFailed: catalog.isError,
    permissionsPaused: catalog.isPaused,
    retryPermissions: catalog.refetch,
    refetchActivity: () => canRetryUsage() && activityQuery.refetch(),
    // Params/Controls
    chartView,
    setChartView,
    chartRange,
    activityParams,
    handleChartRangeChange,
    handleActivityPageChange: (page: number) => changeActivity({ page }),
    handleActivityFilterChange: (filters: Partial<ActivityParams>) =>
      changeActivity({ ...filters, page: 1 }),
    handleActivitySortChange: (sortBy: string, sortDesc: boolean) =>
      changeActivity({ sortBy, sortDesc, page: 1 }),
    // Clear rotated key after dialog is closed
    clearRotatedKey: rotation.clear,
  };
}
