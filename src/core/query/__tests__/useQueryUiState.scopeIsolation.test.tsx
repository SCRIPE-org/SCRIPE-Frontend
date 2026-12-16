import React from "react";
import { describe, expect, it } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useQueryUiState } from "..";

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });
}

function createWrapper(client: QueryClient) {
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useQueryUiState — cross-scope containment & hydration fences", () => {
  it("fences leaked cache when a query forgets scopeKey and handles same-ms warm cache cleanly", async () => {
    const client = createTestClient();
    const { result: unscopedResult, rerender: rerenderUnscoped } = renderHook(
      ({ scopeKey }: { scopeKey: string }) => {
        const query = useQuery({
          queryKey: ["unscoped-buggy-key"],
          queryFn: async () => ["tenant-a-secret"],
        });
        return useQueryUiState(query, { isContextReady: true, scopeKey });
      },
      { wrapper: createWrapper(client), initialProps: { scopeKey: "tenant-a" } },
    );

    await waitFor(() => expect(unscopedResult.current.state).toBe("ready"));
    rerenderUnscoped({ scopeKey: "tenant-b" });
    expect(unscopedResult.current.state).toBe("scope-switch");
    expect(unscopedResult.current.safeData).toBeUndefined();

    const warmClient = createTestClient();
    warmClient.setQueryData(["warm", "__scope", "tenant-a"], ["row-a"]);
    warmClient.setQueryData(["warm", "__scope", "tenant-b"], ["row-b"]);
    const { result: warmResult, rerender: rerenderWarm } = renderHook(
      ({ scopeKey }: { scopeKey: string }) => {
        const query = useQuery({
          queryKey: ["warm", "__scope", scopeKey],
          staleTime: Infinity,
          queryFn: async () => [],
        });
        return useQueryUiState(query, { isContextReady: true, scopeKey });
      },
      { wrapper: createWrapper(warmClient), initialProps: { scopeKey: "tenant-a" } },
    );

    expect(warmResult.current.state).toBe("ready");
    expect(warmResult.current.safeData).toEqual(["row-a"]);

    rerenderWarm({ scopeKey: "tenant-b" });
    expect(warmResult.current.state).toBe("ready");
    expect(warmResult.current.safeData).toEqual(["row-b"]);
  });

  it("prevents PBAC hydration flash and fences tenant-A -> disabled tenant-B -> enabled transition", () => {
    const sharedRows = ["tenant-a-only"];
    const { result, rerender } = renderHook(
      (props: {
        isContextReady: boolean;
        enabled: boolean;
        isDenied: boolean;
        scopeKey: string | null;
        data: string[] | undefined;
        status: "pending" | "success";
      }) =>
        useQueryUiState(
          { status: props.status, fetchStatus: "idle", data: props.data, error: null },
          {
            isContextReady: props.isContextReady,
            enabled: props.enabled,
            isDenied: props.isDenied,
            scopeKey: props.scopeKey,
          },
        ),
      {
        initialProps: {
          isContextReady: false,
          enabled: false,
          isDenied: true,
          scopeKey: null as string | null,
          data: undefined as string[] | undefined,
          status: "pending" as "pending" | "success",
        },
      },
    );

    expect(result.current.state).toBe("waiting-context");
    expect(result.current.isDenied).toBe(false);

    rerender({
      isContextReady: true,
      enabled: true,
      isDenied: false,
      scopeKey: "tenant-a",
      data: sharedRows,
      status: "success",
    });
    expect(result.current.state).toBe("ready");

    rerender({
      isContextReady: true,
      enabled: false,
      isDenied: false,
      scopeKey: "tenant-b",
      data: sharedRows,
      status: "success",
    });
    expect(result.current.state).toBe("idle-disabled");
    expect(result.current.safeData).toBeUndefined();

    rerender({
      isContextReady: true,
      enabled: true,
      isDenied: false,
      scopeKey: "tenant-b",
      data: sharedRows,
      status: "success",
    });
    expect(result.current.state).toBe("scope-switch");
    expect(result.current.safeData).toBeUndefined();
  });

  it("handles scope-bound null payloads without sticking while rejecting unscoped queryKeys regardless of dataScopeKey, late updates, or remounts", async () => {
    // 1. Scope-bound queryKey returning `null` with omitted timestamps resolves to confirmed-empty on A -> B.
    const scopedNullHook = renderHook(
      ({ scopeKey }: { scopeKey: string }) =>
        useQueryUiState(
          { status: "success", fetchStatus: "idle", data: null, error: null },
          { isContextReady: true, scopeKey, queryKey: ["warm", "__scope", scopeKey] },
        ),
      { initialProps: { scopeKey: "tenant-a" } },
    );
    expect(scopedNullHook.result.current.state).toBe("confirmed-empty");

    scopedNullHook.rerender({ scopeKey: "tenant-b" });
    expect(scopedNullHook.result.current.state).toBe("confirmed-empty");
    expect(scopedNullHook.result.current.safeData).toBeNull();

    // 2. Source omitting timestamps and queryKey, with explicit dataScopeKey matching scopeKey on `null`, settles cleanly.
    const explicitEmptyHook = renderHook(
      ({ scopeKey }: { scopeKey: string }) =>
        useQueryUiState(
          { status: "success", fetchStatus: "idle", data: null, error: null },
          { isContextReady: true, scopeKey, dataScopeKey: scopeKey },
        ),
      { initialProps: { scopeKey: "tenant-a" } },
    );
    expect(explicitEmptyHook.result.current.state).toBe("confirmed-empty");

    explicitEmptyHook.rerender({ scopeKey: "tenant-b" });
    expect(explicitEmptyHook.result.current.state).toBe("confirmed-empty");
    expect(explicitEmptyHook.result.current.safeData).toBeNull();

    // 3. Unscoped queryKey CANNOT be unlocked by explicit `dataScopeKey`, late updates, readiness resets, or remounts.
    const unscopedClient = createTestClient();
    unscopedClient.setQueryData(["unscoped-shared"], ["tenant-a-row"]);
    const mount1 = renderHook(
      ({ scopeKey, isContextReady }: { scopeKey: string; isContextReady: boolean }) => {
        const query = useQuery({
          queryKey: ["unscoped-shared"],
          staleTime: Infinity,
          queryFn: async () => ["late-tenant-a-update"],
        });
        return {
          ...useQueryUiState(query, {
            isContextReady,
            scopeKey,
            dataScopeKey: scopeKey,
            queryKey: ["unscoped-shared"],
          }),
          observedData: query.data,
        };
      },
      {
        wrapper: createWrapper(unscopedClient),
        initialProps: { scopeKey: "tenant-a", isContextReady: true },
      },
    );
    expect(mount1.result.current.state).toBe("scope-switch");
    expect(mount1.result.current.safeData).toBeUndefined();

    mount1.rerender({ scopeKey: "tenant-b", isContextReady: false });
    expect(mount1.result.current.state).toBe("waiting-context");

    mount1.rerender({ scopeKey: "tenant-b", isContextReady: true });
    expect(mount1.result.current.state).toBe("scope-switch");
    expect(mount1.result.current.safeData).toBeUndefined();

    // Even a late cache mutation on the unscoped shared key stays fenced under tenant-b.
    unscopedClient.setQueryData(["unscoped-shared"], ["late-tenant-a-update"]);
    await waitFor(() =>
      expect(mount1.result.current.observedData).toEqual(["late-tenant-a-update"]),
    );
    expect(mount1.result.current.state).toBe("scope-switch");
    expect(mount1.result.current.safeData).toBeUndefined();

    // Unmount and remount under tenant-b with surviving unscoped cache still stays fenced.
    mount1.unmount();
    const mount2 = renderHook(
      () => {
        const query = useQuery({
          queryKey: ["unscoped-shared"],
          staleTime: Infinity,
          queryFn: async () => ["late-tenant-a-update"],
        });
        return useQueryUiState(query, {
          isContextReady: true,
          scopeKey: "tenant-b",
          dataScopeKey: "tenant-b",
          queryKey: ["unscoped-shared"],
        });
      },
      { wrapper: createWrapper(unscopedClient) },
    );
    expect(mount2.result.current.state).toBe("scope-switch");
    expect(mount2.result.current.safeData).toBeUndefined();

    // 4. Even without queryKey, non-null identical cached payload cannot be unlocked by `dataScopeKey` alone.
    const sameRefPayload = ["tenant-a-secret"];
    const nonNullFallbackHook = renderHook(
      ({ scopeKey }: { scopeKey: string }) =>
        useQueryUiState(
          { status: "success", fetchStatus: "idle", data: sameRefPayload, error: null },
          { isContextReady: true, scopeKey, dataScopeKey: scopeKey },
        ),
      { initialProps: { scopeKey: "tenant-a" } },
    );
    expect(nonNullFallbackHook.result.current.state).toBe("ready");
    nonNullFallbackHook.rerender({ scopeKey: "tenant-b" });
    expect(nonNullFallbackHook.result.current.state).toBe("scope-switch");
    expect(nonNullFallbackHook.result.current.safeData).toBeUndefined();
  });

  it("suppresses out-of-scope errors on denied scope transitions in the React hook", () => {
    const tenantAApiError = Object.assign(new Error("Tenant A leaked response"), {
      status: 500,
    });

    const { result, rerender } = renderHook(
      (props: {
        scopeKey: string;
        isDenied: boolean;
        status: "success" | "error";
        error: Error | null;
      }) =>
        useQueryUiState(
          {
            status: props.status,
            fetchStatus: "idle",
            data: undefined,
            error: props.error,
            errorUpdatedAt: props.error ? 1000 : 0,
          },
          {
            isContextReady: true,
            scopeKey: props.scopeKey,
            isDenied: props.isDenied,
          },
        ),
      {
        initialProps: {
          scopeKey: "tenant-a",
          isDenied: false,
          status: "error" as "success" | "error",
          error: tenantAApiError as Error | null,
        },
      },
    );
    expect(result.current.state).toBe("error");
    expect(result.current.error).toBe(tenantAApiError);

    rerender({
      scopeKey: "tenant-b",
      isDenied: true,
      status: "error",
      error: tenantAApiError,
    });
    expect(result.current.state).toBe("denied");
    expect(result.current.safeData).toBeUndefined();
    expect(result.current.error).toBeNull();
  });

  it("enforces observer-vs-option queryKey conflicts, preserves explicit null owner, records A1->A2 updates without timestamps, and suppresses disabled denied mismatch errors", () => {
    // 1. Conflicting `sourceQueryKey` (tenant-a) vs `optionQueryKey` (tenant-b) must reject.
    const conflictHook = renderHook(() =>
      useQueryUiState(
        {
          status: "success",
          fetchStatus: "idle",
          data: ["tenant-a-rows"],
          error: null,
          queryKey: ["records", "__scope", "tenant-a"],
        },
        {
          isContextReady: true,
          scopeKey: "tenant-b",
          queryKey: ["records", "__scope", "tenant-b"],
        },
      ),
    );
    expect(conflictHook.result.current.state).toBe("scope-switch");
    expect(conflictHook.result.current.safeData).toBeUndefined();

    // 2. Explicitly supplied `dataScopeKey: null` must be preserved (never coerced to inferred scopeKey).
    const explicitNullHook = renderHook(() =>
      useQueryUiState(
        { status: "success", fetchStatus: "idle", data: ["unknown-owner-rows"], error: null },
        { isContextReady: true, scopeKey: "tenant-b", dataScopeKey: null },
      ),
    );
    expect(explicitNullHook.result.current.state).toBe("scope-switch");
    expect(explicitNullHook.result.current.safeData).toBeUndefined();

    // 3. Same-scope A1 -> A2 updates without timestamps are recorded at commit and fenced on switch to B.
    const a1 = ["tenant-a-1"];
    const a2 = ["tenant-a-2"];
    const noTsUpdateHook = renderHook(
      ({ scopeKey, data }: { scopeKey: string; data: string[] }) =>
        useQueryUiState(
          { status: "success", fetchStatus: "idle", data, error: null },
          { isContextReady: true, scopeKey },
        ),
      { initialProps: { scopeKey: "tenant-a", data: a1 } },
    );
    expect(noTsUpdateHook.result.current.state).toBe("ready");
    noTsUpdateHook.rerender({ scopeKey: "tenant-a", data: a2 });
    expect(noTsUpdateHook.result.current.safeData).toBe(a2);
    noTsUpdateHook.rerender({ scopeKey: "tenant-b", data: a2 });
    expect(noTsUpdateHook.result.current.state).toBe("scope-switch");
    expect(noTsUpdateHook.result.current.safeData).toBeUndefined();

    // 4. Disabled + denied with mismatching queryKey must suppress raw cross-scope error.
    const tenantAErr = Object.assign(new Error("Tenant A leaked response"), { status: 500 });
    const disabledDeniedHook = renderHook(() =>
      useQueryUiState(
        { status: "error", fetchStatus: "idle", data: undefined, error: tenantAErr },
        {
          isContextReady: true,
          enabled: false,
          isDenied: true,
          scopeKey: "tenant-b",
          queryKey: ["records", "__scope", "tenant-a"],
        },
      ),
    );
    expect(disabledDeniedHook.result.current.state).toBe("denied");
    expect(disabledDeniedHook.result.current.safeData).toBeUndefined();
    expect(disabledDeniedHook.result.current.error).toBeNull();

    // 5. `requireScopeProvenance: true` fences keyless observers and allows verified scope-bound queryKeys.
    const strictKeylessHook = renderHook(() =>
      useQueryUiState(
        { status: "success", fetchStatus: "idle", data: ["unverified-rows"], error: null },
        { isContextReady: true, scopeKey: "tenant-b", requireScopeProvenance: true },
      ),
    );
    expect(strictKeylessHook.result.current.state).toBe("scope-switch");
    expect(strictKeylessHook.result.current.safeData).toBeUndefined();

    const strictKeyedHook = renderHook(() =>
      useQueryUiState(
        { status: "success", fetchStatus: "idle", data: ["verified-b-rows"], error: null },
        {
          isContextReady: true,
          scopeKey: "tenant-b",
          queryKey: ["records", "__scope", "tenant-b"],
          requireScopeProvenance: true,
        },
      ),
    );
    expect(strictKeyedHook.result.current.state).toBe("ready");
    expect(strictKeyedHook.result.current.safeData).toEqual(["verified-b-rows"]);

    // 6. Disabled foreign explicit ownership (even without timestamps) fences cache once re-enabled.
    const foreignPayload = ["tenant-a-private"];
    const disabledToEnabledHook = renderHook(
      ({ enabled, dataScopeKey }: { enabled: boolean; dataScopeKey?: string }) =>
        useQueryUiState(
          { status: "success", fetchStatus: "idle", data: foreignPayload, error: null },
          {
            isContextReady: true,
            enabled,
            scopeKey: "tenant-b",
            queryKey: ["records", "__scope", "tenant-b"],
            dataScopeKey,
          },
        ),
      { initialProps: { enabled: false, dataScopeKey: "tenant-a" as string | undefined } },
    );
    expect(disabledToEnabledHook.result.current.state).toBe("idle-disabled");
    expect(disabledToEnabledHook.result.current.safeData).toBeUndefined();
    disabledToEnabledHook.rerender({ enabled: true, dataScopeKey: undefined });
    expect(disabledToEnabledHook.result.current.state).toBe("scope-switch");
    expect(disabledToEnabledHook.result.current.safeData).toBeUndefined();

    // 7. Foreign payload on a scope-bound key stays fenced after omitting `dataScopeKey` until new data arrives.
    const boundKeyForeignHook = renderHook(
      ({
        data,
        dataScopeKey,
        dataUpdatedAt,
      }: {
        data: string[];
        dataScopeKey?: string;
        dataUpdatedAt: number;
      }) =>
        useQueryUiState(
          { status: "success", fetchStatus: "idle", data, error: null, dataUpdatedAt },
          {
            isContextReady: true,
            scopeKey: "tenant-b",
            queryKey: ["records", "__scope", "tenant-b"],
            dataScopeKey,
          },
        ),
      {
        initialProps: {
          data: foreignPayload,
          dataScopeKey: "tenant-a" as string | undefined,
          dataUpdatedAt: 100,
        },
      },
    );
    expect(boundKeyForeignHook.result.current.state).toBe("scope-switch");
    boundKeyForeignHook.rerender({
      data: foreignPayload,
      dataScopeKey: undefined,
      dataUpdatedAt: 100,
    });
    expect(boundKeyForeignHook.result.current.state).toBe("scope-switch");
    expect(boundKeyForeignHook.result.current.safeData).toBeUndefined();
    boundKeyForeignHook.rerender({
      data: ["tenant-b-fresh"],
      dataScopeKey: undefined,
      dataUpdatedAt: 200,
    });
    expect(boundKeyForeignHook.result.current.state).toBe("ready");
    expect(boundKeyForeignHook.result.current.safeData).toEqual(["tenant-b-fresh"]);

    // 8. Legacy unverified placeholder data after context readiness recovery stays fenced behind `scope-switch`.
    const placeholderTransitionHook = renderHook(
      ({
        isContextReady,
        scopeKey,
        status,
        fetchStatus,
        isPlaceholderData,
        data,
      }: {
        isContextReady: boolean;
        scopeKey: string | null;
        status: "pending" | "success";
        fetchStatus: "fetching" | "idle";
        isPlaceholderData: boolean;
        data: string[] | undefined;
      }) =>
        useQueryUiState(
          { status, fetchStatus, data, error: null, isPlaceholderData },
          {
            isContextReady,
            scopeKey,
            queryKey: scopeKey ? ["records", "__scope", scopeKey] : undefined,
            requireScopeProvenance: true,
          },
        ),
      {
        initialProps: {
          isContextReady: false,
          scopeKey: null as string | null,
          status: "success" as "pending" | "success",
          fetchStatus: "idle" as "fetching" | "idle",
          isPlaceholderData: false,
          data: foreignPayload as string[] | undefined,
        },
      },
    );
    expect(placeholderTransitionHook.result.current.state).toBe("waiting-context");
    placeholderTransitionHook.rerender({
      isContextReady: true,
      scopeKey: "tenant-b",
      status: "pending",
      fetchStatus: "fetching",
      isPlaceholderData: true,
      data: foreignPayload,
    });
    expect(placeholderTransitionHook.result.current.state).toBe("scope-switch");
    expect(placeholderTransitionHook.result.current.safeData).toBeUndefined();

    // 9. Conflicting scope declarations within the same queryKey stay fenced.
    const conflictingKeyHook = renderHook(() =>
      useQueryUiState(
        { status: "success", fetchStatus: "idle", data: ["tenant-a-rows"], error: null },
        {
          isContextReady: true,
          scopeKey: "tenant-b",
          queryKey: ["records", "__scope", "tenant-b", { tenantId: "tenant-a" }],
        },
      ),
    );
    expect(conflictingKeyHook.result.current.state).toBe("scope-switch");
    expect(conflictingKeyHook.result.current.safeData).toBeUndefined();

    // 10. Prior B settlement must NOT vouch for unowned foreign placeholder rows after readiness resets.
    const tenantBRows = ["tenant-b-settled"];
    const postResetSettledBHook = renderHook(
      ({
        isContextReady,
        status,
        fetchStatus,
        isPlaceholderData,
        data,
        enabled,
      }: {
        isContextReady: boolean;
        status: "pending" | "success";
        fetchStatus: "fetching" | "idle";
        isPlaceholderData: boolean;
        data: string[] | undefined;
        enabled: boolean;
      }) =>
        useQueryUiState(
          { status, fetchStatus, data, error: null, isPlaceholderData },
          {
            isContextReady,
            enabled,
            scopeKey: "tenant-b",
            queryKey: ["records", "__scope", "tenant-b"],
            requireScopeProvenance: true,
          },
        ),
      {
        initialProps: {
          isContextReady: true,
          status: "success" as "pending" | "success",
          fetchStatus: "idle" as "fetching" | "idle",
          isPlaceholderData: false,
          data: tenantBRows as string[] | undefined,
          enabled: true,
        },
      },
    );
    expect(postResetSettledBHook.result.current.state).toBe("ready");
    postResetSettledBHook.rerender({
      isContextReady: false,
      status: "success",
      fetchStatus: "idle",
      isPlaceholderData: false,
      data: foreignPayload,
      enabled: true,
    });
    expect(postResetSettledBHook.result.current.state).toBe("waiting-context");
    postResetSettledBHook.rerender({
      isContextReady: true,
      status: "success",
      fetchStatus: "fetching",
      isPlaceholderData: true,
      data: foreignPayload,
      enabled: true,
    });
    expect(postResetSettledBHook.result.current.state).toBe("scope-switch");
    expect(postResetSettledBHook.result.current.safeData).toBeUndefined();

    // 11. Disabled unverified placeholders stay `idle-disabled` rather than surfacing `scope-switch`.
    const disabledPlaceholderHook = renderHook(() =>
      useQueryUiState(
        {
          status: "pending",
          fetchStatus: "idle",
          data: foreignPayload,
          error: null,
          isPlaceholderData: true,
        },
        {
          isContextReady: true,
          enabled: false,
          scopeKey: "tenant-b",
          queryKey: ["records", "__scope", "tenant-b"],
        },
      ),
    );
    expect(disabledPlaceholderHook.result.current.state).toBe("idle-disabled");
    expect(disabledPlaceholderHook.result.current.safeData).toBeUndefined();
  });
});
