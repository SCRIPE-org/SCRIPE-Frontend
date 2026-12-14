/**
 * Scope Transition Tracker State Machine for {@link useQueryUiState}
 *
 * Pure deterministic transition logic tracking settled security scopes across
 * renders so cross-tenant or cross-actor transitions fail closed immediately
 * without infinite re-renders or single-frame stale leaks.
 */

/**
 * Persisted transition snapshot across renders for active security-scope fencing.
 */
export interface ScopeTransitionTracker {
  /** Most recently observed scope key for the active view. */
  activeScopeKey: string | null | undefined;
  /** Most recent scope key whose query produced a settled non-placeholder outcome. */
  settledScopeKey: string | null | undefined;
  /** Payload reference snapshot captured when `settledScopeKey` last settled. */
  settledData: unknown;
  /** Error reference snapshot captured when `settledScopeKey` last settled. */
  settledError: unknown;
  /** Positive `dataUpdatedAt` timestamp recorded when `settledScopeKey` settled. */
  settledDataUpdatedAt: number | undefined;
  /** Positive `errorUpdatedAt` timestamp recorded when `settledScopeKey` settled. */
  settledErrorUpdatedAt: number | undefined;
  /** True if an unsettled (`pending`) render occurred since entering `activeScopeKey`. */
  sawUnsettledInActiveScope: boolean;
}

/**
 * Initial unresolved tracker snapshot used on mount or context reset.
 */
export const INITIAL_SCOPE_TRACKER: ScopeTransitionTracker = {
  activeScopeKey: undefined,
  settledScopeKey: undefined,
  settledData: undefined,
  settledError: undefined,
  settledDataUpdatedAt: undefined,
  settledErrorUpdatedAt: undefined,
  sawUnsettledInActiveScope: false,
};

/**
 * Minimal per-render query and scope input evaluated by {@link computeNextScopeTracker}.
 */
export interface ScopeTrackerSnapshot {
  /** Whether auth/session/tenant context has resolved. */
  isContextReady: boolean;
  /** Whether the query is enabled for execution. */
  enabled: boolean;
  /** Current effective security scope key (`undefined` disables automatic tracking). */
  scopeKey: string | null | undefined;
  /** TanStack Query lifecycle status. */
  status: "pending" | "error" | "success";
  /** Latest payload from the query observer. */
  data: unknown;
  /** Latest error from the query observer. */
  error: unknown;
  /** True when `data` originates from `placeholderData`. */
  isPlaceholderData: boolean;
  /** Positive epoch timestamp when `data` resolved. */
  dataUpdatedAt: number | undefined;
  /** Positive epoch timestamp when `error` resolved. */
  errorUpdatedAt: number | undefined;
}

/**
 * Transition result returned by {@link computeNextScopeTracker}.
 */
export interface ScopeTrackerEvaluation {
  /** Next tracker snapshot to commit if primitive state fields changed. */
  nextTracker: ScopeTransitionTracker;
  /** Whether the hook is actively transitioning between two security scopes. */
  switching: boolean;
  /** Inferred owner scope key for the currently visible payload/error. */
  dataScopeKey: string | null | undefined;
}

function normalizePositiveTimestamp(value: number | undefined): number | undefined {
  return typeof value === "number" && value > 0 ? value : undefined;
}

/**
 * Compares primitive scope-transition fields while excluding object identities so
 * un-memoized inline mock payloads can never trigger infinite re-render loops.
 */
export function hasScopeTrackerChanged(
  prev: ScopeTransitionTracker,
  next: ScopeTransitionTracker,
): boolean {
  return (
    next.activeScopeKey !== prev.activeScopeKey ||
    next.settledScopeKey !== prev.settledScopeKey ||
    next.settledDataUpdatedAt !== prev.settledDataUpdatedAt ||
    next.settledErrorUpdatedAt !== prev.settledErrorUpdatedAt ||
    next.sawUnsettledInActiveScope !== prev.sawUnsettledInActiveScope
  );
}

/**
 * Evaluates scope transitions cleanly during render and fences leaked cache snapshots
 * from a previous settled scope until the newly selected scope settles cleanly.
 */
export function computeNextScopeTracker(
  prev: ScopeTransitionTracker,
  snap: ScopeTrackerSnapshot,
): ScopeTrackerEvaluation {
  if (!snap.isContextReady) {
    return { nextTracker: INITIAL_SCOPE_TRACKER, switching: false, dataScopeKey: undefined };
  }

  if (snap.scopeKey === undefined) {
    return { nextTracker: prev, switching: false, dataScopeKey: undefined };
  }

  const dataTs = normalizePositiveTimestamp(snap.dataUpdatedAt);
  const errorTs = normalizePositiveTimestamp(snap.errorUpdatedAt);
  const hasSettledOutcome =
    (snap.status === "success" || snap.status === "error") && !snap.isPlaceholderData;
  const hasPriorSettledScope = prev.settledScopeKey !== undefined;
  const scopeMatchesSettled = hasPriorSettledScope && prev.settledScopeKey === snap.scopeKey;

  if (!hasPriorSettledScope || scopeMatchesSettled) {
    if (hasSettledOutcome) {
      return {
        nextTracker: {
          activeScopeKey: snap.scopeKey,
          settledScopeKey: snap.scopeKey,
          settledData: snap.data,
          settledError: snap.error,
          settledDataUpdatedAt: dataTs ?? prev.settledDataUpdatedAt,
          settledErrorUpdatedAt: errorTs ?? prev.settledErrorUpdatedAt,
          sawUnsettledInActiveScope: false,
        },
        switching: false,
        dataScopeKey: snap.scopeKey,
      };
    }

    return {
      nextTracker: {
        activeScopeKey: snap.scopeKey,
        settledScopeKey: prev.settledScopeKey,
        settledData: prev.settledData,
        settledError: prev.settledError,
        settledDataUpdatedAt: prev.settledDataUpdatedAt,
        settledErrorUpdatedAt: prev.settledErrorUpdatedAt,
        sawUnsettledInActiveScope: prev.sawUnsettledInActiveScope || snap.status === "pending",
      },
      switching: false,
      dataScopeKey: snap.isPlaceholderData ? prev.settledScopeKey : snap.scopeKey,
    };
  }

  // Scope changed away from a previously settled scope (`prev.settledScopeKey !== snap.scopeKey`).
  if (!snap.enabled) {
    return {
      nextTracker: {
        ...prev,
        activeScopeKey: snap.scopeKey,
        sawUnsettledInActiveScope: true,
      },
      switching: false,
      dataScopeKey: undefined,
    };
  }

  const activeScopeChanged = snap.scopeKey !== prev.activeScopeKey;
  const sameDataRefAndTimestamp =
    snap.data !== undefined &&
    Object.is(snap.data, prev.settledData) &&
    dataTs !== undefined &&
    dataTs === prev.settledDataUpdatedAt;
  const sameErrorRefAndTimestamp =
    snap.status === "error" &&
    snap.error !== null &&
    Object.is(snap.error, prev.settledError) &&
    errorTs !== undefined &&
    errorTs === prev.settledErrorUpdatedAt;
  const observedPendingInNewScope = !activeScopeChanged && prev.sawUnsettledInActiveScope;
  const looksLikeLeakedPreviousCache =
    !observedPendingInNewScope && (sameDataRefAndTimestamp || sameErrorRefAndTimestamp);

  if (hasSettledOutcome && !looksLikeLeakedPreviousCache) {
    return {
      nextTracker: {
        activeScopeKey: snap.scopeKey,
        settledScopeKey: snap.scopeKey,
        settledData: snap.data,
        settledError: snap.error,
        settledDataUpdatedAt: dataTs,
        settledErrorUpdatedAt: errorTs,
        sawUnsettledInActiveScope: false,
      },
      switching: false,
      dataScopeKey: snap.scopeKey,
    };
  }

  return {
    nextTracker: {
      activeScopeKey: snap.scopeKey,
      settledScopeKey: prev.settledScopeKey,
      settledData: prev.settledData,
      settledError: prev.settledError,
      settledDataUpdatedAt: prev.settledDataUpdatedAt,
      settledErrorUpdatedAt: prev.settledErrorUpdatedAt,
      sawUnsettledInActiveScope: prev.sawUnsettledInActiveScope || snap.status === "pending",
    },
    switching: true,
    dataScopeKey:
      snap.isPlaceholderData || looksLikeLeakedPreviousCache ? prev.settledScopeKey : undefined,
  };
}
