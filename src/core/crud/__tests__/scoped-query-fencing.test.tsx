import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ContextScopeStaleError,
  advanceContextCacheEpoch,
  performUnifiedContextPurge,
} from "@core/cache";
import { useGenericMutations } from "@core/crud/hooks/useGenericMutations";
import { useGenericQuery } from "@core/crud/hooks/useGenericQuery";
import { useTreeViewModel } from "@core/hooks/use-tree-view-model";
import type { PaginatedResult } from "@core/crud/types";
import { useAppStore } from "@core/store/useAppStore";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";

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
    isLoading: mockTenantState.isLoading,
    isPlatform: mockTenantState.isPlatform,
    contextType: mockTenantState.isPlatform ? "platform" : null,
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ operationSuccess: vi.fn(), operationError: vi.fn() }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, locale: "en" }),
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

function buildUser(id: string, username: string, tenantId: string | null): SessionPrincipal {
  return new SessionPrincipal({
    principalType: "user",
    id,
    username,
    firstName: username,
    lastName: "User",
    phoneNumber: "+1000000000",
    userTypeName: "User",
    tenantId,
  });
}

function makePaged(items: LeadRow[] = [], page = 1): PaginatedResult<LeadRow> {
  return { items, pagination: { itemsCount: items.length, pageSize: 10, page, pagesCount: 1 } };
}

function makeScopeKey(tenant: string, scope: string) {
  return ["crm", "leads", "__tenant", tenant, "__scope", scope, { page: 1 }] as const;
}

async function seedScopedLeadsKey(queryClient: QueryClient): Promise<readonly unknown[]> {
  const probe = renderHook(
    () => useGenericQuery<LeadRow>(["crm", "leads"], async () => makePaged(), { page: 1 }),
    { wrapper: makeWrapper(queryClient) },
  );
  await waitFor(() => expect(probe.result.current.isSuccess).toBe(true));
  const key = queryClient
    .getQueryCache()
    .findAll({ predicate: (q) => q.queryKey.includes("tenant-alpha") })[0].queryKey;
  probe.unmount();
  return key;
}

function mountDeferredDelete(queryClient: QueryClient) {
  let rejectDelete: ((err: Error) => void) | null = null;
  const hook = renderHook(
    () =>
      useGenericMutations<LeadRow>(
        ["crm", "leads"],
        {
          delete: () =>
            new Promise<void>((_res, rej) => {
              rejectDelete = rej;
            }),
        },
        { optimisticDelete: true },
      ),
    { wrapper: makeWrapper(queryClient) },
  );
  return { hook, getReject: () => rejectDelete };
}

describe("useGenericQuery & useGenericMutations 5-plane cache fencing", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    window.sessionStorage.clear();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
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
          roleId: "r-user",
          roleName: "Tenant User",
          roleCode: "TENANT_USER",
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

    const fetcher = vi.fn(async () => makePaged([{ id: "bad", name: "Host Leak" }]));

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
      if (callIndex === 1)
        return Promise.resolve(makePaged([{ id: "a-1", name: "Alpha Initial" }]));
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
    act(() => resolveAlphaLate?.(makePaged([{ id: "a-stale", name: "Stale Alpha Leak" }], 2)));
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
    const scopeAlphaKey = makeScopeKey("tenant-alpha", "t:tenant-alpha|a:alice|o:-|p:permA|i:0");
    const scopeBetaKey = makeScopeKey("tenant-beta", "t:tenant-beta|a:bob|o:-|p:permB|i:0");
    const liveAlphaQueryKey = await seedScopedLeadsKey(queryClient);

    queryClient.setQueryData(liveAlphaQueryKey, {
      items: [
        { id: "row-1", name: "Alpha Keep Or Delete" },
        { id: "row-2", name: "Alpha Second" },
      ],
    });
    queryClient.setQueryData(scopeBetaKey, {
      items: [{ id: "row-1", name: "Beta Identical ID Must Stay Untouched" }],
    });
    queryClient.setQueryData(scopeAlphaKey, {
      items: [{ id: "row-1", name: "Foreign Scope Entry" }],
    });

    const { hook, getReject } = mountDeferredDelete(queryClient);
    act(() => void hook.result.current.remove("row-1").catch(() => undefined));
    await waitFor(() => {
      expect(
        queryClient.getQueryData<{ items: LeadRow[] }>(liveAlphaQueryKey)?.items.map((r) => r.id),
      ).toEqual(["row-2"]);
    });

    // Foreign Tenant B and mismatched __scope key MUST NOT be touched by Tenant A's optimisticDelete
    expect(queryClient.getQueryData<{ items: LeadRow[] }>(scopeBetaKey)?.items).toHaveLength(1);
    expect(queryClient.getQueryData<{ items: LeadRow[] }>(scopeAlphaKey)?.items).toHaveLength(1);

    await act(async () => {
      getReject()?.(new Error("Simulated 500"));
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(
        queryClient.getQueryData<{ items: LeadRow[] }>(liveAlphaQueryKey)?.items.map((r) => r.id),
      ).toEqual(["row-1", "row-2"]);
    });
  });

  it("blocks optimisticDelete rollback resurrection and stale invalidation after context purge", async () => {
    const liveAlphaKey = await seedScopedLeadsKey(queryClient);
    queryClient.setQueryData(liveAlphaKey, { items: [{ id: "row-1", name: "Tenant A Secret" }] });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const { hook, getReject } = mountDeferredDelete(queryClient);

    act(() => void hook.result.current.remove("row-1").catch(() => undefined));
    await waitFor(() => expect(getReject()).not.toBeNull());

    await act(async () => {
      performUnifiedContextPurge(queryClient, "logout", {
        clearStoresAndPreferences: false,
        preservePublicQueries: false,
      });
      getReject()?.(new Error("Post-purge delete failure"));
      await Promise.resolve();
    });

    expect(queryClient.getQueryCache().findAll({ queryKey: ["crm", "leads"] })).toHaveLength(0);
    expect(queryClient.getQueryData(liveAlphaKey)).toBeUndefined();
    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it("blocks manual refetch while scope is unresolved and composes callable options.enabled", async () => {
    mockTenantState.currentTenantId = null;
    mockTenantState.isPlatform = false;
    useAppStore.setState({
      user: buildUser("u-1", "alice", null),
      isAuthenticated: true,
      _hasHydrated: true,
    });

    const fetcher = vi.fn(async () => makePaged([{ id: "row-1", name: "Should Not Fetch" }]));
    const unresolvedHook = renderHook(
      () => useGenericQuery<LeadRow>(["crm", "leads"], fetcher, { page: 1 }),
      { wrapper: makeWrapper(queryClient) },
    );

    const refetchResult = await unresolvedHook.result.current.refetch();
    expect(fetcher).not.toHaveBeenCalled();
    expect(refetchResult.error).toBeInstanceOf(ContextScopeStaleError);
    unresolvedHook.unmount();

    // Also verify useTreeViewModel listTree() and queryFn stay fail-closed while unresolved
    const getWithChildren = vi.fn(async () => ({
      data: [{ id: "node-1" }],
      pagination: { itemsCount: 1, pageSize: 10, page: 1, pagesCount: 1 },
    }));
    const treeService = {
      getWithChildren,
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    const treeHook = renderHook(() => useTreeViewModel(treeService, { queryKey: ["org-tree"] }), {
      wrapper: makeWrapper(queryClient),
    });
    await act(async () => {
      await treeHook.result.current.listTree();
    });
    expect(getWithChildren).not.toHaveBeenCalled();

    // Now resolve scope and verify callable options.enabled is respected
    mockTenantState.currentTenantId = "tenant-alpha";
    useAppStore.setState({
      user: buildUser("u-1", "alice", "tenant-alpha"),
      isAuthenticated: true,
      _hasHydrated: true,
    });

    const gateSpy = vi.fn(() => false);
    const gatedHook = renderHook(
      () =>
        useGenericQuery<LeadRow>(["crm", "leads", "gated"], fetcher, { page: 1 }, true, {
          enabled: gateSpy,
        }),
      { wrapper: makeWrapper(queryClient) },
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(gateSpy).toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
    expect(gatedHook.result.current.fetchStatus).toBe("idle");

    // Callable returning true fetches normally when scope is ready
    const allowHook = renderHook(
      () =>
        useGenericQuery<LeadRow>(["crm", "leads", "allowed"], fetcher, { page: 1 }, true, {
          enabled: () => true,
        }),
      { wrapper: makeWrapper(queryClient) },
    );
    await waitFor(() => expect(allowHook.result.current.isSuccess).toBe(true));
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Tree listTree now succeeds once scope resolves
    treeHook.rerender();
    await waitFor(() => expect(getWithChildren).toHaveBeenCalledTimes(1));
  });
});
