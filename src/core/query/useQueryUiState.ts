/**
 * React Hook Adapter for the Unified Semantic Query UI-State Contract (UX-DEC-02)
 *
 * Wraps {@link resolveQueryUiState} with render-safe security-scope transition
 * tracking and hydration-safe browser connectivity awareness so switching tenant,
 * organization, or actor scope immediately fences stale prior-scope data behind
 * `"scope-switch"` with zero cross-scope frame leakage.
 */
"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  INITIAL_SCOPE_TRACKER,
  computeNextScopeTracker,
  hasScopeTrackerChanged,
  type ScopeTransitionTracker,
} from "./queryScopeTransition";
import { doesQueryKeyIdentifyScope } from "./queryUiStateHelpers";
import type {
  QueryUiStateSource,
  ResolvedQueryUiState,
  UseQueryUiStateOptions,
} from "./queryUiStateTypes";
import { resolveQueryUiState } from "./resolveQueryUiState";

/** Re-exported hook option contract for direct hook imports. */
export type { UseQueryUiStateOptions } from "./queryUiStateTypes";

function subscribeOnlineStatus(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("online", onStoreChange);
  window.addEventListener("offline", onStoreChange);
  return () => {
    window.removeEventListener("online", onStoreChange);
    window.removeEventListener("offline", onStoreChange);
  };
}

function getClientOnlineSnapshot(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

/**
 * Derives the canonical 10-state `UX-DEC-02` UI contract from a TanStack Query v5
 * observer result while continuously guarding security-scope transitions so stale data
 * from a previous tenant or actor never renders during a switch.
 */
export function useQueryUiState<TData = unknown, TError = unknown>(
  query: QueryUiStateSource<TData, TError>,
  options: UseQueryUiStateOptions<TData> = {},
): ResolvedQueryUiState<TData, TError> {
  const {
    status,
    fetchStatus,
    data,
    error,
    isFetching,
    isPlaceholderData,
    isStale,
    dataUpdatedAt,
    errorUpdatedAt,
    queryKey: sourceQueryKey,
  } = query;

  const {
    enabled = true,
    isContextReady = true,
    scopeKey,
    dataScopeKey,
    queryKey: optionQueryKey,
    extractScopeKey,
    isScopeSwitching,
    isDenied,
    isEmpty,
    allowOfflineCache = false,
    isOffline: explicitOffline,
  } = options;

  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getClientOnlineSnapshot,
    getServerOnlineSnapshot,
  );
  const resolvedOffline = explicitOffline ?? !isOnline;
  const resolvedQueryKey = optionQueryKey ?? sourceQueryKey;
  const isQueryKeyScopeBound =
    resolvedQueryKey !== undefined && scopeKey !== undefined
      ? doesQueryKeyIdentifyScope(resolvedQueryKey, scopeKey, extractScopeKey)
      : undefined;

  const [tracker, setTracker] = useState<ScopeTransitionTracker>(INITIAL_SCOPE_TRACKER);

  const {
    nextTracker,
    switching: trackerSwitching,
    dataScopeKey: inferredDataScopeKey,
  } = computeNextScopeTracker(tracker, {
    isContextReady,
    enabled,
    scopeKey,
    status,
    data,
    error,
    isPlaceholderData: Boolean(isPlaceholderData),
    dataUpdatedAt,
    errorUpdatedAt,
    isQueryKeyScopeBound,
    explicitDataScopeKey: dataScopeKey,
  });

  if (hasScopeTrackerChanged(tracker, nextTracker)) {
    setTracker(nextTracker);
  }

  const effectiveScopeSwitching = Boolean(isScopeSwitching) || trackerSwitching;
  // Unscoped/mismatched cache keys cannot be unlocked via a caller-asserted `dataScopeKey`.
  const effectiveDataScopeKey =
    isQueryKeyScopeBound === false ? inferredDataScopeKey : (dataScopeKey ?? inferredDataScopeKey);

  return useMemo(
    () =>
      resolveQueryUiState({
        status,
        fetchStatus,
        data,
        error,
        isFetching,
        isPlaceholderData,
        isStale,
        dataUpdatedAt,
        errorUpdatedAt,
        enabled,
        isContextReady,
        scopeKey,
        dataScopeKey: effectiveDataScopeKey,
        isScopeSwitching: effectiveScopeSwitching,
        isDenied,
        isEmpty,
        allowOfflineCache,
        isOffline: resolvedOffline,
      }),
    [
      status,
      fetchStatus,
      data,
      error,
      isFetching,
      isPlaceholderData,
      isStale,
      dataUpdatedAt,
      errorUpdatedAt,
      enabled,
      isContextReady,
      scopeKey,
      effectiveDataScopeKey,
      effectiveScopeSwitching,
      isDenied,
      isEmpty,
      allowOfflineCache,
      resolvedOffline,
    ],
  );
}
