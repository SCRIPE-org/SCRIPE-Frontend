/**
 * Canonical Type Definitions for the Unified Semantic Query UI-State Contract (UX-DEC-02)
 */

/**
 * Exhaustive list of canonical UX-DEC-02 semantic query UI states.
 */
export const SEMANTIC_QUERY_UI_STATES = [
  "waiting-context",
  "idle-disabled",
  "initial-loading",
  "scope-switch",
  "ready",
  "background-refresh",
  "confirmed-empty",
  "denied",
  "offline-cache",
  "error",
] as const;

/**
 * Canonical 10-state UX-DEC-02 semantic UI classification for asynchronous queries.
 */
export type SemanticQueryUiState = (typeof SEMANTIC_QUERY_UI_STATES)[number];

/**
 * Minimal structural projection of a TanStack Query v5 observer result consumed by
 * the UI-state contract. Compatible with `UseQueryResult` without tight coupling.
 */
export interface QueryUiStateSource<TData = unknown, TError = unknown> {
  /** TanStack Query data lifecycle status. */
  status: "pending" | "error" | "success";
  /** TanStack Query network fetch status. */
  fetchStatus: "fetching" | "paused" | "idle";
  /** Latest payload held by the query observer (may be placeholder data). */
  data: TData | undefined;
  /** Latest error held by the query observer, if any. */
  error: TError | null;
  /** Explicit fetching flag (defaults to `fetchStatus === "fetching"`). */
  isFetching?: boolean;
  /** True when `data` comes from `placeholderData` rather than the active key's own fetch. */
  isPlaceholderData?: boolean;
  /** True when cached data is considered stale by the query observer. */
  isStale?: boolean;
  /** Epoch timestamp (ms) when `data` was last updated (`0` when never resolved). */
  dataUpdatedAt?: number;
  /** Epoch timestamp (ms) when `error` was last updated (`0` when never errored). */
  errorUpdatedAt?: number;
  /** Optional cache key associated with this query observer for provenance checks. */
  queryKey?: readonly unknown[];
}

/**
 * Hook and resolver configuration options governing readiness, scope safety, and offline behavior.
 */
export interface UseQueryUiStateOptions<TData = unknown> {
  /** Whether the query is enabled (`false` yields `"idle-disabled"` rather than loading). */
  enabled?: boolean;
  /** Whether auth/session/tenant scope context has hydrated (`false` yields `"waiting-context"`). */
  isContextReady?: boolean;
  /** Active security scope identifier for the view (e.g., tenant or actor+tenant scope). */
  scopeKey?: string | null;
  /** Scope identifier that owns the current `data` payload, when known. */
  dataScopeKey?: string | null;
  /**
   * Optional TanStack `queryKey` for cache-key provenance checks. Forward the actual query key
   * (with a `__scope`/`__tenant` marker, `{ tenantId | scopeKey | tenantScope }` metadata, or
   * `extractScopeKey`) whenever queries share cache entries across remounts or late writes.
   */
  queryKey?: readonly unknown[];
  /**
   * Optional custom scope extractor paired with `queryKey` (matching `keepPreviousDataWithinScope`).
   */
  extractScopeKey?: (queryKey: readonly unknown[]) => unknown;
  /**
   * When `true` alongside a non-`undefined` `scopeKey`, requires `queryKey` provenance to positively
   * verify scope binding (fencing keyless or unverified observers as `"scope-switch"`).
   */
  requireScopeProvenance?: boolean;
  /** Explicit override indicating an active transition between security scopes. */
  isScopeSwitching?: boolean;
  /** Explicit permission/authorization refusal override for the current scope. */
  isDenied?: boolean;
  /** Custom emptiness predicate for domain-specific payloads (e.g., metrics or summary objects). */
  isEmpty?: (data: TData) => boolean;
  /** Opt-in flag allowing cached same-scope data to display while offline (`false` by default). */
  allowOfflineCache?: boolean;
  /** Explicit offline signal override; combined with `fetchStatus === "paused"`. */
  isOffline?: boolean;
}

/**
 * Full input payload accepted by {@link resolveQueryUiState}.
 */
export type ResolveQueryUiStateInput<TData = unknown, TError = unknown> = QueryUiStateSource<
  TData,
  TError
> &
  UseQueryUiStateOptions<TData>;

/**
 * Resolved UX-DEC-02 semantic UI state and scope-fenced payload view.
 */
export interface ResolvedQueryUiState<TData = unknown, TError = unknown> {
  /** Authoritative semantic UI state for rendering decisions. */
  readonly state: SemanticQueryUiState;
  /** Safe same-scope payload (`undefined` whenever withheld for security or readiness). */
  readonly safeData: TData | undefined;
  /** Error scoped to the active context (`null` when suppressed prior to context or during switch). */
  readonly error: TError | null;
  /** True when `state === "waiting-context"`. */
  readonly isWaitingContext: boolean;
  /** True when `state === "idle-disabled"`. */
  readonly isIdleDisabled: boolean;
  /** True when `state === "initial-loading"`. */
  readonly isInitialLoading: boolean;
  /** True when `state === "scope-switch"`. */
  readonly isScopeSwitching: boolean;
  /** True when `state === "ready"`. */
  readonly isReady: boolean;
  /** True when `state === "background-refresh"`. */
  readonly isBackgroundRefresh: boolean;
  /** True when `state === "confirmed-empty"`. */
  readonly isConfirmedEmpty: boolean;
  /** True when `state === "denied"`. */
  readonly isDenied: boolean;
  /** True when `state === "offline-cache"`. */
  readonly isOfflineCache: boolean;
  /** True when `state === "error"`. */
  readonly isError: boolean;
  /** True when valid same-scope data remains visible after a background refresh failure. */
  readonly hasStaleError: boolean;
  /** True when `safeData` is defined and evaluates as empty. */
  readonly isEmpty: boolean;
  /** True when an underlying network fetch is actively in progress. */
  readonly isFetching: boolean;
  /** True when previously settled same-scope data is visible while a refetch is actively in progress. */
  readonly isRefetching: boolean;
  /** True when data is stale, cached offline, or backed by a refresh error. */
  readonly isStale: boolean;
  /** True when offline or network-paused conditions apply. */
  readonly isOffline: boolean;
  /** True when `safeData` originates from same-scope placeholder data. */
  readonly isPlaceholderData: boolean;
  /** Security scope key associated with this resolved view state, if provided. */
  readonly scopeKey: string | null | undefined;
}
