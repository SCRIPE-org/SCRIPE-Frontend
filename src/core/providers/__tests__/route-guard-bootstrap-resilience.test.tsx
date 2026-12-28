/** RouteGuard transient recovery and post-refresh principal failure resilience tests. */
import React from "react";
import { syncActivePrincipalKey } from "@core/common/active-principal";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TransientSessionRefreshError } from "@core/auth/auth-failure-classifier";

const {
  mockPush,
  mockReplace,
  mockHasToken,
  mockAccessToken,
  mockRefreshToken,
  mockGetCurrentPrincipal,
  mockLogout,
  mockClearSessionOnLoginMount,
  mockForceLogout,
  mockBroadcastLogout,
  mockSyncInstance,
  mockReadOriginInstance,
  mockGetSessionInstance,
  mockReconcileInstance,
  mockSetSessionInstance,
  mockOnTokenRefreshedRef,
  mockOnLoginSuccessRef,
  mockQueryClear,
  mockAppState,
} = vi.hoisted(() => {
  const forceLogout = vi.fn();
  const state = {
    principalType: "user",
    user: null as { id: string; username: string; tenantId?: string } | null,
    isAuthenticated: true,
    isAuthTransitioning: false,
    _hasHydrated: true,
    mustChangePassword: false,
    requireMfaEnrollment: false,
    subscriptionStatus: null,
    tenantCode: null as string | null,
    defaultRedirectPath: "/overview",
    permissions: [] as string[],
    roles: [] as string[],
    logout: forceLogout,
    setAuth: vi.fn((user: { id: string; username: string; tenantId?: string }) => {
      state.user = user;
      state.isAuthenticated = true;
    }),
    setDefaultRedirectPath: vi.fn(),
    setSubscriptionInfo: vi.fn(),
    setMustChangePassword: vi.fn(),
    setRequireMfaEnrollment: vi.fn(),
    setTenantCode: vi.fn(),
  };
  return {
    mockPush: vi.fn(),
    mockReplace: vi.fn(),
    mockHasToken: vi.fn(() => false),
    mockAccessToken: vi.fn<() => string | null>(() => "mock-jwt-token"),
    mockRefreshToken: vi.fn(),
    mockGetCurrentPrincipal: vi.fn(),
    mockLogout: vi.fn().mockResolvedValue(undefined),
    mockClearSessionOnLoginMount: vi.fn(),
    mockForceLogout: forceLogout,
    mockBroadcastLogout: vi.fn(),
    mockSyncInstance: vi.fn(),
    mockReadOriginInstance: vi.fn<() => string | null>(() => null),
    mockGetSessionInstance: vi.fn<() => string | null>(() => null),
    mockReconcileInstance: vi.fn(() => true),
    mockSetSessionInstance: vi.fn(),
    mockOnTokenRefreshedRef: {
      current: null as
        | ((
            token?: string,
            sessionPolicy?: unknown,
            scope?: unknown,
            meta?: { policyCommitFailed?: boolean },
          ) => void)
        | null,
    },
    mockOnLoginSuccessRef: { current: null as ((scope?: unknown) => void) | null },
    mockQueryClear: vi.fn(),
    mockAppState: state,
  };
});

let mockPathname = "/crm/leads";
let mockUserContextTenantOverride: string | null | undefined = "tenant-1";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return { ...actual, useQueryClient: () => ({ clear: mockQueryClear }) };
});
const mockTokenSubscribers = new Set<() => void>();
vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => mockHasToken(),
    hasAccessToken: () => mockHasToken(),
    isTokenExpired: () => false,
    getAccessToken: () => (mockHasToken() ? mockAccessToken() : null),
    setAccessToken: () => {},
    clearTokens: () => {
      for (const listener of mockTokenSubscribers) listener();
    },
    subscribe: (listener: () => void) => {
      mockTokenSubscribers.add(listener);
      return () => {
        mockTokenSubscribers.delete(listener);
      };
    },
  },
}));
vi.mock("@core/common/broadcast-auth", () => ({
  authBroadcast: {
    onTokenRefreshed: (
      cb: (
        token?: string,
        sessionPolicy?: unknown,
        scope?: unknown,
        meta?: { policyCommitFailed?: boolean },
      ) => void,
    ) => {
      mockOnTokenRefreshedRef.current = cb;
      return () => {
        if (mockOnTokenRefreshedRef.current === cb) mockOnTokenRefreshedRef.current = null;
      };
    },
    onLoginSuccess: (cb: (scope?: unknown) => void) => {
      mockOnLoginSuccessRef.current = cb;
      return () => {
        if (mockOnLoginSuccessRef.current === cb) mockOnLoginSuccessRef.current = null;
      };
    },
    onLogout: () => () => {},
    broadcastLogout: mockBroadcastLogout,
    syncInstanceIdFromOriginIfCompatible: mockSyncInstance,
    readOriginSessionInstanceId: mockReadOriginInstance,
    getSessionInstanceId: mockGetSessionInstance,
    reconcileSessionInstanceId: mockReconcileInstance,
    setSessionInstanceId: mockSetSessionInstance,
  },
}));
vi.mock("@core/common/env-helper", () => ({ isDesktopMode: () => false }));
vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      refreshToken: mockRefreshToken,
      getCurrentPrincipal: mockGetCurrentPrincipal,
      logout: mockLogout,
      clearSessionOnLoginMount: mockClearSessionOnLoginMount,
    },
  }),
}));
vi.mock("@modules/auth/core/src/presentation/viewmodels/useAuthLogin", () => ({
  useAuthLogin: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ operationSuccess: vi.fn(), operationError: vi.fn() }),
}));
vi.mock("@core/store/useAppStore", () => ({
  useAppStore: Object.assign(
    (selector?: (s: typeof mockAppState) => unknown) =>
      selector ? selector(mockAppState) : mockAppState,
    { getState: () => mockAppState },
  ),
}));
vi.mock("@core/providers/navigation-provider", () => ({
  useNavigation: () => ({ refreshNavigation: () => {}, switchWorkspace: () => {} }),
}));
vi.mock("@core/hooks/useUserContext", () => ({
  useUserContext: () => {
    const resolvedTenant =
      mockUserContextTenantOverride !== undefined
        ? mockUserContextTenantOverride
        : (mockAppState.user?.tenantId ?? null);
    return {
      activeTenantId: resolvedTenant,
      contextType: resolvedTenant ? "tenant" : "platform",
      isPlatform: !resolvedTenant,
      isTenant: Boolean(resolvedTenant),
      isLoading: false,
    };
  },
}));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({ canAccessPage: () => true }),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, direction: "ltr", locale: "en" }),
}));
vi.mock("@core/ui/layout/dashboard-layout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dashboard-layout">{children}</div>
  ),
}));
vi.mock("@core/ui/skeleton-composites", () => ({
  ShellBootstrapSkeleton: () => <div data-testid="shell-bootstrap-skeleton" />,
}));

import { RouteGuard } from "@core/providers/route-guard";
import { loginVisit } from "@core/routing/login-visit";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useLoginViewModel } from "@modules/auth/signin/src/presentation/viewmodels/use-login-viewmodel";

describe("RouteGuard transient recovery & ownRefreshSucceeded guard", () => {
  let localStorageMap: Map<string, string>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRefreshToken.mockReset();
    mockGetCurrentPrincipal.mockReset();
    localStorageMap = new Map<string, string>();
    vi.spyOn(window.localStorage, "getItem").mockImplementation((key: string) =>
      localStorageMap.has(key) ? localStorageMap.get(key)! : null,
    );
    vi.spyOn(window.localStorage, "setItem").mockImplementation((key: string, val: string) => {
      localStorageMap.set(key, String(val));
    });
    vi.spyOn(window.localStorage, "removeItem").mockImplementation((key: string) => {
      localStorageMap.delete(key);
    });
    vi.spyOn(window.localStorage, "clear").mockImplementation(() => {
      localStorageMap.clear();
    });
    sessionStorage.clear();
    mockPathname = "/crm/leads";
    // The mocked router does not emit the committed navigation between test cases.
    loginVisit.resolved(mockPathname);
    mockUserContextTenantOverride = "tenant-1";
    mockHasToken.mockReturnValue(false);
    mockAccessToken.mockReturnValue("mock-jwt-token");
    mockReadOriginInstance.mockReturnValue(null);
    mockGetSessionInstance.mockReturnValue(null);
    mockReconcileInstance.mockReturnValue(true);
    mockAppState.user = null;
    mockAppState.tenantCode = null;
    mockAppState.isAuthenticated = true;
    mockAppState._hasHydrated = true;
    window.history.replaceState({}, "", "/crm/leads?tab=open");
    useNavigationStore.setState({
      routesLoaded: true,
      routesLoadedAt: Date.now(),
      isInitialLoading: false,
      routesContextKey: "tenant-1:user-1",
      routesError: null,
      allRoutes: new Set(["/crm/leads", "/hub"]),
      allRoutesSorted: ["/crm/leads", "/hub"],
      hasRouteAccess: () => true,
      getRouteDescriptor: () => null,
      isNavSyncedForContext: () => true,
    });
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it.each(["removed", "signed-out", "cleared", "keyless", "matching", "unavailable"])(
    "checks sibling storage during delayed workspace verification (%s)",
    async (mode) => {
      const home = { id: "user-1", username: "user", tenantId: "tenant-1" };
      const key = "v2:user:tenant-1:user-1";
      if (mode !== "keyless") sessionStorage.setItem("scr_active_principal_key", key);
      localStorageMap.set(
        "app-storage",
        JSON.stringify({
          version: 2,
          state: {
            isAuthenticated: true,
            principalType: "user",
            user: null,
            permissions: [],
            roles: [],
            restrictedFields: {},
            pendingWorkspaceKey: key,
          },
        }),
      );
      mockHasToken.mockReturnValue(true);
      let finish!: (user: typeof home) => void;
      mockGetCurrentPrincipal.mockReturnValueOnce(
        new Promise<typeof home>((resolve) => {
          finish = resolve;
        }),
      );
      mockForceLogout.mockImplementationOnce(() => {
        mockHasToken.mockReturnValue(false);
        mockAppState.isAuthenticated = false;
        mockAppState.user = null;
      });
      try {
        render(
          <RouteGuard>
            <div data-testid="workspace-content" />
          </RouteGuard>,
        );
        await waitFor(() => expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1));
        if (mode === "removed" || mode === "cleared" || mode === "keyless")
          localStorageMap.delete("app-storage");
        if (mode === "signed-out")
          localStorageMap.set(
            "app-storage",
            JSON.stringify({
              version: 2,
              state: { isAuthenticated: false, user: null },
            }),
          );
        if (mode === "unavailable")
          vi.mocked(localStorage.getItem).mockImplementation((name) => {
            if (name === "app-storage") throw new Error("Storage unavailable");
            return localStorageMap.get(name) ?? null;
          });
        await act(async () => {
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: mode === "cleared" ? null : "app-storage",
            }),
          );
          finish(home);
        });
        if (mode === "matching" || mode === "unavailable") {
          expect(mockForceLogout).not.toHaveBeenCalled();
          expect(mockAppState.setAuth).toHaveBeenCalledTimes(1);
        } else {
          expect(mockAppState.setAuth).not.toHaveBeenCalled();
          expect(mockForceLogout).toHaveBeenCalledOnce();
          expect(mockAppState.user).toBeNull();
          expect(screen.queryByTestId("workspace-content")).not.toBeInTheDocument();
        }
      } finally {
        mockForceLogout.mockReset();
      }
    },
  );

  it("holds SessionRecoveryView without logout on transient 429/503 and recovers on retry", async () => {
    mockRefreshToken
      .mockResolvedValueOnce({
        kind: "err",
        error: new TransientSessionRefreshError("Too many requests", {
          status: 429,
          retryAfterMs: 2000,
        }),
      })
      .mockImplementationOnce(async () => {
        mockHasToken.mockReturnValue(true);
        return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
      });
    mockGetCurrentPrincipal.mockResolvedValue({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    render(
      <RouteGuard>
        <div data-testid="protected-leads">CRM Leads</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-leads")).not.toBeInTheDocument();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockQueryClear).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("session-recovery-retry"));
    await waitFor(() => expect(screen.getByTestId("protected-leads")).toBeInTheDocument());
  });

  it("holds SessionRecoveryView when refreshToken succeeds but getCurrentPrincipal fails with 503", async () => {
    mockRefreshToken.mockImplementationOnce(async () => {
      mockHasToken.mockReturnValue(true);
      return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
    });
    mockGetCurrentPrincipal
      .mockRejectedValueOnce(Object.assign(new Error("Upstream 503"), { status: 503 }))
      .mockResolvedValueOnce({ id: "user-1", username: "user", tenantId: "tenant-1" });

    render(
      <RouteGuard>
        <div data-testid="protected-after-503">Recovered</div>
      </RouteGuard>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("session-recovery-view")).toHaveAttribute(
        "data-recovery-reason",
        "server_error",
      ),
    );
    expect(screen.queryByTestId("protected-after-503")).not.toBeInTheDocument();
    expect(mockForceLogout).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("session-recovery-retry"));
    await waitFor(() => expect(screen.getByTestId("protected-after-503")).toBeInTheDocument());
  });

  it("terminates session when refreshToken succeeds but getCurrentPrincipal fails with 401", async () => {
    mockRefreshToken.mockImplementationOnce(async () => {
      mockHasToken.mockReturnValue(true);
      return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
    });
    mockGetCurrentPrincipal.mockRejectedValueOnce(
      Object.assign(new Error("Account revoked"), { status: 401, code: "SESSION_REVOKED" }),
    );

    render(
      <RouteGuard>
        <div data-testid="protected-after-401" />
      </RouteGuard>,
    );
    await waitFor(() => expect(mockForceLogout).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("protected-after-401")).not.toBeInTheDocument();
    expect(mockQueryClear).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("/login?redirect="));
  });

  it("auto-retries on browser online event when principal restoration hits offline TypeError", async () => {
    mockHasToken.mockReturnValue(true);
    const addListenerSpy = vi.spyOn(window, "addEventListener");
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    mockGetCurrentPrincipal
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({ id: "user-1", username: "user", tenantId: "tenant-1" });

    render(
      <RouteGuard>
        <div data-testid="protected-principal">Recovered</div>
      </RouteGuard>,
    );
    await waitFor(() => {
      expect(screen.getByTestId("session-recovery-view")).toHaveAttribute(
        "data-recovery-reason",
        "offline",
      );
      expect(addListenerSpy).toHaveBeenCalledWith("online", expect.any(Function));
    });
    expect(mockForceLogout).not.toHaveBeenCalled();

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(screen.getByTestId("protected-principal")).toBeInTheDocument());
  });

  it("terminates session immediately on confirmed 401 refresh failure and preserves safe redirect target", async () => {
    mockRefreshToken.mockResolvedValueOnce({
      kind: "err",
      error: Object.assign(new Error("Invalid refresh token"), {
        status: 401,
        code: "SESSION_REVOKED",
      }),
    });
    render(
      <RouteGuard>
        <div data-testid="protected-content" />
      </RouteGuard>,
    );
    await waitFor(() => expect(mockForceLogout).toHaveBeenCalledTimes(1));
    expect(mockQueryClear).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("/login?redirect="));
  });

  it("shows SessionRecoveryView on the current target even when route changes mid-refresh, requires principal verification on Retry despite cached user, and invokes authRepository.logout on Sign out", async () => {
    // 1. Mid-refresh route switch must NOT strand the destination route in Loading.
    let rejectRefresh!: (err: unknown) => void;
    mockRefreshToken.mockImplementationOnce(
      () => new Promise((_, reject) => (rejectRefresh = reject)),
    );

    const { rerender } = render(
      <RouteGuard>
        <div data-testid="protected-content">OK</div>
      </RouteGuard>,
    );

    mockPathname = "/hub";
    rerender(
      <RouteGuard>
        <div data-testid="protected-content">OK</div>
      </RouteGuard>,
    );

    await act(async () => {
      rejectRefresh(new TransientSessionRefreshError("Gateway 503", { status: 503 }));
    });
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    // Clicking Sign Out invokes authRepository.logout alongside cleanup & login redirect.
    fireEvent.click(screen.getByTestId("session-recovery-signout"));
    await waitFor(() => expect(mockLogout).toHaveBeenCalledWith("app"));
    expect(mockForceLogout).toHaveBeenCalledTimes(1);
    expect(mockQueryClear).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("/login"));
  });

  it("does not allow a cached persisted user to bypass getCurrentPrincipal after transient principal failure on Retry", async () => {
    mockAppState.user = { id: "cached-1", username: "user", tenantId: "tenant-1" };
    mockRefreshToken.mockImplementationOnce(async () => {
      mockHasToken.mockReturnValue(true);
      return { kind: "ok", value: { defaultRedirectPath: "/hub" } };
    });
    mockGetCurrentPrincipal
      .mockRejectedValueOnce(Object.assign(new Error("Upstream 503"), { status: 503 }))
      .mockResolvedValueOnce({ id: "cached-1", username: "user", tenantId: "tenant-1" });

    render(
      <RouteGuard>
        <div data-testid="protected-hub">Hub</div>
      </RouteGuard>,
    );

    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-hub")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("session-recovery-retry"));
    await waitFor(() => expect(screen.getByTestId("protected-hub")).toBeInTheDocument());
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(2);
  });

  it("ignores stale principal 503 failure after a sibling session takes over", async () => {
    // Token present with user=null triggers async_restore_principal for session A ("tenant-1::1").
    mockHasToken.mockReturnValue(true);
    mockAppState.user = null;
    let rejectSessionA!: (err: unknown) => void;
    mockGetCurrentPrincipal.mockImplementationOnce(
      () => new Promise((_, reject) => (rejectSessionA = reject)),
    );

    const { rerender } = render(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1));

    // Sibling login updates store user to Bob while session A's principal restore was in flight.
    mockAppState.user = { id: "user-b", username: "bob", tenantId: "tenant-1" };
    rerender(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );

    await act(async () => {
      rejectSessionA(Object.assign(new Error("Upstream 503"), { status: 503 }));
    });

    await waitFor(() => expect(screen.getByTestId("protected-session")).toBeInTheDocument());
    expect(screen.queryByTestId("session-recovery-view")).not.toBeInTheDocument();
  });

  it("keeps protected UI gated while recovery sign-out is pending and scopes fallback broadcast on 1.5s timeout", async () => {
    mockAppState.user = { id: "user-b", username: "bob", tenantId: "tenant-1" };
    mockAppState.tenantCode = "T1";
    mockRefreshToken.mockRejectedValueOnce(
      new TransientSessionRefreshError("Gateway 503", { status: 503 }),
    );

    render(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    vi.useFakeTimers();
    try {
      mockLogout.mockImplementationOnce(() => new Promise(() => {}));
      mockForceLogout.mockImplementationOnce(() => {
        mockHasToken.mockReturnValue(false);
        mockReadOriginInstance.mockReturnValue(null);
        mockGetSessionInstance.mockReturnValue(null);
        mockReconcileInstance.mockReturnValue(true);
        mockAppState.isAuthenticated = false;
        mockAppState.user = null;
      });
      fireEvent.click(screen.getByTestId("session-recovery-signout"));
      // Supply a valid token and dispatch online to clear recovery while logout stays pending,
      // proving isSigningOut independently keeps protected routes hidden.
      mockHasToken.mockReturnValue(true);
      await act(async () => {
        window.dispatchEvent(new Event("online"));
      });
      expect(screen.queryByTestId("session-recovery-view")).not.toBeInTheDocument();
      expect(screen.queryByTestId("protected-session")).not.toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_600);
      });

      expect(mockForceLogout).toHaveBeenCalled();
      expect(mockBroadcastLogout).toHaveBeenCalledWith(
        expect.objectContaining({
          tenantId: "tenant-1",
          tenantCode: "T1",
          principalId: "user-b",
          logoutScope: "app",
        }),
      );
      expect(screen.queryByTestId("protected-session")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("lets unknown routes reach children while preserving recovery on protected routes, recovers on sibling TOKEN_REFRESHED, and skips stale Sign Out cleanup on successor login", async () => {
    // 1. Unknown route bypasses SessionRecoveryView; protected route keeps it active.
    mockRefreshToken.mockRejectedValueOnce(
      new TransientSessionRefreshError("Gateway 503", { status: 503 }),
    );
    const { rerender } = render(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    mockPathname = "/not-a-real-route-404";
    rerender(
      <RouteGuard>
        <div data-testid="not-found-content">404 Content</div>
      </RouteGuard>,
    );
    expect(screen.getByTestId("not-found-content")).toBeInTheDocument();
    expect(screen.queryByTestId("session-recovery-view")).not.toBeInTheDocument();

    mockPathname = "/crm/leads";
    rerender(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument();

    // 2. Sibling TOKEN_REFRESHED clears recovery and triggers principal verification,
    //    whereas an idle TOKEN_REFRESHED outside recovery does NOT force a principal fetch.
    mockHasToken.mockReturnValue(true);
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });
    await act(async () => {
      mockOnTokenRefreshedRef.current?.();
    });
    await waitFor(() => expect(screen.getByTestId("protected-session")).toBeInTheDocument());
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);

    await act(async () => {
      mockOnTokenRefreshedRef.current?.();
    });
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);

    // 3. Recovery Sign Out skips shared forceLogout / redirect if a sibling session writes app-storage during wait.
    mockHasToken.mockReturnValue(false);
    mockReadOriginInstance.mockReturnValue(null);
    mockGetSessionInstance.mockReturnValue(null);
    mockReconcileInstance.mockReturnValue(true);
    mockAppState.user = { id: "user-b", username: "bob", tenantId: "tenant-1" };
    mockRefreshToken.mockRejectedValueOnce(
      new TransientSessionRefreshError("Gateway 503", { status: 503 }),
    );
    rerender(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    vi.useFakeTimers();
    try {
      mockLogout.mockImplementationOnce(() => new Promise(() => {}));
      fireEvent.click(screen.getByTestId("session-recovery-signout"));
      window.localStorage.setItem(
        "app-storage",
        JSON.stringify({
          version: 2,
          state: {
            isAuthenticated: true,
            principalType: "user",
            user: { id: "user-successor", tenantId: "tenant-2" },
          },
        }),
      );
      mockRefreshToken.mockImplementationOnce(async () => {
        mockHasToken.mockReturnValue(true);
        return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
      });
      mockGetCurrentPrincipal.mockResolvedValueOnce({
        id: "user-successor",
        username: "successor",
        tenantId: "tenant-2",
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_600);
      });
      expect(mockForceLogout).not.toHaveBeenCalled();
      expect(mockBroadcastLogout).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("completes forceLogout when AuthRepository.logout resets coordinator generation without a successor, and skips cleanup when recordRefreshSuccess runs", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();
    mockAppState.user = { id: "user-b", username: "bob", tenantId: "tenant-1" };
    mockRefreshToken.mockRejectedValueOnce(
      new TransientSessionRefreshError("Gateway 503", { status: 503 }),
    );
    const { rerender } = render(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    // 1. Real resetSessionRefreshCoordinator() inside AuthRepository.logout must NOT look like a successor.
    mockLogout.mockImplementationOnce(async () => {
      coord.resetSessionRefreshCoordinator();
    });
    mockForceLogout.mockImplementationOnce(() => {
      mockAppState.isAuthenticated = false;
      mockAppState.user = null;
    });
    fireEvent.click(screen.getByTestId("session-recovery-signout"));
    await waitFor(() => expect(mockForceLogout).toHaveBeenCalled());
    expect(mockSyncInstance).toHaveBeenCalled();
    expect(mockQueryClear).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("/login"));
    expect(mockBroadcastLogout).not.toHaveBeenCalled();

    // 2. Genuine recordRefreshSuccess() (replacement login generation) during logout DOES preserve successor.
    vi.clearAllMocks();
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-b", username: "bob", tenantId: "tenant-1" };
    mockRefreshToken.mockRejectedValueOnce(
      new TransientSessionRefreshError("Gateway 503", { status: 503 }),
    );
    rerender(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    mockLogout.mockImplementationOnce(async () => {
      coord.recordRefreshSuccess();
    });
    mockRefreshToken.mockImplementationOnce(async () => {
      mockHasToken.mockReturnValue(true);
      return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
    });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-b",
      username: "bob",
      tenantId: "tenant-1",
    });
    fireEvent.click(screen.getByTestId("session-recovery-signout"));
    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("protected-session")).toBeInTheDocument());
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    "keeps a sibling hint unverified across repeated focus (bound=%s)",
    async (bound) => {
      const current = { id: "owner", username: "owner", tenantId: "tenant-1" };
      mockAppState.user = current;
      mockHasToken.mockReturnValue(true);
      if (bound) {
        syncActivePrincipalKey({
          principalType: "user",
          tenantId: current.tenantId,
          principalId: current.id,
        });
      }
      render(
        <RouteGuard>
          <div data-testid="protected-session">Protected</div>
        </RouteGuard>,
      );
      await screen.findByTestId("protected-session");
      localStorageMap.set(
        "app-storage",
        JSON.stringify({
          version: 2,
          state: {
            isAuthenticated: true,
            principalType: "user",
            user: { id: "other", tenantId: "tenant-1" },
            permissions: ["users.view"],
          },
        }),
      );
      for (let count = 0; count < 2; count++) {
        fireEvent.focus(window);
        expect(sessionStorage.getItem("scr_active_principal_key")).toBeNull();
      }
      expect(mockQueryClear).toHaveBeenCalled();
      expect(mockForceLogout).not.toHaveBeenCalled();
    },
  );

  it("skips upstream logout on Recovery Sign Out when a sibling already installed a same-account or foreign session cookie", async () => {
    // 1. Same-account sibling replacement ("1.old" -> "2.new") skips upstream /logout and preserves cookie.
    mockAppState.user = { id: "user-b", username: "bob", tenantId: "tenant-1" };
    mockGetSessionInstance.mockReturnValue("1.old");
    mockReadOriginInstance.mockReturnValue("2.new");
    mockRefreshToken.mockRejectedValueOnce(
      new TransientSessionRefreshError("Gateway 503", { status: 503 }),
    );
    const { rerender } = render(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    mockRefreshToken.mockImplementationOnce(async () => {
      mockHasToken.mockReturnValue(true);
      return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
    });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-b",
      username: "bob",
      tenantId: "tenant-1",
    });
    fireEvent.click(screen.getByTestId("session-recovery-signout"));
    await waitFor(() =>
      expect(mockReconcileInstance).toHaveBeenCalledWith("2.new", {
        invalidateActiveFlights: true,
      }),
    );
    await waitFor(() => expect(screen.getByTestId("protected-session")).toBeInTheDocument());
    expect(mockLogout).not.toHaveBeenCalled();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockBroadcastLogout).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    // 2. Foreign-account sibling replacement ("user-c" in app-storage) skips upstream /logout and leaves user-c storage intact.
    vi.clearAllMocks();
    mockHasToken.mockReturnValue(false);
    mockGetSessionInstance.mockReturnValue(null);
    mockReadOriginInstance.mockReturnValue("3.charlie");
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-b", username: "bob", tenantId: "tenant-1" };
    const charlieStorage = JSON.stringify({
      version: 2,
      state: {
        isAuthenticated: true,
        principalType: "user",
        user: { id: "user-c", tenantId: "tenant-1" },
      },
    });
    localStorageMap.set("app-storage", charlieStorage);
    mockRefreshToken.mockRejectedValueOnce(
      new TransientSessionRefreshError("Gateway 503", { status: 503 }),
    );
    rerender(
      <RouteGuard>
        <div data-testid="protected-session">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    mockRefreshToken.mockImplementationOnce(async () => {
      mockHasToken.mockReturnValue(true);
      return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
    });
    const profile = Promise.withResolvers<{ id: string; username: string; tenantId: string }>();
    mockGetCurrentPrincipal.mockReturnValueOnce(profile.promise);
    // Mirror the real store's binding point. A persisted sibling hint alone cannot bind this tab.
    mockAppState.setAuth.mockImplementationOnce((user) => {
      mockAppState.user = user;
      syncActivePrincipalKey({
        principalType: "user",
        tenantId: user.tenantId,
        principalId: user.id,
      });
    });
    fireEvent.click(screen.getByTestId("session-recovery-signout"));
    await waitFor(() => expect(mockQueryClear).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1));
    expect(sessionStorage.getItem("scr_active_principal_key")).toBeNull();
    expect(screen.queryByTestId("protected-session")).not.toBeInTheDocument();
    await act(async () => {
      profile.resolve({ id: "user-c", username: "charlie", tenantId: "tenant-1" });
    });
    await waitFor(() => expect(screen.getByTestId("protected-session")).toBeInTheDocument());
    expect(mockLogout).not.toHaveBeenCalled();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockBroadcastLogout).not.toHaveBeenCalled();
    expect(localStorageMap.get("app-storage")).toBe(charlieStorage);
    expect(sessionStorage.getItem("scr_active_principal_key")).toBe("v2:user:tenant-1:user-c");
    expect(mockSetSessionInstance).toHaveBeenCalledWith("3.charlie");
  });

  it("holds incomplete adopted policy verification behind SessionRecoveryView instead of clearing via token presence or principal-only restore", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    // Cached user + requireMfaEnrollment=false must NOT admit protected content when a policy-less
    // TOKEN_REFRESHED installs a token while refresh/policy verification is still in flight OR when it fails.
    mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
    mockAppState.requireMfaEnrollment = false;
    mockHasToken.mockReturnValue(false);

    let resolveInFlightPolicyCheck!: (v: unknown) => void;
    mockRefreshToken.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveInFlightPolicyCheck = resolve;
        }),
    );

    render(
      <RouteGuard>
        <div data-testid="protected-policy-gated">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(resolveInFlightPolicyCheck).toBeTypeOf("function"));
    expect(screen.getByTestId("shell-bootstrap-skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-policy-gated")).not.toBeInTheDocument();

    // Sibling broadcasts policy-less TOKEN_REFRESHED while /me policy check is STILL pending:
    // token is now present, yet protected content remains blocked behind ShellBootstrapSkeleton (never fails open).
    await act(async () => {
      mockHasToken.mockReturnValue(true);
      mockOnTokenRefreshedRef.current?.("mock-jwt-token", undefined);
    });
    expect(screen.getByTestId("shell-bootstrap-skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-policy-gated")).not.toBeInTheDocument();
    expect(mockGetCurrentPrincipal).not.toHaveBeenCalled();

    // 1. Policy check settles transiently while pendingPolicyVerification remains armed:
    //    RouteGuard transitions straight to SessionRecoveryView without running principal-only restore.
    await act(async () => {
      resolveInFlightPolicyCheck({
        kind: "err",
        error: new TransientSessionRefreshError(
          "Adopted cross-tab session lacks authoritative MFA enrollment policy",
        ),
      });
    });
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-policy-gated")).not.toBeInTheDocument();
    expect(mockGetCurrentPrincipal).not.toHaveBeenCalled();
    expect(mockForceLogout).not.toHaveBeenCalled();

    // 2. Legacy sibling TOKEN_REFRESHED without sessionPolicy routes through refreshToken (policy verification),
    //    never bypassing via principal-only getCurrentPrincipal().
    mockRefreshToken.mockImplementationOnce(async () => {
      coord.markAdoptedTokenPendingPolicyVerification("mock-jwt-token");
      return {
        kind: "err",
        error: new TransientSessionRefreshError(
          "Adopted cross-tab session lacks authoritative MFA enrollment policy",
        ),
      };
    });
    await act(async () => {
      mockOnTokenRefreshedRef.current?.("mock-jwt-token", undefined);
    });
    await waitFor(() => expect(mockRefreshToken).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(mockGetCurrentPrincipal).not.toHaveBeenCalled();
    expect(screen.queryByTestId("protected-policy-gated")).not.toBeInTheDocument();

    // 3. Clicking Retry completes authoritative network policy check -> clears gate and restores principal.
    mockRefreshToken.mockImplementationOnce(async () => {
      coord.clearAdoptedTokenPendingPolicyVerification("mock-jwt-token");
      return {
        kind: "ok",
        value: {
          mustChangePassword: false,
          requireMfaEnrollment: false,
          defaultRedirectPath: "/hub",
        },
      };
    });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    fireEvent.click(screen.getByTestId("session-recovery-retry"));
    await waitFor(() => expect(screen.getByTestId("protected-policy-gated")).toBeInTheDocument());
    expect(mockRefreshToken).toHaveBeenCalledTimes(3);
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);

    coord.resetSessionRefreshCoordinator();
  });

  it("holds SessionRecoveryView on /login without mounting LoginView/clearSessionOnLoginMount when transient policy retry occurs, then enforces gate on protected navigation", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();
    mockPathname = "/login";
    mockHasToken.mockReturnValue(true);
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
    coord.markAdoptedTokenPendingPolicyVerification("mock-jwt-token");
    // Simulate real AuthRepository.clearSessionOnLoginMount() behavior if LoginView were allowed to mount.
    mockClearSessionOnLoginMount.mockImplementation(() => {
      coord.resetSessionRefreshCoordinator();
      mockHasToken.mockReturnValue(false);
      mockForceLogout();
    });

    function RealLoginMountProbe() {
      useLoginViewModel();
      return <div data-testid="login-page-child">Login</div>;
    }

    mockRefreshToken.mockResolvedValueOnce({
      kind: "err",
      error: new TransientSessionRefreshError("Upstream 503", { status: 503 }),
    });

    const { rerender } = render(
      <RouteGuard>
        <RealLoginMountProbe />
      </RouteGuard>,
    );

    await waitFor(() => expect(mockRefreshToken).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("login-page-child")).not.toBeInTheDocument();
    expect(mockClearSessionOnLoginMount).not.toHaveBeenCalled();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockQueryClear).not.toHaveBeenCalled();
    expect(mockHasToken()).toBe(true);
    expect(coord.hasPendingAdoptedPolicyVerification("mock-jwt-token")).toBe(true);

    // Navigating to a protected route before recovery succeeds keeps SessionRecoveryView gating /crm/leads.
    mockPathname = "/crm/leads";
    rerender(
      <RouteGuard>
        <div data-testid="protected-after-login-retry">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-after-login-retry")).not.toBeInTheDocument();
    expect(mockClearSessionOnLoginMount).not.toHaveBeenCalled();

    // Retrying verification completes authoritative refresh -> clears policy gate and unlocks protected routes.
    mockRefreshToken.mockImplementationOnce(async () => {
      coord.clearAdoptedTokenPendingPolicyVerification("mock-jwt-token");
      return {
        kind: "ok",
        value: {
          mustChangePassword: false,
          requireMfaEnrollment: false,
          defaultRedirectPath: "/hub",
        },
      };
    });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    fireEvent.click(screen.getByTestId("session-recovery-retry"));
    await waitFor(() => expect(mockRefreshToken).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByTestId("protected-after-login-retry")).toBeInTheDocument(),
    );
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);
    expect(coord.hasPendingAdoptedPolicyVerification("mock-jwt-token")).toBe(false);

    // Confirm the probe authentically fires clearSessionOnLoginMount() when rendered unauthenticated on /login.
    mockPathname = "/login";
    mockHasToken.mockReturnValue(false);
    mockAppState.isAuthenticated = false;
    rerender(
      <RouteGuard>
        <RealLoginMountProbe />
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("login-page-child")).toBeInTheDocument());
    expect(mockClearSessionOnLoginMount).toHaveBeenCalledTimes(1);

    coord.resetSessionRefreshCoordinator();
  });

  it("preserves newer token B's policy gate when verification A finishes late, and routes unauthenticated policy-pending tabs via refresh instead of looping async_restore_principal", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    // 1. Token B arrives mid-flight while token A's verification is resolving ok:
    //    token A completion MUST NOT clear token B's pending marker or call getCurrentPrincipal prematurely.
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-A");
    coord.markAdoptedTokenPendingPolicyVerification("tok-A");

    let resolveTokenA!: (v: unknown) => void;
    let resolveTokenB!: (v: unknown) => void;
    mockRefreshToken
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveTokenA = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveTokenB = resolve;
          }),
      );

    render(
      <RouteGuard>
        <div data-testid="protected-raced-policy">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(resolveTokenA).toBeTypeOf("function"));

    await act(async () => {
      mockAccessToken.mockReturnValue("tok-B");
      mockOnTokenRefreshedRef.current?.("tok-B", undefined);
    });
    expect(coord.hasPendingAdoptedPolicyVerification("tok-B")).toBe(true);

    // Token A resolves ok after Token B took over: Token B stays gated and triggers a dedicated check.
    await act(async () => {
      resolveTokenA({
        kind: "ok",
        value: { accessToken: "tok-A", mustChangePassword: false, requireMfaEnrollment: false },
      });
    });
    await waitFor(() => expect(resolveTokenB).toBeTypeOf("function"));
    expect(coord.hasPendingAdoptedPolicyVerification("tok-B")).toBe(true);
    expect(mockGetCurrentPrincipal).not.toHaveBeenCalled();
    expect(screen.queryByTestId("protected-raced-policy")).not.toBeInTheDocument();

    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });
    await act(async () => {
      resolveTokenB({
        kind: "ok",
        value: { accessToken: "tok-B", mustChangePassword: false, requireMfaEnrollment: false },
      });
    });
    await waitFor(() => expect(screen.getByTestId("protected-raced-policy")).toBeInTheDocument());
    expect(coord.hasPendingAdoptedPolicyVerification("tok-B")).toBe(false);
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);
    coord.resetSessionRefreshCoordinator();
  });

  it("routes unauthenticated token-bearing tab via policy verification (not looping async_restore_principal) on legacy TOKEN_REFRESHED during recovery", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-legacy-unauth");
    mockGetCurrentPrincipal.mockRejectedValueOnce(
      Object.assign(new Error("Upstream 503"), { status: 503 }),
    );

    render(
      <RouteGuard>
        <div data-testid="protected-unauth-recovery">Recovered</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);

    // Policy-less sibling TOKEN_REFRESHED marks token pending and triggers policy verification (NOT principal-restore loop).
    mockRefreshToken.mockResolvedValueOnce({
      kind: "err",
      error: new TransientSessionRefreshError("Still rate limited", { status: 429 }),
    });
    await act(async () => {
      mockOnTokenRefreshedRef.current?.("tok-legacy-unauth", undefined);
    });
    await waitFor(() => expect(mockRefreshToken).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    // Crucially getCurrentPrincipal did NOT loop after the initial 503.
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);

    // Clicking Retry resolves policy verification cleanly and restores the principal once.
    mockRefreshToken.mockImplementationOnce(async () => {
      coord.clearAdoptedTokenPendingPolicyVerification("tok-legacy-unauth");
      return {
        kind: "ok",
        value: {
          accessToken: "tok-legacy-unauth",
          mustChangePassword: false,
          requireMfaEnrollment: false,
          defaultRedirectPath: "/crm/leads",
        },
      };
    });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    fireEvent.click(screen.getByTestId("session-recovery-retry"));
    await waitFor(() =>
      expect(screen.getByTestId("protected-unauth-recovery")).toBeInTheDocument(),
    );
    expect(mockRefreshToken).toHaveBeenCalledTimes(2);
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(2);
    coord.resetSessionRefreshCoordinator();
  });

  it("keeps /login gated through principal restoration after policy verification clears the pending marker", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();
    mockPathname = "/login";
    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-login-recovery");
    coord.markAdoptedTokenPendingPolicyVerification("tok-login-recovery");

    mockClearSessionOnLoginMount.mockImplementation(() => {
      coord.resetSessionRefreshCoordinator();
      mockHasToken.mockReturnValue(false);
    });

    function RealLoginMountProbe() {
      useLoginViewModel();
      return <div data-testid="login-page-child">Login</div>;
    }

    mockRefreshToken.mockImplementationOnce(async () => {
      coord.clearAdoptedTokenPendingPolicyVerification("tok-login-recovery");
      return {
        kind: "ok",
        value: {
          accessToken: "tok-login-recovery",
          mustChangePassword: false,
          requireMfaEnrollment: false,
          defaultRedirectPath: "/hub",
        },
      };
    });

    let resolvePrincipal!: (user: unknown) => void;
    mockGetCurrentPrincipal.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePrincipal = resolve;
        }),
    );

    const { rerender } = render(
      <RouteGuard>
        <RealLoginMountProbe />
      </RouteGuard>,
    );

    await waitFor(() => expect(resolvePrincipal).toBeTypeOf("function"));
    // Pending marker is now cleared while getCurrentPrincipal is still in flight; rerendering must keep
    // /login behind loading spinner without mounting LoginView or clearing the recovered token.
    expect(coord.hasPendingAdoptedPolicyVerification("tok-login-recovery")).toBe(false);
    rerender(
      <RouteGuard>
        <RealLoginMountProbe />
      </RouteGuard>,
    );
    expect(screen.queryByTestId("login-page-child")).not.toBeInTheDocument();
    expect(screen.getByTestId("shell-bootstrap-skeleton")).toBeInTheDocument();
    expect(mockClearSessionOnLoginMount).not.toHaveBeenCalled();
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePrincipal({ id: "user-1", username: "user", tenantId: "tenant-1" });
    });
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
    expect(mockClearSessionOnLoginMount).not.toHaveBeenCalled();
    expect(screen.queryByTestId("login-page-child")).not.toBeInTheDocument();
    coord.resetSessionRefreshCoordinator();
  });

  it("applies sibling TOKEN_REFRESHED sessionPolicy atomically on principal restoration for an unauthenticated recovering tab", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();
    mockPathname = "/crm/leads";
    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockAppState.requireMfaEnrollment = false;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-old");
    mockAppState.setRequireMfaEnrollment.mockImplementation((val: boolean) => {
      mockAppState.requireMfaEnrollment = val;
    });
    mockAppState.setMustChangePassword.mockImplementation((val: boolean) => {
      mockAppState.mustChangePassword = val;
    });

    mockGetCurrentPrincipal.mockRejectedValueOnce(
      Object.assign(new Error("Upstream 503"), { status: 503 }),
    );

    render(
      <RouteGuard>
        <div data-testid="protected-mfa-check">Protected CRM</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    // Sibling broadcasts policy-bearing TOKEN_REFRESHED while this tab is still unauthenticated (`isAuthenticated: false`).
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });
    await act(async () => {
      mockAccessToken.mockReturnValue("tok-sibling-mfa");
      mockOnTokenRefreshedRef.current?.("tok-sibling-mfa", {
        requireMfaEnrollment: true,
        mustChangePassword: false,
        subscriptionStatus: "Active",
      });
    });

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/account/security?mfa_enroll=true"),
    );
    expect(mockAppState.setRequireMfaEnrollment).toHaveBeenCalledWith(true);
    expect(screen.queryByTestId("protected-mfa-check")).not.toBeInTheDocument();
    coord.resetSessionRefreshCoordinator();
  });

  it("shows SessionRecoveryView on /login when /me fails transiently after re-render flips resolution to async_restore_principal", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();
    mockPathname = "/login";
    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-login-me-503");
    coord.markAdoptedTokenPendingPolicyVerification("tok-login-me-503");

    function RealLoginMountProbe() {
      useLoginViewModel();
      return <div data-testid="login-page-child">Login</div>;
    }

    mockRefreshToken.mockImplementationOnce(async () => {
      coord.clearAdoptedTokenPendingPolicyVerification("tok-login-me-503");
      return {
        kind: "ok",
        value: {
          accessToken: "tok-login-me-503",
          mustChangePassword: false,
          requireMfaEnrollment: false,
          defaultRedirectPath: "/hub",
        },
      };
    });

    let rejectPrincipal!: (err: unknown) => void;
    mockGetCurrentPrincipal.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectPrincipal = reject;
        }),
    );

    const { rerender } = render(
      <RouteGuard>
        <RealLoginMountProbe />
      </RouteGuard>,
    );

    await waitFor(() => expect(rejectPrincipal).toBeTypeOf("function"));
    // Re-render while /me is still pending: resolution transitions to async_restore_principal.
    rerender(
      <RouteGuard>
        <RealLoginMountProbe />
      </RouteGuard>,
    );
    expect(screen.queryByTestId("login-page-child")).not.toBeInTheDocument();

    // Transient /me failure must still set preserveAuthRecovery: true on /login and render SessionRecoveryView.
    await act(async () => {
      rejectPrincipal(Object.assign(new Error("Principal 503"), { status: 503 }));
    });
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.getByTestId("session-recovery-retry")).toBeInTheDocument();
    expect(screen.getByTestId("session-recovery-signout")).toBeInTheDocument();
    expect(screen.queryByTestId("login-page-child")).not.toBeInTheDocument();
    expect(mockClearSessionOnLoginMount).not.toHaveBeenCalled();
    coord.resetSessionRefreshCoordinator();
  });

  it("keeps policy gate armed and enters SessionRecoveryView when restore or broadcast policy setter throws before mutating memory", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    // 1. Restore path: setRequireMfaEnrollment throws before mutating state -> gate stays armed + SessionRecoveryView.
    mockPathname = "/crm/leads";
    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockAppState.requireMfaEnrollment = false;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-restore-fail");
    coord.recordTokenSessionPolicy("tok-restore-fail", {
      requireMfaEnrollment: true,
      mustChangePassword: false,
      subscriptionStatus: "Active",
    });
    mockAppState.setRequireMfaEnrollment.mockImplementationOnce(() => {
      throw new Error("Store write aborted before memory update");
    });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    const { unmount } = render(
      <RouteGuard>
        <div data-testid="protected-incomplete-restore">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-incomplete-restore")).not.toBeInTheDocument();
    expect(coord.hasPendingAdoptedPolicyVerification("tok-restore-fail")).toBe(true);
    unmount();

    // 2. Broadcast path: sibling broadcast with { policyCommitFailed: true } on an idle authenticated tab
    //    arms pendingPolicyVerificationToken and enters SessionRecoveryView without admitting protected content.
    coord.resetSessionRefreshCoordinator();
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
    mockAppState.requireMfaEnrollment = false;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-bcast-fail");

    render(
      <RouteGuard>
        <div data-testid="protected-incomplete-bcast">Protected</div>
      </RouteGuard>,
    );
    expect(screen.getByTestId("protected-incomplete-bcast")).toBeInTheDocument();

    await act(async () => {
      mockOnTokenRefreshedRef.current?.("tok-bcast-fail", undefined, undefined, {
        policyCommitFailed: true,
      });
    });
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-incomplete-bcast")).not.toBeInTheDocument();
    expect(coord.hasPendingAdoptedPolicyVerification("tok-bcast-fail")).toBe(true);
    coord.resetSessionRefreshCoordinator();
  });

  it("re-evaluates instead of logging out on SESSION_SUPERSEDED refresh error and discards replaced-token principal 503 on /login", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    // 1. Token A's policy check returns SESSION_SUPERSEDED after same-session policy-less token B replaced it:
    //    RouteGuard MUST NOT forceLogout() or wipe token B; it re-runs verification for token B.
    mockPathname = "/crm/leads";
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-A");
    coord.markAdoptedTokenPendingPolicyVerification("tok-A");

    mockRefreshToken
      .mockImplementationOnce(async () => {
        mockAccessToken.mockReturnValue("tok-B");
        coord.markAdoptedTokenPendingPolicyVerification("tok-B");
        return { kind: "err", error: coord.createSessionSupersededError() };
      })
      .mockImplementationOnce(async () => {
        coord.clearAdoptedTokenPendingPolicyVerification("tok-B");
        return {
          kind: "ok",
          value: {
            accessToken: "tok-B",
            mustChangePassword: false,
            requireMfaEnrollment: false,
            defaultRedirectPath: "/crm/leads",
          },
        };
      });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    const { unmount } = render(
      <RouteGuard>
        <div data-testid="protected-after-superseded">Verified B</div>
      </RouteGuard>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("protected-after-superseded")).toBeInTheDocument(),
    );
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockQueryClear).not.toHaveBeenCalled();
    expect(mockRefreshToken).toHaveBeenCalledTimes(2);
    unmount();

    // 2. On /login during async_restore_principal for token A, same-session sibling installs verified
    //    token B while A's /me rejects 503 -> stale 503 is discarded and /me retries cleanly for B.
    vi.clearAllMocks();
    coord.resetSessionRefreshCoordinator();
    mockPathname = "/login";
    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-login-A");

    let rejectPrincipalA!: (err: unknown) => void;
    mockGetCurrentPrincipal
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectPrincipalA = reject;
          }),
      )
      .mockResolvedValueOnce({
        id: "user-1",
        username: "user",
        tenantId: "tenant-1",
      });

    render(
      <RouteGuard>
        <div data-testid="login-child-unused">Login</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(rejectPrincipalA).toBeTypeOf("function"));

    await act(async () => {
      mockAccessToken.mockReturnValue("tok-login-B");
      mockOnTokenRefreshedRef.current?.("tok-login-B", {
        mustChangePassword: false,
        requireMfaEnrollment: false,
        subscriptionStatus: "Active",
      });
      rejectPrincipalA(Object.assign(new Error("Stale A 503"), { status: 503 }));
    });
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
    expect(screen.queryByTestId("session-recovery-view")).not.toBeInTheDocument();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(2);
    coord.resetSessionRefreshCoordinator();
  });

  it.each(["tenant-1", "tenant-2"])(
    "holds recovery when a failed principal write leaves a previous record with the same ID (%s)",
    async (tenantId) => {
      const coord = await import("@core/auth/session-refresh-coordinator");
      coord.resetSessionRefreshCoordinator();
      mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
      mockAccessToken.mockReturnValue("pending-profile-commit");
      mockRefreshToken.mockImplementationOnce(async () => {
        mockHasToken.mockReturnValue(true);
        return { kind: "ok", value: { defaultRedirectPath: "/overview" } };
      });
      mockGetCurrentPrincipal.mockResolvedValue({
        id: "user-1",
        username: "user",
        tenantId,
        permissions: [],
        roles: [],
      });
      mockAppState.setAuth.mockImplementationOnce(() => {
        throw new DOMException("Write failed", "QuotaExceededError");
      });
      const mounted = vi.fn();
      function Protected() {
        mounted();
        return <div>Protected</div>;
      }
      const { unmount } = render(
        <RouteGuard>
          <Protected />
        </RouteGuard>,
      );
      try {
        await waitFor(() => expect(mockAppState.setAuth).toHaveBeenCalledTimes(1));
        expect(await screen.findByTestId("session-recovery-view")).toBeInTheDocument();
        expect(mounted).not.toHaveBeenCalled();
        expect(mockForceLogout).not.toHaveBeenCalled();
      } finally {
        unmount();
        coord.resetSessionRefreshCoordinator();
      }
    },
  );
  it("tolerates commitAuth QuotaExceededError without logout and preserves SessionRecoveryView across null->tenant restoration", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    // 1. commitAuth mutates memory then throws QuotaExceededError: RouteGuard does NOT forceLogout
    //    and completes policy application cleanly.
    mockPathname = "/crm/leads";
    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-quota-auth");
    mockAppState.setAuth.mockImplementationOnce(
      (user: { id: string; username: string; tenantId?: string }) => {
        mockAppState.user = user;
        mockAppState.isAuthenticated = true;
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      },
    );
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    const { unmount } = render(
      <RouteGuard>
        <div data-testid="protected-quota-restored">Restored</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("protected-quota-restored")).toBeInTheDocument());
    expect(mockForceLogout).not.toHaveBeenCalled();
    unmount();

    // 2. Starting with no tenant (`activeTenantId = null`) and restoring `user.tenantId = "tenant-1"`
    //    when policy commit aborts BEFORE mutating memory keeps SessionRecoveryView visible (no scope drift).
    vi.clearAllMocks();
    coord.resetSessionRefreshCoordinator();
    mockUserContextTenantOverride = undefined;
    mockPathname = "/crm/leads";
    mockAppState.isAuthenticated = false;
    mockAppState.user = null;
    mockAppState.requireMfaEnrollment = false;
    mockHasToken.mockReturnValue(true);
    mockAccessToken.mockReturnValue("tok-null-to-tenant");
    coord.recordTokenSessionPolicy("tok-null-to-tenant", {
      requireMfaEnrollment: true,
      mustChangePassword: false,
      subscriptionStatus: "Active",
    });
    mockAppState.setRequireMfaEnrollment.mockImplementationOnce(() => {
      throw new Error("Simulated pre-mutation policy abort");
    });
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "user-1",
      username: "user",
      tenantId: "tenant-1",
    });

    render(
      <RouteGuard>
        <div data-testid="protected-tenant-transition">Blocked</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-tenant-transition")).not.toBeInTheDocument();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(coord.hasPendingAdoptedPolicyVerification("tok-null-to-tenant")).toBe(true);
    coord.resetSessionRefreshCoordinator();
  });

  it("bounds repeated unchanged SESSION_SUPERSEDED refreshes into SessionRecoveryView without clearing sibling session", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    mockPathname = "/crm/leads";
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
    mockHasToken.mockReturnValue(false);
    mockAccessToken.mockReturnValue(null);
    mockRefreshToken.mockResolvedValue({
      kind: "err",
      error: coord.createSessionSupersededError(),
    });

    render(
      <RouteGuard>
        <div data-testid="protected-superseded-loop">Blocked</div>
      </RouteGuard>,
    );

    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(screen.queryByTestId("protected-superseded-loop")).not.toBeInTheDocument();
    expect(mockRefreshToken).toHaveBeenCalledTimes(2);
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockQueryClear).not.toHaveBeenCalled();
    coord.resetSessionRefreshCoordinator();
  });

  it("surfaces bounded recovery on tokenless /login after repeated SESSION_SUPERSEDED without revoking a sibling session", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    const { AuthRepository } = await import("@modules/auth/core/data/repositories/AuthRepository");
    const { STORAGE_KEYS } = await import("@core/config/storage-keys");
    coord.resetSessionRefreshCoordinator();

    const siblingAppStorage = JSON.stringify({
      state: {
        isAuthenticated: true,
        user: { id: "user-1", username: "user", tenantId: "tenant-1" },
      },
    });
    localStorageMap.set("scr_auth_session_instance", "inst-sibling-pending");
    localStorageMap.set(STORAGE_KEYS.APP_STORE, siblingAppStorage);

    mockPathname = "/login";
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
    mockHasToken.mockReturnValue(false);
    mockAccessToken.mockReturnValue(null);
    mockGetSessionInstance.mockReturnValue(null);
    mockReadOriginInstance.mockReturnValue("inst-sibling-pending");
    mockRefreshToken.mockResolvedValue({
      kind: "err",
      error: coord.createSessionSupersededError(),
    });

    const realAuthRepo = new AuthRepository({} as never);
    mockClearSessionOnLoginMount.mockImplementationOnce(() => {
      realAuthRepo.clearSessionOnLoginMount();
    });

    function RealLoginMountAfterSuperseded() {
      useLoginViewModel();
      return <div data-testid="login-form-after-superseded">Login Form</div>;
    }

    const { rerender } = render(
      <RouteGuard>
        <RealLoginMountAfterSuperseded />
      </RouteGuard>,
    );

    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());
    expect(mockRefreshToken).toHaveBeenCalledTimes(2);
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockLogout).not.toHaveBeenCalled();
    expect(mockQueryClear).not.toHaveBeenCalled();
    mockSyncInstance.mockClear();

    // Clicking Sign out from recovery when a sibling instance owns the origin MUST NOT adopt the
    // sibling instance, revoke its cookie, or let LoginView's real clearSessionOnLoginMount wipe
    // shared scr_auth_session_instance or app-storage.
    fireEvent.click(screen.getByTestId("session-recovery-signout"));
    await waitFor(() =>
      expect(screen.getByTestId("login-form-after-superseded")).toBeInTheDocument(),
    );
    await waitFor(() => expect(mockClearSessionOnLoginMount).toHaveBeenCalledTimes(1));
    expect(mockSyncInstance).not.toHaveBeenCalled();
    expect(mockReconcileInstance).not.toHaveBeenCalled();
    expect(mockSetSessionInstance).not.toHaveBeenCalled();
    // Trigger focus/visibility/re-render events that increment checkTrigger/targetKey:
    // login form MUST remain stably open with zero additional silent refresh calls.
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      rerender(
        <RouteGuard>
          <RealLoginMountAfterSuperseded />
        </RouteGuard>,
      );
    });
    expect(screen.getByTestId("login-form-after-superseded")).toBeInTheDocument();
    expect(mockRefreshToken).toHaveBeenCalledTimes(2);
    expect(mockLogout).not.toHaveBeenCalled();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockBroadcastLogout).not.toHaveBeenCalled();
    expect(localStorageMap.get("scr_auth_session_instance")).toBe("inst-sibling-pending");
    expect(localStorageMap.get(STORAGE_KEYS.APP_STORE)).toBe(siblingAppStorage);
    coord.resetSessionRefreshCoordinator();
  });

  it("binds recovery Sign out to the recovery-entry session instance even after focus reconciles to a newer sibling", async () => {
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    mockPathname = "/crm/leads";
    mockAppState.isAuthenticated = true;
    mockAppState.user = { id: "user-1", username: "user", tenantId: "tenant-1" };
    mockHasToken.mockReturnValue(false);
    mockAccessToken.mockReturnValue(null);
    mockGetSessionInstance.mockReturnValue("1.inst-A");
    mockReadOriginInstance.mockReturnValue("1.inst-A");
    mockRefreshToken
      .mockResolvedValueOnce({
        kind: "err",
        error: Object.assign(new Error("Upstream 503"), { status: 503 }),
      })
      .mockImplementationOnce(
        () =>
          new Promise(() => {
            // Keep post-reconciliation refresh pending so only Sign-out's behavior is asserted.
          }),
      );

    render(
      <RouteGuard>
        <div data-testid="protected-focus-recovery">Protected</div>
      </RouteGuard>,
    );
    await waitFor(() => expect(screen.getByTestId("session-recovery-view")).toBeInTheDocument());

    // While recovery is open, a sibling writes 2.inst-B and focus reconciles activeSessionInstanceId
    // to 2.inst-B. Clicking Sign out MUST still respect that recovery belonged to 1.inst-A and NOT
    // revoke 2.inst-B.
    mockReadOriginInstance.mockReturnValue("2.inst-B");
    mockGetSessionInstance.mockReturnValue("2.inst-B");
    fireEvent.click(screen.getByTestId("session-recovery-signout"));
    await waitFor(() =>
      expect(mockReconcileInstance).toHaveBeenCalledWith("2.inst-B", {
        invalidateActiveFlights: true,
      }),
    );
    expect(mockLogout).not.toHaveBeenCalled();
    expect(mockForceLogout).not.toHaveBeenCalled();
    expect(mockBroadcastLogout).not.toHaveBeenCalled();
    coord.resetSessionRefreshCoordinator();
  });
});
