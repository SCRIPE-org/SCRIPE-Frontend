/**
 * React Hook Adapter for the Unified Semantic Query UI-State Contract (UX-DEC-02)
 *
 * Wraps {@link resolveQueryUiState} with render-safe security-scope transition
 * tracking and hydration-safe browser connectivity awareness so switching tenant,
 * organization, or actor scope immediately fences stale prior-scope data behind
 * `"scope-switch"` with zero cross-scope frame leakage.
 */
"use client";

import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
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

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface SettledScopeSnapshot {
  readonly settledScopeKey: string | null | undefined;
  readonly settledData: unknown;
  readonly settledError: unknown;
  readonly foreignOwnerScopeKey: string | null | undefined;
  readonly foreignOwnerData: unknown;
  readonly foreignOwnerError: unknown;
  readonly foreignOwnerDataUpdatedAt: number | undefined;
  readonly foreignOwnerErrorUpdatedAt: number | undefined;
}

// WeakMap keyed by a frozen per-hook token stores post-commit same-scope settled payloads
// without calling `setState` (preventing deep-object loops) and auto-releases on unmount.
const COMMITTED_SETTLED_SNAPSHOTS = new WeakMap<object, SettledScopeSnapshot>();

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
    requireScopeProvenance = false,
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

  let resolvedQueryKey: readonly unknown[] | undefined;
  let isQueryKeyScopeBound: boolean | undefined;

  if (scopeKey !== undefined && (optionQueryKey !== undefined || sourceQueryKey !== undefined)) {
    const optionMatches =
      optionQueryKey === undefined ||
      doesQueryKeyIdentifyScope(optionQueryKey, scopeKey, extractScopeKey);
    const sourceMatches =
      sourceQueryKey === undefined ||
      doesQueryKeyIdentifyScope(sourceQueryKey, scopeKey, extractScopeKey);
    isQueryKeyScopeBound = optionMatches && sourceMatches;
    // Prefer any mismatching key so downstream resolution enforces its fence cleanly.
    resolvedQueryKey = !sourceMatches ? sourceQueryKey : (optionQueryKey ?? sourceQueryKey);
  } else {
    resolvedQueryKey = optionQueryKey ?? sourceQueryKey;
  }

  const provenanceMissing =
    requireScopeProvenance && scopeKey !== undefined && isQueryKeyScopeBound !== true;
  const effectiveKeyScopeBound = provenanceMissing ? false : isQueryKeyScopeBound;

  const [tracker, setTracker] = useState<ScopeTransitionTracker>(INITIAL_SCOPE_TRACKER);
  const [snapshotToken] = useState<object>(() => Object.freeze({}));
  const committedSettled = COMMITTED_SETTLED_SNAPSHOTS.get(snapshotToken);

  const prevTrackerWithLatest = committedSettled
    ? {
        ...tracker,
        ...(committedSettled.settledScopeKey === tracker.settledScopeKey
          ? {
              settledData: committedSettled.settledData,
              settledError: committedSettled.settledError,
            }
          : {}),
        ...(committedSettled.foreignOwnerScopeKey === tracker.foreignOwnerScopeKey
          ? {
              foreignOwnerData: committedSettled.foreignOwnerData,
              foreignOwnerError: committedSettled.foreignOwnerError,
              foreignOwnerDataUpdatedAt: committedSettled.foreignOwnerDataUpdatedAt,
              foreignOwnerErrorUpdatedAt: committedSettled.foreignOwnerErrorUpdatedAt,
            }
          : {}),
      }
    : tracker;

  const {
    nextTracker,
    switching: trackerSwitching,
    dataScopeKey: inferredDataScopeKey,
  } = computeNextScopeTracker(prevTrackerWithLatest, {
    isContextReady,
    enabled,
    scopeKey,
    status,
    data,
    error,
    isPlaceholderData: Boolean(isPlaceholderData),
    dataUpdatedAt,
    errorUpdatedAt,
    isQueryKeyScopeBound: effectiveKeyScopeBound,
    explicitDataScopeKey: dataScopeKey,
  });

  if (hasScopeTrackerChanged(tracker, nextTracker)) {
    setTracker(nextTracker);
  }

  useIsomorphicLayoutEffect(() => {
    if (
      nextTracker.settledScopeKey !== undefined ||
      nextTracker.foreignOwnerScopeKey !== undefined
    ) {
      COMMITTED_SETTLED_SNAPSHOTS.set(snapshotToken, {
        settledScopeKey: nextTracker.settledScopeKey,
        settledData: nextTracker.settledData,
        settledError: nextTracker.settledError,
        foreignOwnerScopeKey: nextTracker.foreignOwnerScopeKey,
        foreignOwnerData: nextTracker.foreignOwnerData,
        foreignOwnerError: nextTracker.foreignOwnerError,
        foreignOwnerDataUpdatedAt: nextTracker.foreignOwnerDataUpdatedAt,
        foreignOwnerErrorUpdatedAt: nextTracker.foreignOwnerErrorUpdatedAt,
      });
    } else {
      COMMITTED_SETTLED_SNAPSHOTS.delete(snapshotToken);
    }
  });

  useEffect(
    () => () => {
      COMMITTED_SETTLED_SNAPSHOTS.delete(snapshotToken);
    },
    [snapshotToken],
  );

  const effectiveScopeSwitching = Boolean(isScopeSwitching) || trackerSwitching;
  // Preserve explicit `dataScopeKey` (including `null`); fall back to inferred owner only when omitted.
  const effectiveDataScopeKey = dataScopeKey !== undefined ? dataScopeKey : inferredDataScopeKey;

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
        queryKey: resolvedQueryKey,
        extractScopeKey,
        requireScopeProvenance,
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
      resolvedQueryKey,
      extractScopeKey,
      requireScopeProvenance,
      effectiveScopeSwitching,
      isDenied,
      isEmpty,
      allowOfflineCache,
      resolvedOffline,
    ],
  );
}
