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
  /** True if context readiness dropped since the last settled non-placeholder outcome. */
  sawContextResetSinceSettle?: boolean;
  /** Most recent foreign `dataScopeKey` observed with a payload/error while fenced or disabled. */
  foreignOwnerScopeKey?: string | null | undefined;
  /** Payload reference captured when `foreignOwnerScopeKey` was observed. */
  foreignOwnerData?: unknown;
  /** Error reference captured when `foreignOwnerScopeKey` was observed. */
  foreignOwnerError?: unknown;
  /** Positive `dataUpdatedAt` captured alongside `foreignOwnerData`. */
  foreignOwnerDataUpdatedAt?: number | undefined;
  /** Positive `errorUpdatedAt` captured alongside `foreignOwnerError`. */
  foreignOwnerErrorUpdatedAt?: number | undefined;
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
  sawContextResetSinceSettle: false,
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

function captureForeignProvenance(
  prev: ScopeTransitionTracker,
  snap: ScopeTrackerSnapshot,
  dataTs: number | undefined,
  errorTs: number | undefined,
): ScopeTransitionTracker {
  if (snap.data === undefined && !(snap.status === "error" && snap.error !== null)) {
    return prev;
  }
  return {
    ...prev,
    foreignOwnerScopeKey: snap.explicitDataScopeKey,
    foreignOwnerData: snap.data,
    foreignOwnerError: snap.error,
    foreignOwnerDataUpdatedAt: snap.data !== undefined ? dataTs : undefined,
    foreignOwnerErrorUpdatedAt: snap.error !== null ? errorTs : undefined,
  };
}

function isSameSnapshot(
  currentValue: unknown,
  recordedValue: unknown,
  currentTs: number | undefined,
  recordedTs: number | undefined,
  allowNull = true,
): boolean {
  if (currentValue === undefined || recordedValue === undefined) {
    return false;
  }
  if (!allowNull && (currentValue === null || recordedValue === null)) {
    return false;
  }
  return Object.is(currentValue, recordedValue) && currentTs === recordedTs;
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
      sawContextResetSinceSettle: false,
      foreignOwnerScopeKey: undefined,
      foreignOwnerData: undefined,
      foreignOwnerError: undefined,
      foreignOwnerDataUpdatedAt: undefined,
      foreignOwnerErrorUpdatedAt: undefined,
    },
    switching: false,
    dataScopeKey: snap.scopeKey,
  };
}

/** Compares primitive transition and foreign-owner metadata without triggering deep payload loops. */
export function hasScopeTrackerChanged(
  prev: ScopeTransitionTracker,
  next: ScopeTransitionTracker,
): boolean {
  return (
    next.activeScopeKey !== prev.activeScopeKey ||
    next.settledScopeKey !== prev.settledScopeKey ||
    next.settledDataUpdatedAt !== prev.settledDataUpdatedAt ||
    next.settledErrorUpdatedAt !== prev.settledErrorUpdatedAt ||
    next.sawUnsettledInActiveScope !== prev.sawUnsettledInActiveScope ||
    next.sawContextResetSinceSettle !== prev.sawContextResetSinceSettle ||
    next.foreignOwnerScopeKey !== prev.foreignOwnerScopeKey ||
    next.foreignOwnerDataUpdatedAt !== prev.foreignOwnerDataUpdatedAt ||
    next.foreignOwnerErrorUpdatedAt !== prev.foreignOwnerErrorUpdatedAt
  );
}

/** Evaluates scope transitions during render and fences foreign or stale cache snapshots. */
export function computeNextScopeTracker(
  prev: ScopeTransitionTracker,
  snap: ScopeTrackerSnapshot,
): ScopeTrackerEvaluation {
  if (!snap.isContextReady) {
    // Retain prior settled & foreign ownership across context resets while invalidating inherited placeholder trust.
    return {
      nextTracker: {
        ...prev,
        activeScopeKey: undefined,
        sawUnsettledInActiveScope: false,
        sawContextResetSinceSettle: true,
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
  const baseWithForeign = hasForeignExplicitOwner
    ? captureForeignProvenance(prev, snap, dataTs, errorTs)
    : prev;

  // Provably unscoped or mismatching cache keys must never be promoted or unlocked via `dataScopeKey`.
  if (snap.isQueryKeyScopeBound === false) {
    return snap.enabled
      ? buildPendingEvaluation(
          baseWithForeign,
          snap,
          true,
          baseWithForeign.settledScopeKey,
          activeScopeChanged,
        )
      : buildDisabledEvaluation(baseWithForeign, snap.scopeKey);
  }

  // Known foreign explicit ownership must stay recorded across disabled/placeholder/key-bound renders.
  if (hasForeignExplicitOwner) {
    if (!snap.enabled) {
      return buildDisabledEvaluation(baseWithForeign, snap.scopeKey);
    }
    if (hasSettledOutcome) {
      return {
        nextTracker: {
          ...baseWithForeign,
          activeScopeKey: snap.scopeKey,
          settledScopeKey: snap.explicitDataScopeKey,
          settledData: snap.data,
          settledError: snap.error,
          settledDataUpdatedAt: snap.status === "success" ? dataTs : undefined,
          settledErrorUpdatedAt: snap.status === "error" ? errorTs : undefined,
          sawUnsettledInActiveScope: false,
          sawContextResetSinceSettle: false,
        },
        switching: true,
        dataScopeKey: snap.explicitDataScopeKey,
      };
    }
    return buildPendingEvaluation(
      baseWithForeign,
      snap,
      true,
      snap.explicitDataScopeKey,
      activeScopeChanged,
    );
  }

  // Fence surviving foreign snapshots even if a later render omits `dataScopeKey` or binds `queryKey`.
  const hasRecordedForeignOwner =
    prev.foreignOwnerScopeKey !== undefined && prev.foreignOwnerScopeKey !== snap.scopeKey;
  const matchesRecordedForeignProvenance =
    hasRecordedForeignOwner &&
    snap.explicitDataScopeKey !== snap.scopeKey &&
    (isSameSnapshot(snap.data, prev.foreignOwnerData, dataTs, prev.foreignOwnerDataUpdatedAt) ||
      (snap.status === "error" &&
        isSameSnapshot(
          snap.error,
          prev.foreignOwnerError,
          errorTs,
          prev.foreignOwnerErrorUpdatedAt,
          false,
        )));

  if (matchesRecordedForeignProvenance) {
    return snap.enabled
      ? buildPendingEvaluation(prev, snap, true, prev.foreignOwnerScopeKey, activeScopeChanged)
      : buildDisabledEvaluation(prev, snap.scopeKey);
  }

  if (!hasPriorSettledScope || scopeMatchesSettled) {
    if (hasSettledOutcome) {
      return buildSettledEvaluation(prev, snap, dataTs, errorTs, true);
    }
    if (!snap.enabled) {
      return buildDisabledEvaluation(prev, snap.scopeKey);
    }
    const isVerifiedPlaceholder =
      snap.isPlaceholderData &&
      snap.data !== undefined &&
      (snap.explicitDataScopeKey === snap.scopeKey ||
        (scopeMatchesSettled &&
          !prev.sawContextResetSinceSettle &&
          prev.settledData !== undefined &&
          Object.is(snap.data, prev.settledData)));
    const isUnverifiedPlaceholder =
      snap.isPlaceholderData && snap.data !== undefined && !isVerifiedPlaceholder;
    return buildPendingEvaluation(
      prev,
      snap,
      isUnverifiedPlaceholder,
      snap.isPlaceholderData ? (isVerifiedPlaceholder ? snap.scopeKey : undefined) : snap.scopeKey,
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
    !allowExplicitEmptyWithoutKey &&
    isSameSnapshot(snap.data, prev.settledData, dataTs, prev.settledDataUpdatedAt);
  const sameErrorRefAndTimestamp =
    snap.status === "error" &&
    isSameSnapshot(snap.error, prev.settledError, errorTs, prev.settledErrorUpdatedAt, false);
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
