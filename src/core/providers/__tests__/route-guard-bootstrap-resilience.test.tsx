/** RouteGuard transient recovery, deep-link safety, splashless shell, and NavigationStore v4 tests. */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TransientSessionRefreshError } from "@core/auth/auth-failure-classifier";
import {
  buildPostAuthEntryUrl,
  extractEligibleDeepLink,
  isSafeRedirectTarget,
} from "@core/common/redirect-safety";

const mockPush = vi.fn();
const mockHasToken = vi.fn(() => false);
const mockRefreshToken = vi.fn();
const mockGetCurrentPrincipal = vi.fn();
const mockForceLogout = vi.fn();
const mockQueryClear = vi.fn();
const noop = vi.fn();
let mockPathname = "/crm/leads";

const mockAppState = {
  user: null as { id: string; username: string; tenantId?: string } | null,
  isAuthenticated: true,
  isAuthTransitioning: false,
  _hasHydrated: true,
  mustChangePassword: false,
  requireMfaEnrollment: false,
  subscriptionStatus: null,
  defaultRedirectPath: "/overview",
  permissions: [] as string[],
  roles: [] as string[],
  logout: mockForceLogout,
  setAuth: vi.fn((user: { id: string; username: string; tenantId?: string }) => {
    mockAppState.user = user;
    mockAppState.isAuthenticated = true;
  }),
  setDefaultRedirectPath: noop,
  setSubscriptionInfo: noop,
  setMustChangePassword: noop,
  setRequireMfaEnrollment: noop,
  setTenantCode: noop,
};
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: noop, prefetch: noop, back: noop }),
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
    setAccessToken: vi.fn(),
    clearTokens: vi.fn(),
    subscribe: () => () => {},
  },
}));

vi.mock("@core/common/broadcast-auth", () => ({
  authBroadcast: {
    onTokenRefreshed: () => () => {},
    onLoginSuccess: () => () => {},
    onLogout: () => () => {},
    broadcastLogout: vi.fn(),
  },
}));

vi.mock("@core/common/env-helper", () => ({ isDesktopMode: () => false }));
vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      refreshToken: mockRefreshToken,
      getCurrentPrincipal: mockGetCurrentPrincipal,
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
  useNavigation: () => ({ refreshNavigation: vi.fn(), switchWorkspace: vi.fn() }),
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
vi.mock("@core/providers/useAdminSettingsSync", () => ({
  useAdminSettingsSync: () => ({ isSettingsReady: true, isTransitioning: false }),
}));
vi.mock("@core/providers/tenant-branding-provider", () => ({
  TenantBrandingProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useTenantBranding: () => ({ isLoading: false }),
}));
vi.mock("@core/hooks/use-resolved-file-url", () => ({ useResolvedFileUrl: () => null }));
vi.mock("@core/ui/layout/shared/tenant-context-banner", () => ({
  TenantContextBanner: () => null,
}));
vi.mock("@core/components/GracePeriodBanner", () => ({ GracePeriodBanner: () => null }));
vi.mock("@core/components/PaymentWallDialog", () => ({ PaymentWallDialog: () => null }));
vi.mock("@core/data-exchange/presentation/components/DataExchangeFloatingDock", () => ({
  DataExchangeFloatingDock: () => null,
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
import { AuthenticatedShellFrame } from "@core/ui/layout/shared/authenticated-shell-frame";
import { NAV_STORE_VERSION, useNavigationStore } from "@core/navigation/store/useNavigationStore";

describe("RouteGuard transient resilience, deep-link security, splashless shell, and nav store", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/crm/leads";
    mockHasToken.mockReturnValue(false);
    mockAppState.user = null;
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

  afterEach(() => vi.restoreAllMocks());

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

  it("auto-retries on browser online event when principal restoration hits offline TypeError", async () => {
    mockHasToken.mockReturnValue(true);
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    mockGetCurrentPrincipal
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({ id: "user-1", username: "admin", tenantId: "tenant-1" });

    render(
      <RouteGuard>
        <div data-testid="protected-principal">Recovered</div>
      </RouteGuard>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("session-recovery-view")).toHaveAttribute(
        "data-recovery-reason",
        "offline",
      ),
    );
    expect(mockForceLogout).not.toHaveBeenCalled();

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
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

  it("rejects open-redirect payloads and enforces deep-link vs fallback entry resolution", () => {
    const scriptPayload = ["javascript", "alert(1)"].join(":");
    expect(isSafeRedirectTarget("//evil.com")).toBe(false);
    expect(isSafeRedirectTarget("https://evil.com/phish")).toBe(false);
    expect(isSafeRedirectTarget("/%5cevil.com")).toBe(false);
    expect(extractEligibleDeepLink(scriptPayload)).toBeNull();
    expect(extractEligibleDeepLink("/crm/leads?tab=open")).toBe("/crm/leads?tab=open");
    expect(buildPostAuthEntryUrl({ redirect: "/crm/leads" })).toBe("/?redirect=%2Fcrm%2Fleads");
    expect(buildPostAuthEntryUrl({ redirect: "//evil.com" })).toBe("/");
  });

  it("renders AuthenticatedShellFrame without any artificial 2200ms splash delay", async () => {
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    sessionStorage.setItem("scr_just_logged_in", "1");
    render(
      <AuthenticatedShellFrame>
        <div data-testid="instant-shell-child">Ready</div>
      </AuthenticatedShellFrame>,
    );
    await waitFor(() => expect(screen.getByTestId("instant-shell-child")).toBeInTheDocument());
    expect(
      setTimeoutSpy.mock.calls.some(([, delay]) => typeof delay === "number" && delay >= 2000),
    ).toBe(false);
  });

  it("never persists or rehydrates routesLoaded=true or landingResolution in useNavigationStore", () => {
    const opts = useNavigationStore.persist.getOptions();
    const partialized = opts.partialize?.(useNavigationStore.getState()) as Record<string, unknown>;
    expect(partialized).toMatchObject({
      version: NAV_STORE_VERSION,
      routesLoaded: false,
      routesLoadedAt: null,
    });
    const merged = opts.merge?.(
      {
        version: NAV_STORE_VERSION,
        routesLoaded: true,
        routesLoadedAt: Date.now(),
        allRoutesArray: ["/crm/leads"],
        workspaceRouteMap: { crm: ["/crm/leads"] },
        activeWorkspaceKey: "crm",
        contextKey: "t1:u1",
      },
      useNavigationStore.getState(),
    );
    expect(merged).toMatchObject({
      routesLoaded: false,
      routesLoadedAt: null,
      landingResolution: null,
    });
  });
});
