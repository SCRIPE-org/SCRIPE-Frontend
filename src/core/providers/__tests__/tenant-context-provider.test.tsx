import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TenantContextProvider, useTenantContext } from "../tenant-context-provider";
import { PermissionProvider } from "../permission-provider";
import { useAppStore } from "@core/store/useAppStore";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { notifyTenantContextRejected } from "@core/services/tenant-context-reset";
import { detectPrincipalDivergence, syncActivePrincipalKey } from "@core/common/active-principal";
import { beginPrincipalRefresh } from "@core/hooks/use-authorization-sync";
import { clearNavigationCaches } from "@core/navigation/utils/navigation-storage-cleanup";
import { useDataExchangeJobsStore } from "@core/data-exchange/presentation/store/useDataExchangeJobsStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";

const mockApiService = {
  setTenantContext: vi.fn(),
  get: vi.fn(),
  post: vi.fn(),
};

const mockBroadcastTenantContext = vi.fn();
const mockClearNavigationCaches = vi.fn();
const mockGetCurrentPrincipal = vi.fn();

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    apiService: mockApiService,
    authRepository: {
      logout: vi.fn().mockResolvedValue(undefined),
      getCurrentPrincipal: mockGetCurrentPrincipal,
    },
  }),
}));

vi.mock("@core/services/api-factory", () => ({
  broadcastTenantContext: (tenantId: string | null) => mockBroadcastTenantContext(tenantId),
}));

vi.mock("@core/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/navigation")>();
  return {
    ...actual,
    clearNavigationCaches: () => mockClearNavigationCaches(),
  };
});

const BREADCRUMBS_STORAGE_KEY = "scr_tenant_breadcrumbs";

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <PermissionProvider>
          <TenantContextProvider>{children}</TenantContextProvider>
        </PermissionProvider>
      </QueryClientProvider>
    );
  };
}

describe("TenantContextProvider", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    useAppStore.setState({
      isAuthenticated: true,
      _hasHydrated: true,
      mustChangePassword: false,
      requireMfaEnrollment: false,
      principalType: "user",
      permissions: ["tenants.drill_down"],
      roles: [],
      user: {
        principalType: "user",
        id: "platform-user-1",
        username: "platform.user",
        isProtected: false,
        tenantId: null,
      } as never,
    });

    useNavigationStore.setState({
      allRoutes: new Set(["/crm/leads"]),
      allRoutesSorted: ["/crm/leads"],
      routesLoaded: true,
      routesContextKey: "platform",
      routesError: null,
    });
  });

  afterEach(() => {
    sessionStorage.clear();
    queryClient.clear();
  });

  it("persists drill-down breadcrumbs across navigateToBreadcrumb and invalidates nav/query caches", () => {
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const wrapper = createWrapper(queryClient);

    const { result } = renderHook(() => useTenantContext(), { wrapper });

    act(() => {
      result.current.enterTenantWorld(
        { id: "holding-1", name: "Holding Corp", code: "HOLD" },
        { redirectTo: null },
      );
    });

    act(() => {
      result.current.enterTenantWorld(
        { id: "club-2", name: "Al Ahly SC", code: "AHLY", parentId: "holding-1" },
        { redirectTo: null },
      );
    });

    expect(result.current.breadcrumbs).toEqual([
      { id: "holding-1", name: "Holding Corp" },
      { id: "club-2", name: "Al Ahly SC" },
    ]);

    act(() => {
      useNavigationStore.setState({
        allRoutes: new Set(["/venue/courts"]),
        allRoutesSorted: ["/venue/courts"],
        routesLoaded: true,
        routesContextKey: "tenant:club-2",
        routesError: null,
      });
      result.current.navigateToBreadcrumb("holding-1", { redirectTo: null });
    });

    expect(result.current.currentTenant?.id).toBe("holding-1");
    expect(result.current.currentTenant?.name).toBe("Holding Corp");
    expect(result.current.breadcrumbs).toEqual([{ id: "holding-1", name: "Holding Corp" }]);

    const persistedTenant = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.tenant_context) || "{}");
    const persistedCrumbs = JSON.parse(sessionStorage.getItem(BREADCRUMBS_STORAGE_KEY) || "[]");

    expect(persistedTenant.id).toBe("holding-1");
    expect(persistedCrumbs).toEqual([{ id: "holding-1", name: "Holding Corp" }]);
    expect(mockApiService.setTenantContext).toHaveBeenLastCalledWith("holding-1");
    expect(mockBroadcastTenantContext).toHaveBeenLastCalledWith("holding-1");
    expect(mockClearNavigationCaches).toHaveBeenCalled();
    expect(useNavigationStore.getState().allRoutesSorted).toEqual([]);
    expect(useNavigationStore.getState().routesLoaded).toBe(false);
    expect(useNavigationStore.getState().routesContextKey).toBeNull();
    expect(invalidateSpy).toHaveBeenCalled();
  });

  it("exits tenant world and clears persisted storage when clicking the sole root breadcrumb", () => {
    const wrapper = createWrapper(queryClient);
    const { result } = renderHook(() => useTenantContext(), { wrapper });

    act(() => {
      result.current.enterTenantWorld(
        { id: "holding-1", name: "Holding Corp" },
        { redirectTo: null },
      );
    });

    expect(sessionStorage.getItem(STORAGE_KEYS.tenant_context)).not.toBeNull();
    expect(sessionStorage.getItem(BREADCRUMBS_STORAGE_KEY)).not.toBeNull();

    act(() => {
      result.current.navigateToBreadcrumb("holding-1", { redirectTo: null });
    });

    expect(result.current.currentTenant).toBeNull();
    expect(result.current.isInTenantWorld).toBe(false);
    expect(result.current.breadcrumbs).toEqual([]);
    expect(sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
    expect(sessionStorage.getItem(BREADCRUMBS_STORAGE_KEY)).toBeNull();
    expect(mockBroadcastTenantContext).toHaveBeenLastCalledWith(null);
  });

  it("clears stale drill-down tenant_context on mount when authenticated user lacks tenants.drill_down", async () => {
    sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "stale-tenant", name: "Stale Club", switchMode: "drill_down" }),
    );
    sessionStorage.setItem(
      BREADCRUMBS_STORAGE_KEY,
      JSON.stringify([{ id: "stale-tenant", name: "Stale Club" }]),
    );

    useAppStore.setState({
      isAuthenticated: true,
      _hasHydrated: true,
      permissions: ["crm.leads.view"],
      roles: [],
      user: {
        id: "user-2",
        username: "basic.user",
        isProtected: false,
        tenantId: "native-tenant-1",
      } as never,
    });

    const wrapper = createWrapper(queryClient);
    const { result } = renderHook(() => useTenantContext(), { wrapper });

    await waitFor(() => {
      expect(result.current.currentTenant).toBeNull();
    });

    expect(sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
    expect(sessionStorage.getItem(BREADCRUMBS_STORAGE_KEY)).toBeNull();
    expect(mockBroadcastTenantContext).toHaveBeenCalledWith(null);
    expect(mockClearNavigationCaches).toHaveBeenCalled();
  });

  it("retains membership tenant_context when user holds identity_context.switch without tenants.drill_down", async () => {
    sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "member-tenant-5", name: "Branch North", switchMode: "membership" }),
    );

    useAppStore.setState({
      isAuthenticated: true,
      _hasHydrated: true,
      permissions: ["identity_context.switch"],
      roles: [],
      user: {
        id: "member-user-1",
        username: "multi.member",
        isProtected: false,
        tenantId: "home-tenant-1",
      } as never,
    });

    const wrapper = createWrapper(queryClient);
    const { result } = renderHook(() => useTenantContext(), { wrapper });

    await waitFor(() => {
      expect(result.current.currentTenant?.id).toBe("member-tenant-5");
    });

    expect(sessionStorage.getItem(STORAGE_KEYS.tenant_context)).not.toBeNull();
    expect(mockBroadcastTenantContext).toHaveBeenLastCalledWith("member-tenant-5");
  });

  it("does not publish a workspace rejection as a sibling logout or persist rejected grants", () => {
    const home = useAppStore.getState().user!;
    const key = syncActivePrincipalKey({ principalType: "user", principalId: home.id });
    useAppStore.setState({
      principalType: "user",
      mustChangePassword: true,
      requireMfaEnrollment: true,
    });
    useAppStore.getState().invalidateWorkspacePrincipal();
    const record = vi
      .mocked(localStorage.setItem)
      .mock.calls.filter(([name]) => name === STORAGE_KEYS.APP_STORE)
      .at(-1)![1];
    expect(JSON.parse(record).state).toMatchObject({
      user: null,
      permissions: [],
      restrictedFields: {},
      roles: [],
      mustChangePassword: true,
      requireMfaEnrollment: true,
    });
    const sibling = { storePrincipalType: "user", storeUser: home };
    vi.mocked(localStorage.getItem).mockReturnValueOnce(record);
    expect(detectPrincipalDivergence(sibling)).toEqual({ diverged: false, persistedKey: key });
    vi.mocked(localStorage.getItem).mockReturnValueOnce(null);
    expect(detectPrincipalDivergence(sibling).diverged).toBe(true);
    vi.mocked(localStorage.getItem).mockReturnValueOnce(
      record.replace(key!, "v2:user:platform:different"),
    );
    expect(detectPrincipalDivergence(sibling).diverged).toBe(true);
  });

  it("keeps an existing sibling session intact if the rejecting tab has no storage key", () => {
    const home = useAppStore.getState().user!;
    useAppStore.getState().invalidateWorkspacePrincipal();
    const record = vi
      .mocked(localStorage.setItem)
      .mock.calls.filter(([key]) => key === STORAGE_KEYS.APP_STORE)
      .at(-1)![1];
    syncActivePrincipalKey({ principalType: "user", principalId: home.id });
    vi.mocked(localStorage.getItem).mockReturnValueOnce(record);
    expect(
      detectPrincipalDivergence({ storePrincipalType: "user", storeUser: home }).diverged,
    ).toBe(false);
  });

  it("does not overwrite a sibling's pending verification when a keyless tab hydrates", async () => {
    syncActivePrincipalKey({ principalType: "user", principalId: "platform-user-1" });
    useAppStore.getState().invalidateWorkspacePrincipal();
    const record = vi
      .mocked(localStorage.setItem)
      .mock.calls.filter(([key]) => key === STORAGE_KEYS.APP_STORE)
      .at(-1)![1];
    sessionStorage.clear();
    vi.mocked(localStorage.getItem).mockImplementation((key) =>
      key === STORAGE_KEYS.APP_STORE ? record : null,
    );
    vi.mocked(localStorage.setItem).mockClear();
    try {
      await act(async () => {
        await useAppStore.persist.rehydrate();
      });
      expect(useAppStore.getState()).toMatchObject({
        _hasHydrated: true,
        user: null,
        isAuthenticated: false,
        permissions: [],
        roles: [],
        restrictedFields: {},
      });
      expect(localStorage.setItem).not.toHaveBeenCalledWith(
        STORAGE_KEYS.APP_STORE,
        expect.anything(),
      );
    } finally {
      vi.mocked(localStorage.getItem).mockReset();
    }
  });

  it.each([false, true])(
    "does not rehydrate rejected grants on a failed write (removal blocked %s)",
    async (blocked) => {
      const user = useAppStore.getState().user!;
      syncActivePrincipalKey({ principalType: "user", principalId: user.id });
      useAppStore.setState({ restrictedFields: { employees: ["salary"] } });
      let saved: string | null = vi
        .mocked(localStorage.setItem)
        .mock.calls.filter(([key]) => key === STORAGE_KEYS.APP_STORE)
        .at(-1)![1];
      expect(JSON.parse(saved).state.permissions).toContain("tenants.drill_down");
      vi.mocked(localStorage.getItem).mockImplementation((key) =>
        key === STORAGE_KEYS.APP_STORE ? saved : null,
      );
      vi.mocked(localStorage.setItem).mockImplementation((key) => {
        if (key === STORAGE_KEYS.APP_STORE) throw new Error("Quota exceeded");
      });
      vi.mocked(localStorage.removeItem).mockImplementation((key) => {
        if (key !== STORAGE_KEYS.APP_STORE) return;
        if (blocked) throw new Error("Removal blocked");
        saved = null;
      });
      try {
        useAppStore.getState().invalidateWorkspacePrincipal();
        if (blocked) {
          // A later home login can commit in memory while storage is still read-only.
          expect(() =>
            useAppStore.getState().setAuth({ ...user, id: "home-user" }, [], [], false, "user"),
          ).toThrow("Quota exceeded");
          expect(useAppStore.getState().user?.id).toBe("home-user");
          useAppStore.getState().logout();
        }
        await useAppStore.persist.rehydrate();
        expect(useAppStore.getState()).toMatchObject({
          user: null,
          permissions: [],
          roles: [],
          restrictedFields: {},
        });
      } finally {
        vi.mocked(localStorage.setItem).mockReset();
        vi.mocked(localStorage.getItem).mockReset();
        vi.mocked(localStorage.removeItem).mockReset();
      }
    },
  );

  it("clears exchange jobs if navigation storage removal fails", async () => {
    renderHook(() => useTenantContext(), { wrapper: createWrapper(queryClient) });
    const reset = vi.spyOn(useDataExchangeJobsStore.getState(), "reset");
    mockClearNavigationCaches.mockImplementationOnce(clearNavigationCaches);
    vi.mocked(localStorage.removeItem).mockImplementation((key) => {
      if (key === STORAGE_KEYS.NAV_STORE) throw new Error("Unavailable");
    });
    try {
      await act(async () => notifyTenantContextRejected());
      expect(mockClearNavigationCaches).toHaveBeenCalled();
      expect(reset).toHaveBeenCalled();
    } finally {
      reset.mockRestore();
      vi.mocked(localStorage.removeItem).mockReset();
    }
  });

  it("purges rejected data even if browser storage throws", async () => {
    const { result } = renderHook(() => useTenantContext(), {
      wrapper: createWrapper(queryClient),
    });
    queryClient.setQueryData(["employees", "A"], { id: "old" });
    vi.mocked(localStorage.setItem).mockImplementation((name) => {
      if (name === STORAGE_KEYS.APP_STORE) throw new Error("Quota exceeded");
    });
    try {
      await act(async () => notifyTenantContextRejected());
      expect(useAppStore.getState().user).toBeNull();
      expect(queryClient.getQueryData(["employees", "A"])).toBeUndefined();
      expect(result.current.canEnterTenantWorld).toBe(false);
    } finally {
      vi.mocked(localStorage.setItem).mockReset();
    }
  });

  it("discards a rejected principal before home verification and fences old refreshes", async () => {
    const home = useAppStore.getState().user!;
    const rejected = {
      ...home,
      tenantId: "A",
      permissions: ["identity_context.switch", "employees.view"],
      restrictedFields: { employees: ["salary"] },
      roles: [{ roleId: "A", roleName: "A", roleCode: "A", inheritedPermissions: [] }],
    };
    useAppStore.getState().setAuth(rejected, rejected.permissions, rejected.roles, false, "user");
    sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "A", name: "A", switchMode: "membership" }),
    );
    const { result } = renderHook(() => useTenantContext(), {
      wrapper: createWrapper(queryClient),
    });
    const ownsOldRefresh = beginPrincipalRefresh();
    queryClient.setQueryData(["employees", "A"], { id: "old" });
    expect(result.current.currentTenant?.id).toBe("A");
    await act(async () => {
      notifyTenantContextRejected();
      expect(useAppStore.getState()).toMatchObject({
        isAuthenticated: true,
        isAuthTransitioning: false,
        principalType: "user",
        user: null,
        roles: [],
        permissions: [],
        restrictedFields: {},
      });
    });
    expect(result.current.currentTenant).toBeNull();
    expect(result.current.canSwitchMembership).toBe(false);
    expect(queryClient.getQueryData(["employees", "A"])).toBeUndefined();
    expect(mockApiService.setTenantContext).toHaveBeenLastCalledWith(null);
    expect(ownsOldRefresh()).toBe(false);

    // Only a verified home principal can restore switch rights.
    act(() => useAppStore.getState().setAuth(home, ["identity_context.switch"], [], false, "user"));
    expect(result.current.canSwitchMembership).toBe(true);
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      ...home,
      tenantId: "B",
      permissions: ["identity_context.switch"],
      roles: [],
      restrictedFields: { employees: ["phone"] },
    });
    await act(async () => {
      result.current.enterTenantWorld(
        { id: "B", name: "B" },
        { mode: "membership", redirectTo: null },
      );
    });
    expect(useAppStore.getState()).toMatchObject({
      user: { tenantId: "B" },
      roles: [],
      permissions: ["identity_context.switch"],
      restrictedFields: { employees: ["phone"] },
    });
  });

  it.each(["success", "denied"])(
    "keeps workspace B when workspace A settles last with %s",
    async (outcome) => {
      const first = Promise.withResolvers<unknown>();
      const account = useAppStore.getState().user!;
      const principal = (id: string) => ({
        ...account,
        tenantId: id,
        permissions: ["tenants.drill_down", "read." + id],
        roles: [{ roleId: id, roleName: id, roleCode: id, inheritedPermissions: [] }],
        restrictedFields: { contacts: [id] },
      });
      mockGetCurrentPrincipal
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce(principal("B"));
      const { result } = renderHook(() => useTenantContext(), {
        wrapper: createWrapper(queryClient),
      });
      await act(async () => {
        for (const id of ["A", "B"]) {
          result.current.enterTenantWorld({ id, name: id }, { redirectTo: null });
        }
      });
      expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(2);
      expect(useAppStore.getState().user?.tenantId).toBe("B");

      await act(async () => {
        if (outcome === "denied") first.reject({ status: 403 });
        else first.resolve(principal("A"));
      });

      expect(mockApiService.setTenantContext).toHaveBeenLastCalledWith("B");
      expect(mockBroadcastTenantContext).toHaveBeenLastCalledWith("B");
      expect(JSON.parse(sessionStorage.getItem(STORAGE_KEYS.tenant_context)!)).toMatchObject({
        id: "B",
      });
      expect(useAppStore.getState()).toMatchObject({
        isAuthenticated: true,
        user: { tenantId: "B" },
        roles: principal("B").roles,
        permissions: principal("B").permissions,
        restrictedFields: principal("B").restrictedFields,
      });
    },
  );

  it("resyncs principal and clears lastAuthRefresh immediately when switching with redirectTo: null", async () => {
    sessionStorage.setItem(STORAGE_KEYS.lastAuthRefresh, "1700000000000");
    useAppStore.setState({
      isAuthenticated: true,
      _hasHydrated: true,
      permissions: ["tenants.drill_down", "crm.leads.view"],
      roles: [
        {
          roleId: "r1",
          roleName: "System Super User",
          roleCode: "SYSTEM_SUPER_USER",
          inheritedPermissions: [],
        },
      ],
      user: {
        principalType: "user",
        id: "sa-1",
        username: "user",
        isProtected: true,
        tenantId: null,
      } as never,
    });

    mockGetCurrentPrincipal.mockResolvedValue({
      principalType: "user",
      id: "sa-1",
      username: "user",
      isProtected: true,
      tenantId: "holding-1",
      roles: [
        {
          roleId: "r2",
          roleName: "Tenant View",
          roleCode: "T_VIEWER",
          inheritedPermissions: [],
        },
      ],
      permissions: ["crm.opportunities.read"],
      restrictedFields: { "crm.opportunities": ["estimatedAmount"] },
    });

    const wrapper = createWrapper(queryClient);
    const { result } = renderHook(() => useTenantContext(), { wrapper });

    act(() => {
      result.current.enterTenantWorld(
        { id: "holding-1", name: "Holding Corp" },
        { redirectTo: null },
      );
    });

    expect(sessionStorage.getItem(STORAGE_KEYS.lastAuthRefresh)).toBeNull();
    await waitFor(() => {
      expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(useAppStore.getState().permissions).toEqual(["crm.opportunities.read"]);
    });
    expect(useAppStore.getState().restrictedFields).toEqual({
      "crm.opportunities": ["estimatedAmount"],
    });
  });
});
