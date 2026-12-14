import { describe, expect, it } from "vitest";
import {
  SEMANTIC_QUERY_UI_STATES,
  defaultIsQueryPayloadEmpty,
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

  it("enforces waiting-context before loading, empty, or leaked data", () => {
    const res = resolveQueryUiState(
      baseInput({
        isContextReady: false,
        status: "success",
        data: ["pre-hydration-leak"],
        error: new Error("stale-error"),
      }),
    );

    expect(res.state).toBe("waiting-context");
    expect(res.isWaitingContext).toBe(true);
    expect(res.safeData).toBeUndefined();
    expect(res.error).toBeNull();
    expect(res.isInitialLoading).toBe(false);
    expect(res.isConfirmedEmpty).toBe(false);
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
        status: "pending",
        fetchStatus: "fetching",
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

    // Detail entity carrying an empty nested sub-array must stay `ready`, not `confirmed-empty`.
    const detailEntity = resolveQueryUiState(
      baseInput({
        status: "success",
        data: { id: "ord-1", code: "ORD-01", total: 100, items: [] },
      }),
    );
    expect(detailEntity.state).toBe("ready");
    expect(detailEntity.isEmpty).toBe(false);
    expect(defaultIsQueryPayloadEmpty(new Map())).toBe(true);
    expect(defaultIsQueryPayloadEmpty("   ")).toBe(true);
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

  it("surfaces hasStaleError while preserving valid same-scope data on background failure", () => {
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
    expect(staleReady.state).toBe("ready");
    expect(staleReady.hasStaleError).toBe(true);
    expect(staleReady.isStale).toBe(true);
    expect(staleReady.safeData).toEqual(["safe-row-1"]);
    expect(staleReady.error).toBe(netErr);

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
  });
});
