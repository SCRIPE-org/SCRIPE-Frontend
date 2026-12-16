/**
 * Unified Semantic Query UI-State Resolver (UX-DEC-02)
 *
 * Pure, framework-thin resolver mapping TanStack Query v5 observer state plus
 * security-scope and context-readiness inputs onto 10 authoritative UI states
 * without ever misclassifying disabled queries as loading (`FE-044`), leaking
 * cross-scope placeholder data, or flashing `confirmed-empty` prior to success.
 */

import {
  defaultIsQueryPayloadEmpty,
  doesQueryKeyIdentifyScope,
  isQueryForbiddenError,
  keepPreviousDataWithinScope,
} from "./queryUiStateHelpers";
import {
  SEMANTIC_QUERY_UI_STATES,
  type ResolveQueryUiStateInput,
  type ResolvedQueryUiState,
  type SemanticQueryUiState,
} from "./queryUiStateTypes";

/** Re-exported canonical UX-DEC-02 state list for direct resolver imports. */
export { SEMANTIC_QUERY_UI_STATES };

/** Re-exported helper utilities for direct resolver imports. */
export {
  defaultIsQueryPayloadEmpty,
  doesQueryKeyIdentifyScope,
  isQueryForbiddenError,
  keepPreviousDataWithinScope,
};

/** Re-exported resolver input and output contracts for direct imports. */
export type {
  QueryUiStateSource,
  ResolveQueryUiStateInput,
  ResolvedQueryUiState,
  SemanticQueryUiState,
} from "./queryUiStateTypes";

interface BuildResolvedOptions<TData, TError> {
  state: SemanticQueryUiState;
  safeData: TData | undefined;
  error: TError | null;
  scopeKey: string | null | undefined;
  hasStaleError?: boolean;
  isEmpty?: boolean;
  isFetching?: boolean;
  isRefetching?: boolean;
  isStale?: boolean;
  isOffline?: boolean;
  isPlaceholderData?: boolean;
}

function buildResolvedState<TData, TError>(
  opts: BuildResolvedOptions<TData, TError>,
): ResolvedQueryUiState<TData, TError> {
  const { state } = opts;
  return {
    state,
    safeData: opts.safeData,
    error: opts.error,
    isWaitingContext: state === "waiting-context",
    isIdleDisabled: state === "idle-disabled",
    isInitialLoading: state === "initial-loading",
    isScopeSwitching: state === "scope-switch",
    isReady: state === "ready",
    isBackgroundRefresh: state === "background-refresh",
    isConfirmedEmpty: state === "confirmed-empty",
    isDenied: state === "denied",
    isOfflineCache: state === "offline-cache",
    isError: state === "error",
    hasStaleError: Boolean(opts.hasStaleError),
    isEmpty: Boolean(opts.isEmpty),
    isFetching: Boolean(opts.isFetching),
    isRefetching: Boolean(opts.isRefetching),
    isStale: Boolean(opts.isStale),
    isOffline: Boolean(opts.isOffline),
    isPlaceholderData: Boolean(opts.isPlaceholderData),
    scopeKey: opts.scopeKey,
  };
}

/**
 * Resolves a TanStack Query observer state plus security-scope metadata into one of
 * the 10 canonical `UX-DEC-02` semantic UI states using strict security-first precedence.
 */
export function resolveQueryUiState<TData = unknown, TError = unknown>(
  input: ResolveQueryUiStateInput<TData, TError>,
): ResolvedQueryUiState<TData, TError> {
  const enabled = input.enabled ?? true;
  const isContextReady = input.isContextReady ?? true;
  const isFetching = input.fetchStatus === "fetching" || Boolean(input.isFetching);
  const isOffline = Boolean(input.isOffline) || input.fetchStatus === "paused";
  const isPlaceholderData = Boolean(input.isPlaceholderData);
  const hasPayload = input.data !== undefined;
  const isSuccess = input.status === "success";
  const hasExplicitScopeMismatch =
    input.scopeKey !== undefined &&
    input.dataScopeKey !== undefined &&
    input.scopeKey !== input.dataScopeKey;
  const isQueryKeyMismatch =
    input.queryKey !== undefined &&
    input.scopeKey !== undefined &&
    !doesQueryKeyIdentifyScope(input.queryKey, input.scopeKey, input.extractScopeKey);
  const hasMissingProvenance = Boolean(
    input.requireScopeProvenance &&
    input.scopeKey !== undefined &&
    (input.queryKey === undefined || isQueryKeyMismatch),
  );
  const hasUnverifiedPlaceholder = Boolean(
    input.scopeKey !== undefined &&
    isPlaceholderData &&
    hasPayload &&
    input.dataScopeKey !== input.scopeKey,
  );
  const hasScopeMismatch = Boolean(
    input.isScopeSwitching ||
    hasExplicitScopeMismatch ||
    isQueryKeyMismatch ||
    hasMissingProvenance ||
    hasUnverifiedPlaceholder,
  );
  // Keep disabled queries in `idle-disabled` unless explicitly flagged `isScopeSwitching`,
  // while suppressing out-of-scope errors via `hasScopeMismatch` on `denied`.
  const isScopeSwitching = enabled ? hasScopeMismatch : Boolean(input.isScopeSwitching);
  const { scopeKey } = input;
  // Suppress observer errors known to belong to another/transitioning scope regardless of precedence.
  const scopedError = hasScopeMismatch ? null : input.error;

  if (!isContextReady) {
    return buildResolvedState<TData, TError>({
      state: "waiting-context",
      safeData: undefined,
      error: null,
      isOffline,
      scopeKey,
    });
  }

  if (input.isDenied) {
    return buildResolvedState<TData, TError>({
      state: "denied",
      safeData: undefined,
      error: scopedError,
      isFetching,
      isOffline,
      scopeKey,
    });
  }

  if (isScopeSwitching) {
    return buildResolvedState<TData, TError>({
      state: "scope-switch",
      safeData: undefined,
      error: null,
      isFetching,
      isOffline,
      scopeKey,
    });
  }

  if (!enabled) {
    return buildResolvedState<TData, TError>({
      state: "idle-disabled",
      safeData: undefined,
      error: null,
      isOffline,
      scopeKey,
    });
  }

  if (isQueryForbiddenError(scopedError)) {
    return buildResolvedState<TData, TError>({
      state: "denied",
      safeData: undefined,
      error: scopedError,
      isFetching,
      isOffline,
      scopeKey,
    });
  }

  if (isOffline && (!input.allowOfflineCache || !hasPayload || isPlaceholderData)) {
    return buildResolvedState<TData, TError>({
      state: "error",
      safeData: undefined,
      error: scopedError,
      isFetching,
      isOffline: true,
      scopeKey,
    });
  }

  // Evaluate payload emptiness only after all withholding gates confirm safe context/scope access.
  const isEmptyPayload = hasPayload
    ? (input.isEmpty ?? defaultIsQueryPayloadEmpty)(input.data as TData)
    : false;

  if (isOffline && hasPayload) {
    return buildResolvedState<TData, TError>({
      state: "offline-cache",
      safeData: input.data,
      error: scopedError,
      hasStaleError: input.status === "error",
      isEmpty: isEmptyPayload,
      isFetching,
      isStale: true,
      isOffline: true,
      scopeKey,
    });
  }

  if (input.status === "error" && (!hasPayload || isPlaceholderData || isEmptyPayload)) {
    return buildResolvedState<TData, TError>({
      state: "error",
      safeData: undefined,
      error: scopedError,
      isFetching,
      isOffline,
      scopeKey,
    });
  }

  if (
    (isFetching && !hasPayload) ||
    (input.status === "pending" && (!hasPayload || isEmptyPayload))
  ) {
    return buildResolvedState<TData, TError>({
      state: "initial-loading",
      safeData: undefined,
      error: null,
      isFetching,
      isOffline,
      scopeKey,
    });
  }

  if (isSuccess && !isPlaceholderData && hasPayload && isEmptyPayload) {
    return buildResolvedState<TData, TError>({
      state: "confirmed-empty",
      safeData: input.data,
      error: null,
      isEmpty: true,
      isFetching,
      isRefetching: isFetching,
      isStale: Boolean(input.isStale),
      isOffline,
      scopeKey,
    });
  }

  if (hasPayload && !isEmptyPayload) {
    if (isFetching) {
      return buildResolvedState<TData, TError>({
        state: "background-refresh",
        safeData: input.data,
        error: scopedError,
        hasStaleError: input.status === "error",
        isFetching: true,
        isRefetching: true,
        isStale: Boolean(input.isStale) || input.status === "error" || isPlaceholderData,
        isOffline,
        isPlaceholderData,
        scopeKey,
      });
    }

    if (isSuccess || (input.status === "error" && !isPlaceholderData)) {
      return buildResolvedState<TData, TError>({
        state: "ready",
        safeData: input.data,
        error: scopedError,
        hasStaleError: input.status === "error",
        isRefetching: false,
        isStale: Boolean(input.isStale) || input.status === "error" || isPlaceholderData,
        isOffline,
        isPlaceholderData,
        scopeKey,
      });
    }
  }

  return buildResolvedState<TData, TError>({
    state: "initial-loading",
    safeData: undefined,
    error: null,
    isFetching,
    isOffline,
    scopeKey,
  });
}
