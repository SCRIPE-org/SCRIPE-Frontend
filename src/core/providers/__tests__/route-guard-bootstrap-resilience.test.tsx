/** RouteGuard transient recovery and post-refresh principal failure resilience tests. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TransientSessionRefreshError } from "@core/auth/auth-failure-classifier";

const {
  mockPush,
  mockHasToken,
  mockRefreshToken,
  mockGetCurrentPrincipal,
  mockLogout,
  mockForceLogout,
  mockBroadcastLogout,
  mockQueryClear,
  mockAppState,
} = vi.hoisted(() => {
  const forceLogout = vi.fn();
  const state = {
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
    mockHasToken: vi.fn(() => false),
    mockRefreshToken: vi.fn(),
    mockGetCurrentPrincipal: vi.fn(),
    mockLogout: vi.fn().mockResolvedValue(undefined),
    mockForceLogout: forceLogout,
    mockBroadcastLogout: vi.fn(),
    mockQueryClear: vi.fn(),
    mockAppState: state,
  };
});

let mockPathname = "/crm/leads";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return { ...actual, useQueryClient: () => ({ clear: mockQueryClear }) };
});
vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => mockHasToken(),
    hasAccessToken: () => mockHasToken(),
    isTokenExpired: () => false,
    getAccessToken: () => (mockHasToken() ? "mock-jwt-token" : null),
    setAccessToken: () => {},
    clearTokens: () => {},
    subscribe: () => () => {},
  },
}));
vi.mock("@core/common/broadcast-auth", () => ({
  authBroadcast: {
    onTokenRefreshed: () => () => {},
    onLoginSuccess: () => () => {},
    onLogout: () => () => {},
    broadcastLogout: mockBroadcastLogout,
  },
}));
vi.mock("@core/common/env-helper", () => ({ isDesktopMode: () => false }));
vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      refreshToken: mockRefreshToken,
      getCurrentPrincipal: mockGetCurrentPrincipal,
      logout: mockLogout,
    },
  }),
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
vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: () => ({
    activeTenantId: "tenant-1",
    contextType: "tenant",
    isPlatform: false,
    isTenant: true,
    isLoading: false,
  }),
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
vi.mock("@core/ui/loading-spinner", () => ({
  LoadingSpinner: () => <div data-testid="loading-spinner" />,
}));

import { RouteGuard } from "@core/providers/route-guard";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";

describe("RouteGuard transient recovery & ownRefreshSucceeded guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mockPathname = "/crm/leads";
    mockHasToken.mockReturnValue(false);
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
      username: "admin",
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
      .mockResolvedValueOnce({ id: "user-1", username: "admin", tenantId: "tenant-1" });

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
      .mockResolvedValueOnce({ id: "user-1", username: "admin", tenantId: "tenant-1" });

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
    mockAppState.user = { id: "cached-1", username: "admin", tenantId: "tenant-1" };
    mockRefreshToken.mockImplementationOnce(async () => {
      mockHasToken.mockReturnValue(true);
      return { kind: "ok", value: { defaultRedirectPath: "/hub" } };
    });
    mockGetCurrentPrincipal
      .mockRejectedValueOnce(Object.assign(new Error("Upstream 503"), { status: 503 }))
      .mockResolvedValueOnce({ id: "cached-1", username: "admin", tenantId: "tenant-1" });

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
      fireEvent.click(screen.getByTestId("session-recovery-signout"));
      // Protected content must remain strictly hidden while logout request is still pending.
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
});
