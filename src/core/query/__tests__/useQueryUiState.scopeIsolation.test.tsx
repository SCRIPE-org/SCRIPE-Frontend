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
});
