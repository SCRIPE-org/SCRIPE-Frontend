import { describe, expect, it, vi } from "vitest";
import {
  SEMANTIC_QUERY_UI_STATES,
  resolveQueryUiState,
  type ResolveQueryUiStateInput,
} from "../resolveQueryUiState";

function baseInput<TData = string[], TError = Error>(
  overrides: Partial<ResolveQueryUiStateInput<TData, TError>> = {},
): ResolveQueryUiStateInput<TData, TError> {
  return {
    status: "pending",
    fetchStatus: "idle",
    data: undefined,
    error: null,
    enabled: true,
    isContextReady: true,
    isPlaceholderData: false,
    isStale: false,
    ...overrides,
  };
}

describe("resolveQueryUiState — UX-DEC-02 10-state truth table", () => {
  it("exposes all 10 canonical semantic states and toggles one state boolean at a time", () => {
    expect(SEMANTIC_QUERY_UI_STATES).toEqual([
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
    ]);

    const cases: Array<[string, ResolveQueryUiStateInput<string[], unknown>]> = [
      ["waiting-context", baseInput({ isContextReady: false })],
      ["idle-disabled", baseInput({ enabled: false, status: "pending", fetchStatus: "idle" })],
      ["initial-loading", baseInput({ status: "pending", fetchStatus: "fetching" })],
      [
        "scope-switch",
        baseInput({
          status: "success",
          data: ["tenant-a-row"],
          scopeKey: "tenant-b",
          dataScopeKey: "tenant-a",
        }),
      ],
      ["ready", baseInput({ status: "success", data: ["row-1"] })],
      [
        "background-refresh",
        baseInput({ status: "success", fetchStatus: "fetching", data: ["row-1"] }),
      ],
      ["confirmed-empty", baseInput<string[]>({ status: "success", data: [] })],
      ["denied", baseInput({ isDenied: true, status: "success", data: ["secret"] })],
      [
        "offline-cache",
        baseInput({
          status: "success",
          fetchStatus: "paused",
          data: ["cached-row"],
          allowOfflineCache: true,
        }),
      ],
      ["error", baseInput({ status: "error", error: new Error("boom") })],
    ];

    for (const [expectedState, input] of cases) {
      const resolved = resolveQueryUiState(input);
      expect(resolved.state).toBe(expectedState);
      const activeFlags = [
        resolved.isWaitingContext,
        resolved.isIdleDisabled,
        resolved.isInitialLoading,
        resolved.isScopeSwitching,
        resolved.isReady,
        resolved.isBackgroundRefresh,
        resolved.isConfirmedEmpty,
        resolved.isDenied,
        resolved.isOfflineCache,
        resolved.isError,
      ].filter(Boolean);
      expect(activeFlags).toHaveLength(1);
    }
  });

  it("enforces waiting-context before loading, isDenied, 403 error, empty, or leaked data", () => {
    const stale403 = Object.assign(new Error("stale-403"), { status: 403 });
    const res = resolveQueryUiState(
      baseInput({
        isContextReady: false,
        enabled: false,
        isDenied: true,
        status: "success",
        data: ["pre-hydration-leak"],
        error: stale403,
      }),
    );

    expect(res.state).toBe("waiting-context");
    expect(res.isWaitingContext).toBe(true);
    expect(res.isDenied).toBe(false);
    expect(res.safeData).toBeUndefined();
    expect(res.error).toBeNull();
    expect(res.isInitialLoading).toBe(false);
    expect(res.isConfirmedEmpty).toBe(false);

    // Once context IS ready, explicit RBAC denial beats `!enabled`, while `!enabled` beats stale 403 error.
    const postHydrationDenied = resolveQueryUiState(
      baseInput({ isContextReady: true, enabled: false, isDenied: true, data: ["row"] }),
    );
    expect(postHydrationDenied.state).toBe("denied");
    expect(postHydrationDenied.safeData).toBeUndefined();

    const disabledWithStale403 = resolveQueryUiState(
      baseInput({ isContextReady: true, enabled: false, isDenied: false, error: stale403 }),
    );
    expect(disabledWithStale403.state).toBe("idle-disabled");
    expect(disabledWithStale403.error).toBeNull();
  });

  it("keeps disabled queries in idle-disabled even when TanStack status is pending (FE-044)", () => {
    const res = resolveQueryUiState(
      baseInput({
        enabled: false,
        status: "pending",
        fetchStatus: "idle",
        data: ["stale-row"],
      }),
    );

    expect(res.state).toBe("idle-disabled");
    expect(res.isIdleDisabled).toBe(true);
    expect(res.isInitialLoading).toBe(false);
    expect(res.isConfirmedEmpty).toBe(false);
    expect(res.safeData).toBeUndefined();
  });

  it("never flashes confirmed-empty while pending, placeholder, or errored", () => {
    const pendingEmpty = resolveQueryUiState(
      baseInput({ status: "pending", fetchStatus: "fetching", data: [] }),
    );
    expect(pendingEmpty.state).toBe("initial-loading");
    expect(pendingEmpty.isConfirmedEmpty).toBe(false);

    const placeholderEmpty = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "idle",
        isPlaceholderData: true,
        data: [],
      }),
    );
    expect(placeholderEmpty.state).toBe("initial-loading");
    expect(placeholderEmpty.isConfirmedEmpty).toBe(false);

    const erroredEmpty = resolveQueryUiState(
      baseInput({
        status: "error",
        fetchStatus: "idle",
        data: [],
        error: new Error("timeout"),
      }),
    );
    expect(erroredEmpty.state).toBe("error");
    expect(erroredEmpty.safeData).toBeUndefined();
  });

  it("distinguishes confirmed-empty across PaginatedResult, null, collections, and detail objects", () => {
    const paginatedEmpty = resolveQueryUiState(
      baseInput({
        status: "success",
        data: { items: [], pagination: { itemsCount: 0, pageSize: 10, pagesCount: 0 } },
      }),
    );
    expect(paginatedEmpty.state).toBe("confirmed-empty");
    expect(paginatedEmpty.isEmpty).toBe(true);

    const nullEmpty = resolveQueryUiState(baseInput<null>({ status: "success", data: null }));
    expect(nullEmpty.state).toBe("confirmed-empty");

    // Detail entity carrying an empty nested sub-array (even with pagination) must stay `ready`.
    const compactDetailEntity = resolveQueryUiState(
      baseInput({
        status: "success",
        data: { id: "detail-a", items: [] },
      }),
    );
    expect(compactDetailEntity.state).toBe("ready");
    expect(compactDetailEntity.isConfirmedEmpty).toBe(false);
    expect(compactDetailEntity.isEmpty).toBe(false);

    const paginatedDetailEntity = resolveQueryUiState(
      baseInput({
        status: "success",
        data: { id: "order-1", items: [], pagination: { page: 1 } },
      }),
    );
    expect(paginatedDetailEntity.state).toBe("ready");
    expect(paginatedDetailEntity.isConfirmedEmpty).toBe(false);

    const detailEntity = resolveQueryUiState(
      baseInput({
        status: "success",
        data: { id: "ord-1", code: "ORD-01", total: 100, items: [] },
      }),
    );
    expect(detailEntity.state).toBe("ready");
    expect(detailEntity.isEmpty).toBe(false);
  });

  it("strips cross-scope data on scope mismatch and strips protected data on 403 denial", () => {
    const mismatch = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "fetching",
        scopeKey: "tenant-b",
        dataScopeKey: "tenant-a",
        data: ["tenant-a-secret"],
        error: new Error("tenant-a-error"),
      }),
    );
    expect(mismatch.state).toBe("scope-switch");
    expect(mismatch.safeData).toBeUndefined();
    expect(mismatch.error).toBeNull();

    const apiService403 = Object.assign(new Error("Forbidden"), {
      status: 403,
      details: { statusCode: 403, errorCode: "Identity.PermissionDenied" },
    });
    const denied = resolveQueryUiState(
      baseInput({ status: "error", data: ["cached-secret"], error: apiService403 }),
    );
    expect(denied.state).toBe("denied");
    expect(denied.isDenied).toBe(true);
    expect(denied.safeData).toBeUndefined();
    expect(denied.error).toBe(apiService403);

    const err500 = Object.assign(new Error("Server error"), { status: 500 });
    const genericError = resolveQueryUiState(
      baseInput({ status: "error", fetchStatus: "idle", error: err500 }),
    );
    expect(genericError.state).toBe("error");
    expect(genericError.isDenied).toBe(false);
  });

  it("surfaces hasStaleError with isRefetching: false while preserving valid same-scope data on idle failure", () => {
    const netErr = new Error("503 upstream unavailable");
    const staleReady = resolveQueryUiState(
      baseInput({
        status: "error",
        fetchStatus: "idle",
        data: ["safe-row-1"],
        error: netErr,
        isPlaceholderData: false,
      }),
    );
    expect(staleReady).toMatchObject({
      state: "ready",
      hasStaleError: true,
      isStale: true,
      isRefetching: false,
      isFetching: false,
      safeData: ["safe-row-1"],
      error: netErr,
    });

    const stalePlaceholder = resolveQueryUiState(
      baseInput({
        status: "error",
        fetchStatus: "idle",
        data: ["placeholder-row"],
        error: netErr,
        isPlaceholderData: true,
      }),
    );
    expect(stalePlaceholder.state).toBe("error");
    expect(stalePlaceholder.safeData).toBeUndefined();

    // Idle same-scope placeholder data must preserve `isPlaceholderData: true` while actual results report `false`.
    const idlePlaceholderReady = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "idle",
        data: ["placeholder-row"],
        isPlaceholderData: true,
      }),
    );
    expect(idlePlaceholderReady.state).toBe("ready");
    expect(idlePlaceholderReady.isPlaceholderData).toBe(true);
    expect(idlePlaceholderReady.isStale).toBe(true);

    const idleSettledReady = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "idle",
        data: ["settled-row"],
        isPlaceholderData: false,
      }),
    );
    expect(idleSettledReady.state).toBe("ready");
    expect(idleSettledReady.isPlaceholderData).toBe(false);
  });

  it("enforces fail-closed offline handling unless allowOfflineCache is explicitly opted in", () => {
    const coldOffline = resolveQueryUiState(
      baseInput({ status: "pending", fetchStatus: "paused", isOffline: true }),
    );
    expect(coldOffline.state).toBe("error");
    expect(coldOffline.isOffline).toBe(true);
    expect(coldOffline.safeData).toBeUndefined();

    const optedInOffline = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "paused",
        data: ["cached-row"],
        allowOfflineCache: true,
        isOffline: true,
      }),
    );
    expect(optedInOffline.state).toBe("offline-cache");
    expect(optedInOffline.isStale).toBe(true);
    expect(optedInOffline.safeData).toEqual(["cached-row"]);

    const switchedWhileOffline = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "paused",
        data: ["tenant-a-cached"],
        scopeKey: "tenant-b",
        dataScopeKey: "tenant-a",
        allowOfflineCache: true,
        isOffline: true,
      }),
    );
    expect(switchedWhileOffline.state).toBe("scope-switch");
    expect(switchedWhileOffline.safeData).toBeUndefined();

    // Settled cached data while offline MUST be withheld unless `allowOfflineCache: true` is opted in.
    const unconsentedOfflineSuccess = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "idle",
        data: ["cached-row"],
        isOffline: true,
      }),
    );
    expect(unconsentedOfflineSuccess.state).toBe("error");
    expect(unconsentedOfflineSuccess.isOffline).toBe(true);
    expect(unconsentedOfflineSuccess.safeData).toBeUndefined();

    const unconsentedOfflineEmpty = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "paused",
        data: [],
        allowOfflineCache: false,
        isOffline: true,
      }),
    );
    expect(unconsentedOfflineEmpty.state).toBe("error");
    expect(unconsentedOfflineEmpty.isConfirmedEmpty).toBe(false);
    expect(unconsentedOfflineEmpty.safeData).toBeUndefined();

    const offlinePlaceholderBlocked = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "paused",
        data: ["placeholder-row"],
        isPlaceholderData: true,
        allowOfflineCache: true,
        isOffline: true,
      }),
    );
    expect(offlinePlaceholderBlocked.state).toBe("error");
    expect(offlinePlaceholderBlocked.safeData).toBeUndefined();
  });

  it("suppresses out-of-scope errors even when denied takes state precedence", () => {
    const tenantAApiError = Object.assign(new Error("Tenant A private detail"), {
      status: 500,
      details: { tenant: "tenant-a", entity: "secret" },
    });

    const deniedOnScopeMismatch = resolveQueryUiState(
      baseInput({
        isDenied: true,
        status: "error",
        scopeKey: "tenant-b",
        dataScopeKey: "tenant-a",
        data: ["tenant-a-secret"],
        error: tenantAApiError,
      }),
    );
    expect(deniedOnScopeMismatch.state).toBe("denied");
    expect(deniedOnScopeMismatch.isDenied).toBe(true);
    expect(deniedOnScopeMismatch.safeData).toBeUndefined();
    expect(deniedOnScopeMismatch.error).toBeNull();

    const deniedOnSwitching = resolveQueryUiState(
      baseInput({
        isDenied: true,
        isScopeSwitching: true,
        status: "error",
        scopeKey: "tenant-b",
        error: tenantAApiError,
      }),
    );
    expect(deniedOnSwitching.state).toBe("denied");
    expect(deniedOnSwitching.safeData).toBeUndefined();
    expect(deniedOnSwitching.error).toBeNull();

    const inScopeDenied = resolveQueryUiState(
      baseInput({
        isDenied: true,
        status: "error",
        scopeKey: "tenant-b",
        dataScopeKey: "tenant-b",
        error: tenantAApiError,
      }),
    );
    expect(inScopeDenied.state).toBe("denied");
    expect(inScopeDenied.safeData).toBeUndefined();
    expect(inScopeDenied.error).toBe(tenantAApiError);
  });

  it("enforces queryKey scope provenance directly in resolveQueryUiState and when disabled + denied", () => {
    const mismatchQueryKey = resolveQueryUiState(
      baseInput({
        status: "success",
        fetchStatus: "idle",
        data: ["tenant-a-secret"],
        scopeKey: "tenant-b",
        dataScopeKey: "tenant-b",
        queryKey: ["records", "__scope", "tenant-a"],
      }),
    );
    expect(mismatchQueryKey.state).toBe("scope-switch");
    expect(mismatchQueryKey.safeData).toBeUndefined();

    const tenantAError = Object.assign(new Error("Tenant A private detail"), { status: 500 });
    const disabledDeniedMismatch = resolveQueryUiState(
      baseInput({
        enabled: false,
        isDenied: true,
        status: "error",
        scopeKey: "tenant-b",
        queryKey: ["records", "__scope", "tenant-a"],
        error: tenantAError,
      }),
    );
    expect(disabledDeniedMismatch.state).toBe("denied");
    expect(disabledDeniedMismatch.safeData).toBeUndefined();
    expect(disabledDeniedMismatch.error).toBeNull();
  });

  it("fences unverified legacy placeholder data and preserves idle-disabled on disabled foreign payloads", () => {
    const unverifiedPlaceholder = resolveQueryUiState(
      baseInput({
        status: "pending",
        fetchStatus: "fetching",
        data: ["legacy-tenant-a-row"],
        isPlaceholderData: true,
        scopeKey: "tenant-b",
        queryKey: ["records", "__scope", "tenant-b"],
        requireScopeProvenance: true,
      }),
    );
    expect(unverifiedPlaceholder.state).toBe("scope-switch");
    expect(unverifiedPlaceholder.safeData).toBeUndefined();

    const verifiedPlaceholder = resolveQueryUiState(
      baseInput({
        status: "pending",
        fetchStatus: "fetching",
        data: ["tenant-b-page-1"],
        isPlaceholderData: true,
        scopeKey: "tenant-b",
        dataScopeKey: "tenant-b",
        queryKey: ["records", "__scope", "tenant-b"],
        requireScopeProvenance: true,
      }),
    );
    expect(verifiedPlaceholder.state).toBe("background-refresh");
    expect(verifiedPlaceholder.safeData).toEqual(["tenant-b-page-1"]);

    const disabledForeign = resolveQueryUiState(
      baseInput({
        enabled: false,
        status: "success",
        fetchStatus: "idle",
        data: ["tenant-a-row"],
        scopeKey: "tenant-b",
        dataScopeKey: "tenant-a",
      }),
    );
    expect(disabledForeign.state).toBe("idle-disabled");
    expect(disabledForeign.safeData).toBeUndefined();
    expect(disabledForeign.error).toBeNull();
  });

  it("never invokes custom isEmpty predicate when safeData is withheld behind gating states", () => {
    const isEmpty = vi.fn((rows: string[]) => rows.length === 0);
    const hiddenCases: Array<ResolveQueryUiStateInput<string[], Error>> = [
      baseInput({ isContextReady: false, status: "success", data: ["unhydrated"], isEmpty }),
      baseInput({ isDenied: true, status: "success", data: ["denied"], isEmpty }),
      baseInput({
        status: "success",
        data: ["foreign"],
        scopeKey: "tenant-b",
        queryKey: ["records", "__scope", "tenant-a"],
        isEmpty,
      }),
      baseInput({ enabled: false, status: "success", data: ["disabled"], isEmpty }),
      baseInput({
        status: "error",
        data: ["forbidden-cached"],
        error: Object.assign(new Error("Forbidden"), { status: 403 }),
        isEmpty,
      }),
      baseInput({
        isOffline: true,
        allowOfflineCache: false,
        status: "success",
        data: ["offline-unconsented"],
        isEmpty,
      }),
    ];

    for (const hiddenInput of hiddenCases) {
      const resolved = resolveQueryUiState(hiddenInput);
      expect(resolved.safeData).toBeUndefined();
    }
    expect(isEmpty).not.toHaveBeenCalled();

    const ready = resolveQueryUiState(baseInput({ status: "success", data: ["allowed"], isEmpty }));
    expect(ready.state).toBe("ready");
    expect(isEmpty).toHaveBeenCalledTimes(1);
    expect(isEmpty).toHaveBeenCalledWith(["allowed"]);
  });
});
