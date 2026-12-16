import React from "react";
import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import {
  QueryClient,
  QueryClientProvider,
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";
import { keepPreviousDataWithinScope, useQueryUiState, type UseQueryUiStateOptions } from "..";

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

describe("useQueryUiState — TanStack Query lifecycle & cross-tenant scope fencing", () => {
  it("transitions waiting-context -> initial-loading -> ready -> background-refresh -> confirmed-empty", async () => {
    const client = createTestClient();
    let payload: string[] = ["lead-1", "lead-2"];
    let resolvePending!: (rows: string[]) => void;

    const { result, rerender } = renderHook(
      ({ isContextReady, scopeKey }: { isContextReady: boolean; scopeKey: string | null }) => {
        const query = useQuery({
          queryKey: ["crm", "leads", "__scope", scopeKey],
          enabled: isContextReady,
          queryFn: () =>
            new Promise<string[]>((resolve) => {
              resolvePending = resolve;
            }),
        });
        return useQueryUiState(query, { isContextReady, enabled: isContextReady, scopeKey });
      },
      {
        wrapper: createWrapper(client),
        initialProps: { isContextReady: false, scopeKey: null as string | null },
      },
    );

    expect(result.current.state).toBe("waiting-context");
    expect(result.current.safeData).toBeUndefined();

    rerender({ isContextReady: true, scopeKey: "tenant-a" });
    expect(result.current.state).toBe("initial-loading");
    expect(result.current.safeData).toBeUndefined();

    await act(async () => {
      resolvePending(payload);
    });
    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.safeData).toEqual(["lead-1", "lead-2"]);

    // Background refresh preserves safe same-scope rows while refetching.
    payload = [];
    act(() => {
      void client.invalidateQueries({ queryKey: ["crm", "leads", "__scope", "tenant-a"] });
    });
    await waitFor(() => expect(result.current.state).toBe("background-refresh"));
    expect(result.current.safeData).toEqual(["lead-1", "lead-2"]);

    await act(async () => {
      resolvePending(payload);
    });
    await waitFor(() => expect(result.current.state).toBe("confirmed-empty"));
    expect(result.current.safeData).toEqual([]);
  });

  it("keeps disabled queries in idle-disabled instead of infinite loading (FE-044)", async () => {
    const client = createTestClient();
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => {
        const query = useQuery({
          queryKey: ["crm", "pipelines", "__scope", "tenant-a"],
          enabled,
          queryFn: async () => ["pipeline-1"],
        });
        return useQueryUiState(query, {
          isContextReady: true,
          enabled,
          scopeKey: "tenant-a",
        });
      },
      { wrapper: createWrapper(client), initialProps: { enabled: false } },
    );

    expect(result.current.state).toBe("idle-disabled");
    expect(result.current.isInitialLoading).toBe(false);
    expect(result.current.isConfirmedEmpty).toBe(false);
    expect(result.current.safeData).toBeUndefined();

    rerender({ enabled: true });
    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.safeData).toEqual(["pipeline-1"]);
  });

  it("strips cross-tenant placeholder data immediately during scope-switch", async () => {
    const client = createTestClient();
    let resolveTenantB!: (rows: string[]) => void;

    const { result, rerender } = renderHook(
      ({ scopeKey }: { scopeKey: string }) => {
        const query = useQuery({
          queryKey: ["crm", "accounts", "__tenant", scopeKey],
          // Intentionally pass legacy keepPreviousData to prove the hook strips cross-tenant leakage.
          placeholderData: keepPreviousData,
          queryFn: () => {
            if (scopeKey === "tenant-a") {
              return Promise.resolve(["tenant-a-account"]);
            }
            return new Promise<string[]>((resolve) => {
              resolveTenantB = resolve;
            });
          },
        });
        return useQueryUiState(query, { isContextReady: true, scopeKey });
      },
      { wrapper: createWrapper(client), initialProps: { scopeKey: "tenant-a" } },
    );

    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.safeData).toEqual(["tenant-a-account"]);

    rerender({ scopeKey: "tenant-b" });
    expect(result.current.state).toBe("scope-switch");
    expect(result.current.safeData).toBeUndefined();

    await act(async () => {
      resolveTenantB(["tenant-b-account"]);
    });
    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.safeData).toEqual(["tenant-b-account"]);
  });

  it("preserves same-scope pagination rows as background-refresh with keepPreviousDataWithinScope", async () => {
    const client = createTestClient();
    let resolvePage2!: (rows: string[]) => void;

    const { result, rerender } = renderHook(
      ({ page }: { page: number }) => {
        const scopeKey = "tenant-a";
        const query = useQuery({
          queryKey: ["crm", "deals", "__scope", scopeKey, { page }],
          placeholderData: keepPreviousDataWithinScope<string[]>(scopeKey),
          queryFn: () => {
            if (page === 1) return Promise.resolve(["deal-p1"]);
            return new Promise<string[]>((resolve) => {
              resolvePage2 = resolve;
            });
          },
        });
        return useQueryUiState(query, { isContextReady: true, scopeKey });
      },
      { wrapper: createWrapper(client), initialProps: { page: 1 } },
    );

    await waitFor(() => expect(result.current.state).toBe("ready"));
    rerender({ page: 2 });
    expect(result.current.state).toBe("background-refresh");
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.safeData).toEqual(["deal-p1"]);

    await act(async () => {
      resolvePage2(["deal-p2"]);
    });
    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.isPlaceholderData).toBe(false);
    expect(result.current.safeData).toEqual(["deal-p2"]);
  });

  it("classifies 403 refusal as denied, supports opt-in offline-cache, and avoids re-render loops on inline mocks", async () => {
    const client = createTestClient();
    const { result: deniedResult } = renderHook(
      () => {
        const query = useQuery({
          queryKey: ["compliance", "dsr", "__scope", "tenant-a"],
          queryFn: async () => {
            throw Object.assign(new Error("Forbidden"), { status: 403 });
          },
        });
        return useQueryUiState(query, { isContextReady: true, scopeKey: "tenant-a" });
      },
      { wrapper: createWrapper(client) },
    );

    await waitFor(() => expect(deniedResult.current.state).toBe("denied"));
    expect(deniedResult.current.safeData).toBeUndefined();

    // Reactive online/offline transition + inline object stability guard.
    const originalOnline = window.navigator.onLine;
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: false });
    try {
      const { result: offlineResult } = renderHook(
        (opts: UseQueryUiStateOptions<{ label: string }>) =>
          useQueryUiState(
            { status: "success", fetchStatus: "idle", data: { label: "inline" }, error: null },
            opts,
          ),
        {
          initialProps: {
            isContextReady: true,
            scopeKey: "tenant-a",
            allowOfflineCache: true,
          },
        },
      );
      expect(offlineResult.current.state).toBe("offline-cache");
      expect(offlineResult.current.safeData).toEqual({ label: "inline" });

      // Without `allowOfflineCache: true`, offline hook renders MUST withhold cached rows as `error`.
      const { result: unconsentedOffline } = renderHook(() =>
        useQueryUiState(
          { status: "success", fetchStatus: "idle", data: ["secret-offline-row"], error: null },
          { isContextReady: true, scopeKey: "tenant-a" },
        ),
      );
      expect(unconsentedOffline.current.state).toBe("error");
      expect(unconsentedOffline.current.safeData).toBeUndefined();

      // Repeated inline Error literals without errorUpdatedAt must not trigger render loops.
      const { result: inlineErrorHook, rerender: rerenderInlineError } = renderHook(
        ({ tick }: { tick: number }) =>
          useQueryUiState(
            {
              status: "error",
              fetchStatus: "idle",
              data: undefined,
              error: new Error("inline-stable-error"),
            },
            { isContextReady: true, scopeKey: tick >= 0 ? "tenant-a" : "tenant-a" },
          ),
        { initialProps: { tick: 0 } },
      );
      rerenderInlineError({ tick: 1 });
      expect(inlineErrorHook.current.state).toBe("error");
      expect(inlineErrorHook.current.error?.message).toBe("inline-stable-error");

      // Deeply nested (16 levels) fresh inline objects without timestamps must not trigger render loops.
      const makeDeepObject = (depth: number): Record<string, unknown> =>
        depth === 0 ? { leaf: "ok" } : { nested: makeDeepObject(depth - 1) };
      const { result: deepHook, rerender: rerenderDeep } = renderHook(
        ({ tick }: { tick: number }) =>
          useQueryUiState(
            { status: "success", fetchStatus: "idle", data: makeDeepObject(16), error: null },
            { isContextReady: true, scopeKey: "tenant-a", allowOfflineCache: tick >= 0 },
          ),
        { initialProps: { tick: 0 } },
      );
      rerenderDeep({ tick: 1 });
      rerenderDeep({ tick: 2 });
      expect(deepHook.current.state).toBe("offline-cache");
    } finally {
      Object.defineProperty(window.navigator, "onLine", {
        configurable: true,
        value: originalOnline,
      });
    }
  });
});
