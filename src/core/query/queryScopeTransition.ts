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
  /**
   * Optional cache-key provenance classification:
   * - `true` when the cache key explicitly identifies `scopeKey`
   * - `false` when the cache key is present and does NOT identify `scopeKey`
   * - `undefined` when no cache key was provided by the caller
   */
  isQueryKeyScopeBound?: boolean;
  /** Optional caller-asserted owner scope (`dataScopeKey`), ignored when cache key is unbound. */
  explicitDataScopeKey?: string | null;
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

function resolveActivePendingFlag(
  prev: ScopeTransitionTracker,
  snap: ScopeTrackerSnapshot,
  activeScopeChanged: boolean,
  requireEnabled = false,
): boolean {
  const isPending = snap.status === "pending" && (!requireEnabled || snap.enabled);
  return activeScopeChanged ? isPending : prev.sawUnsettledInActiveScope || isPending;
}

function buildDisabledEvaluation(
  prev: ScopeTransitionTracker,
  scopeKey: string | null,
): ScopeTrackerEvaluation {
  return {
    nextTracker: {
      ...prev,
      activeScopeKey: scopeKey,
      sawUnsettledInActiveScope: false,
    },
    switching: false,
    dataScopeKey: undefined,
  };
}

function buildPendingEvaluation(
  prev: ScopeTransitionTracker,
  snap: ScopeTrackerSnapshot,
  switching: boolean,
  dataScopeKey: string | null | undefined,
  activeScopeChanged: boolean,
  requireEnabled = false,
): ScopeTrackerEvaluation {
  return {
    nextTracker: {
      ...prev,
      activeScopeKey: snap.scopeKey,
      sawUnsettledInActiveScope: resolveActivePendingFlag(
        prev,
        snap,
        activeScopeChanged,
        requireEnabled,
      ),
    },
    switching,
    dataScopeKey,
  };
}

function buildSettledEvaluation(
  prev: ScopeTransitionTracker,
  snap: ScopeTrackerSnapshot,
  dataTs: number | undefined,
  errorTs: number | undefined,
  preservePrevTimestamps: boolean,
): ScopeTrackerEvaluation {
  return {
    nextTracker: {
      activeScopeKey: snap.scopeKey,
      settledScopeKey: snap.scopeKey,
      settledData: snap.data,
      settledError: snap.error,
      settledDataUpdatedAt:
        snap.status === "success"
          ? dataTs
          : (dataTs ?? (preservePrevTimestamps ? prev.settledDataUpdatedAt : undefined)),
      settledErrorUpdatedAt:
        snap.status === "error"
          ? errorTs
          : (errorTs ?? (preservePrevTimestamps ? prev.settledErrorUpdatedAt : undefined)),
      sawUnsettledInActiveScope: false,
    },
    switching: false,
    dataScopeKey: snap.scopeKey,
  };
}

/**
 * Compares primitive scope-transition metadata so unstable inline mock objects or deeply nested
 * payloads never trigger render-phase state loops (same-scope snapshot changes are recorded on commit).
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
 * from a previous settled scope until the newly selected scope settles with verified ownership.
 */
export function computeNextScopeTracker(
  prev: ScopeTransitionTracker,
  snap: ScopeTrackerSnapshot,
): ScopeTrackerEvaluation {
  if (!snap.isContextReady) {
    // Preserve prior settled ownership across context-readiness resets so surviving cache
    // cannot be falsely attributed to a different scope when readiness returns.
    return {
      nextTracker: {
        ...prev,
        activeScopeKey: undefined,
        sawUnsettledInActiveScope: false,
      },
      switching: false,
      dataScopeKey: undefined,
    };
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
  const activeScopeChanged = snap.scopeKey !== prev.activeScopeKey;
  const hasForeignExplicitOwner =
    snap.explicitDataScopeKey !== undefined && snap.explicitDataScopeKey !== snap.scopeKey;

  // Provably unscoped or mismatching cache keys must never be promoted or unlocked via `dataScopeKey`.
  if (snap.isQueryKeyScopeBound === false) {
    return snap.enabled
      ? buildPendingEvaluation(prev, snap, true, prev.settledScopeKey, activeScopeChanged)
      : buildDisabledEvaluation(prev, snap.scopeKey);
  }

  // Known foreign explicit ownership (`dataScopeKey !== scopeKey`, including explicit `null`)
  // must never settle under `snap.scopeKey`; retain the foreign owner across future omits.
  if (hasForeignExplicitOwner) {
    if (!snap.enabled) {
      return buildDisabledEvaluation(prev, snap.scopeKey);
    }
    return hasSettledOutcome
      ? {
          nextTracker: {
            activeScopeKey: snap.scopeKey,
            settledScopeKey: snap.explicitDataScopeKey,
            settledData: snap.data,
            settledError: snap.error,
            settledDataUpdatedAt: snap.status === "success" ? dataTs : undefined,
            settledErrorUpdatedAt: snap.status === "error" ? errorTs : undefined,
            sawUnsettledInActiveScope: false,
          },
          switching: true,
          dataScopeKey: snap.explicitDataScopeKey,
        }
      : buildPendingEvaluation(prev, snap, true, snap.explicitDataScopeKey, activeScopeChanged);
  }

  if (!hasPriorSettledScope || scopeMatchesSettled) {
    if (hasSettledOutcome) {
      return buildSettledEvaluation(prev, snap, dataTs, errorTs, true);
    }
    return buildPendingEvaluation(
      prev,
      snap,
      false,
      snap.isPlaceholderData ? prev.settledScopeKey : snap.scopeKey,
      activeScopeChanged,
      true,
    );
  }

  // Scope changed away from a previously settled scope (`prev.settledScopeKey !== snap.scopeKey`).
  if (!snap.enabled) {
    return buildDisabledEvaluation(prev, snap.scopeKey);
  }

  if (snap.isQueryKeyScopeBound === true) {
    if (hasSettledOutcome) {
      return buildSettledEvaluation(prev, snap, dataTs, errorTs, false);
    }
    return buildPendingEvaluation(
      prev,
      snap,
      true,
      snap.isPlaceholderData ? prev.settledScopeKey : undefined,
      activeScopeChanged,
    );
  }

  const allowExplicitEmptyWithoutKey =
    snap.status === "success" &&
    !snap.isPlaceholderData &&
    snap.data === null &&
    snap.explicitDataScopeKey === snap.scopeKey;
  const sameDataRefAndTimestamp =
    snap.data !== undefined &&
    !allowExplicitEmptyWithoutKey &&
    Object.is(snap.data, prev.settledData) &&
    dataTs === prev.settledDataUpdatedAt;
  const sameErrorRefAndTimestamp =
    snap.status === "error" &&
    snap.error !== null &&
    Object.is(snap.error, prev.settledError) &&
    errorTs === prev.settledErrorUpdatedAt;
  const looksLikeLeakedPreviousCache = sameDataRefAndTimestamp || sameErrorRefAndTimestamp;

  if (hasSettledOutcome && !looksLikeLeakedPreviousCache) {
    return buildSettledEvaluation(prev, snap, dataTs, errorTs, false);
  }

  return buildPendingEvaluation(
    prev,
    snap,
    true,
    snap.isPlaceholderData || looksLikeLeakedPreviousCache ? prev.settledScopeKey : undefined,
    activeScopeChanged,
  );
}
