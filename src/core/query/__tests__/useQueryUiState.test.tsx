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

    // Separate client with same-millisecond pre-populated cache for Tenant A and Tenant B.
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
    } finally {
      Object.defineProperty(window.navigator, "onLine", {
        configurable: true,
        value: originalOnline,
      });
    }
  });
});
