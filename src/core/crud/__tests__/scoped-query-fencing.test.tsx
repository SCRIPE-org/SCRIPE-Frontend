import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContextScopeStaleError, advanceContextCacheEpoch } from "@core/cache";
import { useGenericMutations } from "@core/crud/hooks/useGenericMutations";
import { useGenericQuery } from "@core/crud/hooks/useGenericQuery";
import type { PaginatedResult } from "@core/crud/types";
import { useAppStore } from "@core/store/useAppStore";
import { User } from "@modules/auth/core/domain/entities/User";

const mockTenantState = {
  currentTenantId: null as string | null,
  isLoading: false,
  isPlatform: false,
};

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockTenantState.currentTenantId,
  useOptionalTenantContext: () => ({
    currentTenant: mockTenantState.currentTenantId
      ? { id: mockTenantState.currentTenantId, name: "Tenant" }
      : null,
    isInTenantWorld: Boolean(mockTenantState.currentTenantId),
    breadcrumbs: [],
    isLoading: mockTenantState.isLoading,
    isPlatform: mockTenantState.isPlatform,
    contextType: mockTenantState.isPlatform ? "platform" : null,
    enterTenantWorld: vi.fn(),
    exitTenantWorld: vi.fn(),
    navigateToBreadcrumb: vi.fn(),
    canEnterTenantWorld: true,
    canSwitchMembership: true,
    canSwitchContext: true,
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    operationSuccess: vi.fn(),
    operationError: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: "en",
  }),
}));

interface LeadRow {
  id: string;
  name: string;
}

function makeWrapper(client: QueryClient) {
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

function buildUser(id: string, username: string, tenantId: string | null): User {
  return new User({
    id,
    username,
    firstName: username,
    lastName: "User",
    phoneNumber: "+1000000000",
    adminTypeName: "Admin",
    tenantId,
  });
}

describe("useGenericQuery & useGenericMutations 5-plane cache fencing", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    window.sessionStorage.clear();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    mockTenantState.currentTenantId = "tenant-alpha";
    mockTenantState.isLoading = false;
    mockTenantState.isPlatform = false;
    useAppStore.setState({
      user: buildUser("u-1", "alice", "tenant-alpha"),
      isAuthenticated: true,
      isAuthTransitioning: false,
      _hasHydrated: true,
      permissions: ["CRM.Leads.Read"],
      roles: [
        {
          roleId: "r-admin",
          roleName: "Tenant Admin",
          roleCode: "TENANT_ADMIN",
          inheritedPermissions: [],
        },
      ],
      restrictedFields: {},
    });
  });

  it("stays disabled when authenticated tenant context is unresolved instead of falling back to host/platform", async () => {
    mockTenantState.currentTenantId = null;
    mockTenantState.isPlatform = false;
    useAppStore.setState({
      user: buildUser("u-1", "alice", null),
      isAuthenticated: true,
      _hasHydrated: true,
    });

    const fetcher = vi.fn(async (): Promise<PaginatedResult<LeadRow>> => ({
      items: [{ id: "bad", name: "Host Leak" }],
      pagination: { itemsCount: 1, pageSize: 10, page: 1, pagesCount: 1 },
    }));

    const { result } = renderHook(
      () => useGenericQuery<LeadRow>(["crm", "leads"], fetcher, { page: 1, pageSize: 10 }),
      { wrapper: makeWrapper(queryClient) },
    );

    await act(async () => {
      await Promise.resolve();
    });
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.fetchStatus).toBe("idle");
    const serializedKeys = JSON.stringify(
      queryClient
        .getQueryCache()
        .getAll()
        .map((q) => q.queryKey),
    );
    expect(serializedKeys).not.toContain('"host"');
    expect(serializedKeys).not.toContain('"platform"');
  });

  it("prevents previous-tenant placeholder bleed and fences late-resolving Tenant A payloads", async () => {
    let resolveAlphaLate: ((v: PaginatedResult<LeadRow>) => void) | null = null;
    let callIndex = 0;
    const fetcher = vi.fn((): Promise<PaginatedResult<LeadRow>> => {
      callIndex += 1;
      if (callIndex === 1) {
        return Promise.resolve({
          items: [{ id: "a-1", name: "Alpha Initial" }],
          pagination: { itemsCount: 1, pageSize: 10, page: 1, pagesCount: 1 },
        });
      }
      if (callIndex === 2)
        return new Promise((resolve) => {
          resolveAlphaLate = resolve;
        });
      return new Promise(() => {});
    });

    const { result, rerender } = renderHook(
      ({ page }: { page: number }) =>
        useGenericQuery<LeadRow>(["crm", "leads"], fetcher, { page, pageSize: 10 }),
      { initialProps: { page: 1 }, wrapper: makeWrapper(queryClient) },
    );
    await waitFor(() => expect(result.current.data?.items[0]?.id).toBe("a-1"));

    // Bump epoch mid-flight BEFORE observer swaps keys so stale payload rejection is asserted directly
    rerender({ page: 2 });
    await waitFor(() => expect(resolveAlphaLate).not.toBeNull());
    act(() => advanceContextCacheEpoch());
    act(() =>
      resolveAlphaLate?.({
        items: [{ id: "a-stale", name: "Stale Alpha Leak" }],
        pagination: { itemsCount: 1, pageSize: 10, page: 2, pagesCount: 2 },
      }),
    );
    await waitFor(() => expect(result.current.error).toBeInstanceOf(ContextScopeStaleError));

    const alphaPage2 = queryClient
      .getQueryCache()
      .findAll({ queryKey: ["crm", "leads"] })
      .find(
        (q) =>
          q.queryKey.includes("tenant-alpha") &&
          (q.queryKey[q.queryKey.length - 1] as { page?: number })?.page === 2,
      );
    expect(alphaPage2?.state.data).toBeUndefined();

    // Switch tenant while pending: Tenant A data never bleeds as placeholder
    act(() => {
      mockTenantState.currentTenantId = "tenant-beta";
      useAppStore.setState({ user: buildUser("u-2", "bob", "tenant-beta") });
    });
    rerender({ page: 2 });
    expect(result.current.isPlaceholderData).toBe(false);
    expect(result.current.data).toBeUndefined();
    const betaQueries = queryClient
      .getQueryCache()
      .findAll({ predicate: (q) => q.queryKey.includes("tenant-beta") });
    expect(betaQueries.every((q) => q.state.data === undefined)).toBe(true);
  });

  it("scopes optimisticDelete and rollback to active 5-plane entries only", async () => {
    const scopeAlphaKey = [
      "crm",
      "leads",
      "__tenant",
      "tenant-alpha",
      "__scope",
      "t:tenant-alpha|a:alice|o:-|p:permA|i:0",
      { page: 1 },
    ];
    const scopeBetaKey = [
      "crm",
      "leads",
      "__tenant",
      "tenant-beta",
      "__scope",
      "t:tenant-beta|a:bob|o:-|p:permB|i:0",
      { page: 1 },
    ];

    // Align mock hook scope with the actual scope resolved by renderHook
    const probe = renderHook(
      () =>
        useGenericQuery<LeadRow>(
          ["crm", "leads"],
          async () => ({
            items: [],
            pagination: { itemsCount: 0, pageSize: 10, page: 1, pagesCount: 0 },
          }),
          { page: 1 },
        ),
      { wrapper: makeWrapper(queryClient) },
    );
    await waitFor(() => expect(probe.result.current.isSuccess).toBe(true));
    const liveAlphaQueryKey = queryClient
      .getQueryCache()
      .findAll({ predicate: (q) => q.queryKey.includes("tenant-alpha") })[0].queryKey;
    probe.unmount();

    queryClient.setQueryData(liveAlphaQueryKey, {
      items: [
        { id: "row-1", name: "Alpha Keep Or Delete" },
        { id: "row-2", name: "Alpha Second" },
      ],
    });
    queryClient.setQueryData(scopeBetaKey, {
      items: [{ id: "row-1", name: "Beta Identical ID Must Stay Untouched" }],
    });
    // Also place a stale unscoped key under same prefix to confirm matchesQueryScope ignores it
    queryClient.setQueryData(scopeAlphaKey, {
      items: [{ id: "row-1", name: "Foreign Scope Entry" }],
    });

    let rejectDelete: ((err: Error) => void) | null = null;
    const { result } = renderHook(
      () =>
        useGenericMutations<LeadRow>(
          ["crm", "leads"],
          {
            delete: () =>
              new Promise<void>((_resolve, reject) => {
                rejectDelete = reject;
              }),
          },
          { optimisticDelete: true },
        ),
      { wrapper: makeWrapper(queryClient) },
    );

    act(() => {
      void result.current.remove("row-1").catch(() => undefined);
    });

    await waitFor(() => {
      const alphaAfterMutate = queryClient.getQueryData<{ items: LeadRow[] }>(liveAlphaQueryKey);
      expect(alphaAfterMutate?.items.map((r) => r.id)).toEqual(["row-2"]);
    });

    // Foreign Tenant B and mismatched __scope key MUST NOT be touched by Tenant A's optimisticDelete
    expect(queryClient.getQueryData<{ items: LeadRow[] }>(scopeBetaKey)?.items).toHaveLength(1);
    expect(queryClient.getQueryData<{ items: LeadRow[] }>(scopeAlphaKey)?.items).toHaveLength(1);

    await act(async () => {
      rejectDelete?.(new Error("Simulated 500"));
      await Promise.resolve();
    });

    await waitFor(() => {
      const alphaRolledBack = queryClient.getQueryData<{ items: LeadRow[] }>(liveAlphaQueryKey);
      expect(alphaRolledBack?.items.map((r) => r.id)).toEqual(["row-1", "row-2"]);
    });
  });
});
