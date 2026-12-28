import React from "react";
import { renderToString } from "react-dom/server";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { RouteGuard } from "../route-guard";
import type { AuthorizedRouteDescriptor } from "@core/navigation/domain/interfaces/INavigationRepository";
import { STORAGE_KEYS } from "@core/config/storage-keys";

const {
  mockRouterReplace,
  mockRouterPush,
  mockUseAppStore,
  mockUseNavigationStore,
  mockHasToken,
  mockClearTokens,
  mockGetCurrentPrincipal,
  mockRefreshToken,
  mockRefreshNavigation,
  mockQueryClear,
  mockUserContext,
  mockRouteDescriptors,
} = vi.hoisted(() => {
  const mockRouterReplace = vi.fn();
  const mockRouterPush = vi.fn();
  const mockGetCurrentPrincipal = vi.fn();
  const mockRefreshToken = vi.fn();
  const mockRefreshNavigation = vi.fn();
  const mockQueryClear = vi.fn();
  const mockClearTokens = vi.fn();
  const mockHasToken = vi.fn(() => true);

  const mockUserContext = {
    activeTenantId: "tenant-1" as string | null,
    contextType: "tenant" as "platform" | "tenant",
    isPlatform: false,
    isTenant: true,
    isImpersonating: false,
    activeTenantName: "Tenant One",
    isHydrated: true,
  };

  const mockAppState = {
    principalType: "user" as "user" | "customer_account" | null,
    isAuthenticated: true,
    isAuthTransitioning: false,
    _hasHydrated: true,
    subscriptionStatus: null as string | null,
    mustChangePassword: false,
    requireMfaEnrollment: false,
    defaultRedirectPath: "/overview",
    user: { id: "user-1", username: "user" } as { id: string; username: string } | null,
    roles: [] as Array<{ id: string; roleCode: string; roleName: string }>,
    permissions: [] as string[],
    logout: vi.fn(),
    setAuth: vi.fn(),
    setSubscriptionInfo: vi.fn(),
    setMustChangePassword: vi.fn(),
    setRequireMfaEnrollment: vi.fn(),
  };

  const mockUseAppStore = Object.assign(
    (selector: (state: typeof mockAppState) => unknown) => selector(mockAppState),
    {
      getState: () => mockAppState,
    },
  );

  const mockRouteDescriptors = new Map<string, AuthorizedRouteDescriptor>();

  const mockNavigationState = {
    allRoutes: new Set([
      "/dashboard",
      "/activate-workspace",
      "/crm",
      "/venue",
      "/data-exchange",
      "/tenants",
    ]),
    routeDescriptors: mockRouteDescriptors,
    workspaceRouteMap: {} as Record<string, string[]>,
    routesLoaded: true,
    routesContextKey: "tenant-1:user" as string | null,
    routesError: null as string | null,
    isNavSyncedForContext: vi.fn(
      (expectedKey?: string | null) =>
        mockNavigationState.routesLoaded &&
        !mockNavigationState.routesError &&
        (!expectedKey || mockNavigationState.routesContextKey === expectedKey),
    ),
    getRouteDescriptor: vi.fn((p: string) => mockRouteDescriptors.get(p) ?? null),
    hasRouteAccess: vi.fn((_p: string) => true),
    reset: vi.fn(),
  };

  const mockUseNavigationStore = Object.assign(
    (selector: (state: typeof mockNavigationState) => unknown) => selector(mockNavigationState),
    {
      getState: () => mockNavigationState,
    },
  );

  return {
    mockRouterReplace,
    mockRouterPush,
    mockUseAppStore,
    mockUseNavigationStore,
    mockHasToken,
    mockClearTokens,
    mockGetCurrentPrincipal,
    mockRefreshToken,
    mockRefreshNavigation,
    mockQueryClear,
    mockUserContext,
    mockRouteDescriptors,
  };
});

let currentPathname = "/dashboard";
let mockCanAccessPage = vi.fn((_p?: string) => true);

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    replace: mockRouterReplace,
    push: mockRouterPush,
  }),
  usePathname: () => currentPathname,
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: mockUseAppStore,
}));

vi.mock("@core/navigation/store/useNavigationStore", () => ({
  useNavigationStore: mockUseNavigationStore,
}));

vi.mock("@core/hooks/useUserContext", () => ({
  useUserContext: () => mockUserContext,
}));

vi.mock("@core/providers/navigation-provider", () => ({
  useNavigation: () => ({
    refreshNavigation: mockRefreshNavigation,
  }),
}));

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: mockHasToken,
    clearTokens: mockClearTokens,
  },
}));

vi.mock("@core/common/broadcast-auth", () => ({
  authBroadcast: {
    onTokenRefreshed: vi.fn(),
  },
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      getCurrentPrincipal: mockGetCurrentPrincipal,
      refreshToken: mockRefreshToken,
    },
  }),
}));

vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({
    canAccessPage: (p: string) => mockCanAccessPage(p),
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock("@core/common/logger", () => ({
  appLogger: {
    debug: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
    clear: mockQueryClear,
  }),
}));

vi.mock("@core/ui/skeleton-composites", () => ({
  ShellBootstrapSkeleton: () => <div data-testid="shell-bootstrap-skeleton">Loading...</div>,
}));

vi.mock("@core/ui/layout/dashboard-layout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dashboard-layout">{children}</div>
  ),
}));

vi.mock("@core/components/tenant-context", () => ({
  TenantContextRequiredGate: ({ routePattern }: { routePattern?: string }) => (
    <div data-testid="tenant-context-gate" data-route={routePattern ?? ""} />
  ),
  PlatformContextRequiredGate: ({ routePattern }: { routePattern?: string }) => (
    <div data-testid="platform-context-gate" data-route={routePattern ?? ""} />
  ),
  FeatureUnavailableGate: ({ featureKey }: { featureKey?: string | null }) => (
    <div data-testid="feature-unavailable-gate" data-feature={featureKey ?? ""} />
  ),
  CapabilityUnavailableGate: ({
    status,
    routePattern,
    standalone,
    primaryAction,
  }: {
    status: string;
    routePattern?: string | null;
    standalone?: boolean;
    primaryAction?: "hub" | "login";
  }) => (
    <div
      data-testid="capability-unavailable-gate"
      data-availability={status}
      data-route={routePattern ?? ""}
      data-standalone={standalone ? "true" : "false"}
      data-primary-action={primaryAction ?? "hub"}
    />
  ),
  NavigationErrorRecovery: ({ error, onRetry }: { error?: string | null; onRetry: () => void }) => (
    <div data-testid="nav-error-recovery" data-error={error ?? ""}>
      <button onClick={onRetry}>Retry Navigation</button>
    </div>
  ),
}));

describe("RouteGuard - Hardened Phase 2 Option C Security & Context Gates", () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    vi.clearAllMocks();
    currentPathname = "/dashboard";
    window.history.replaceState({}, "", "/");
    mockCanAccessPage.mockReset();
    mockCanAccessPage.mockReturnValue(true);

    mockUserContext.activeTenantId = "tenant-1";
    mockUserContext.contextType = "tenant";
    mockUserContext.isPlatform = false;
    mockUserContext.isTenant = true;

    const appState = mockUseAppStore.getState();
    appState.isAuthenticated = true;
    appState.isAuthTransitioning = false;
    appState._hasHydrated = true;
    appState.subscriptionStatus = null;
    appState.principalType = "user";
    appState.mustChangePassword = false;
    appState.requireMfaEnrollment = false;
    appState.defaultRedirectPath = "/overview";
    appState.user = { id: "user-1", username: "user" };
    appState.permissions = [];
    appState.roles = [];

    mockHasToken.mockReturnValue(true);

    mockRouteDescriptors.clear();
    const navState = mockUseNavigationStore.getState();
    navState.routesLoaded = true;
    navState.routesContextKey = "tenant-1:user";
    navState.routesError = null;
    navState.workspaceRouteMap = {};
    navState.hasRouteAccess.mockReset();
    navState.hasRouteAccess.mockReturnValue(true);
    navState.getRouteDescriptor.mockImplementation(
      (p: string) => mockRouteDescriptors.get(p) ?? null,
    );
    navState.isNavSyncedForContext.mockImplementation(
      (expectedKey?: string | null) =>
        navState.routesLoaded &&
        !navState.routesError &&
        (!expectedKey || navState.routesContextKey === expectedKey),
    );
  });

  afterEach(() => {
    vi.stubEnv("NODE_ENV", originalEnv ?? "test");
  });

  it("allows access when subscription status is normal", () => {
    mockUseAppStore.getState().subscriptionStatus = "Active";

    render(
      <RouteGuard>
        <div data-testid="child-content">Dashboard Content</div>
      </RouteGuard>,
    );

    expect(screen.getByTestId("child-content")).toBeInTheDocument();
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("redirects to /activate-workspace when subscription is PendingPayment on /dashboard", () => {
    mockUseAppStore.getState().subscriptionStatus = "PendingPayment";
    currentPathname = "/dashboard";

    render(
      <RouteGuard>
        <div data-testid="child-content">Dashboard Content</div>
      </RouteGuard>,
    );

    expect(mockRouterReplace).toHaveBeenCalledWith("/activate-workspace");
    expect(screen.queryByTestId("child-content")).not.toBeInTheDocument();
  });

  it("renders /activate-workspace normally when subscription is PendingPayment", () => {
    mockUseAppStore.getState().subscriptionStatus = "PendingPayment";
    currentPathname = "/activate-workspace";

    render(
      <RouteGuard>
        <div data-testid="child-content">Activation Content</div>
      </RouteGuard>,
    );

    expect(screen.getByTestId("child-content")).toBeInTheDocument();
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("allows unauthenticated access to public routes including /bookings/guest and /signup/finalize", () => {
    mockUseAppStore.getState().isAuthenticated = false;
    mockHasToken.mockReturnValue(false);

    for (const pubPath of [
      "/bookings/guest",
      "/signup/finalize",
      "/authorize",
      "/terms",
      "/privacy",
    ]) {
      currentPathname = pubPath;
      const { unmount } = render(
        <RouteGuard>
          <div data-testid="public-content">{pubPath}</div>
        </RouteGuard>,
      );
      expect(screen.getByTestId("public-content")).toBeInTheDocument();
      expect(mockRouterPush).not.toHaveBeenCalled();
      expect(mockRouterReplace).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("allows unknown routes (not in APP_ROUTE_MANIFEST) to pass through cleanly for 404 rendering without redirecting", () => {
    mockUseAppStore.getState().isAuthenticated = false;
    mockHasToken.mockReturnValue(false);
    currentPathname = "/nonexistent-404-page/sub";

    render(
      <RouteGuard>
        <div data-testid="not-found-content">404 Not Found</div>
      </RouteGuard>,
    );

    expect(screen.getByTestId("not-found-content")).toBeInTheDocument();
    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("redirects a signed-out tab without ending a sibling's pending workspace recovery", () => {
    const app = mockUseAppStore.getState();
    app.isAuthenticated = false;
    app.user = null;
    app.principalType = null;
    mockHasToken.mockReturnValue(false);
    currentPathname = "/venue";
    sessionStorage.clear();
    const pending = JSON.stringify({
      version: 2,
      state: {
        pendingWorkspaceKey: "v2:user:platform:sibling",
        principalType: "user",
        user: null,
        isAuthenticated: true,
        permissions: [],
        roles: [],
        restrictedFields: {},
      },
    });
    vi.mocked(localStorage.getItem).mockImplementation((key) =>
      key === STORAGE_KEYS.APP_STORE ? pending : null,
    );
    try {
      render(
        <RouteGuard>
          <div data-testid="venue-content" />
        </RouteGuard>,
      );
      expect(screen.queryByTestId("venue-content")).not.toBeInTheDocument();
      expect(mockRouterPush).toHaveBeenCalledWith("/login?redirect=%2Fvenue");
      expect(mockRefreshToken).not.toHaveBeenCalled();
      expect(app.logout).not.toHaveBeenCalled();
      expect(localStorage.removeItem).not.toHaveBeenCalledWith(STORAGE_KEYS.APP_STORE);
    } finally {
      vi.mocked(localStorage.getItem).mockReset();
    }
  });

  it("redirects unauthenticated access on protected routes to /login with safe encoded ?redirect= target", () => {
    mockUseAppStore.getState().isAuthenticated = false;
    mockHasToken.mockReturnValue(false);
    currentPathname = "/venue";
    window.history.replaceState({}, "", "/venue?view=week");

    render(
      <RouteGuard>
        <div data-testid="venue-content">Venue Content</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("venue-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith(
      `/login?redirect=${encodeURIComponent("/venue?view=week")}`,
    );
  });

  it("blocks retired /dashboard-preview and prod /sileo-playground inline without leaking routePattern", async () => {
    mockUseAppStore.getState().isAuthenticated = true;
    mockHasToken.mockReturnValue(true);
    currentPathname = "/dashboard-preview";

    const { unmount } = render(
      <RouteGuard>
        <div data-testid="preview-content">Preview</div>
      </RouteGuard>,
    );
    expect(screen.queryByTestId("preview-content")).not.toBeInTheDocument();
    const previewGate = await screen.findByTestId("capability-unavailable-gate");
    expect(previewGate).toHaveAttribute("data-availability", "retired");
    expect(previewGate).toHaveAttribute("data-route", "/dashboard-preview");
    expect(mockRouterPush).not.toHaveBeenCalled();
    unmount();

    vi.clearAllMocks();
    mockUseAppStore.getState().isAuthenticated = true;
    mockHasToken.mockReturnValue(true);
    vi.stubEnv("NODE_ENV", "production");
    currentPathname = "/sileo-playground";

    const { unmount: unmountAuthDev } = render(
      <RouteGuard>
        <div data-testid="sileo-content">Playground</div>
      </RouteGuard>,
    );
    expect(screen.queryByTestId("sileo-content")).not.toBeInTheDocument();
    const authGate = await screen.findByTestId("capability-unavailable-gate");
    expect(authGate).toHaveAttribute("data-availability", "retired");
    expect(authGate).toHaveAttribute("data-route", "");
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(mockRouterPush).not.toHaveBeenCalled();
    unmountAuthDev();

    vi.clearAllMocks();
    mockUseAppStore.getState().isAuthenticated = false;
    mockHasToken.mockReturnValue(false);
    render(
      <RouteGuard>
        <div data-testid="sileo-content">Playground</div>
      </RouteGuard>,
    );
    const unauthGate = screen.getByTestId("capability-unavailable-gate");
    expect(unauthGate).toHaveAttribute("data-standalone", "true");
    expect(unauthGate).toHaveAttribute("data-route", "");
    expect(unauthGate).toHaveAttribute("data-primary-action", "login");
  });

  it("eliminates old SYSTEM_PAGES /crm and /settings prefix bypasses and enforces fail-closed PBAC", () => {
    currentPathname = "/crm";
    mockCanAccessPage.mockReturnValue(false);

    const { unmount } = render(
      <RouteGuard>
        <div data-testid="crm-content">CRM Overview</div>
      </RouteGuard>,
    );
    expect(screen.queryByTestId("crm-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    unmount();

    vi.clearAllMocks();
    currentPathname = "/settings/permissions";
    mockCanAccessPage.mockReturnValue(false);
    render(
      <RouteGuard>
        <div data-testid="settings-perm-content">Permissions</div>
      </RouteGuard>,
    );
    expect(screen.queryByTestId("settings-perm-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
  });

  it("allows /hub and exact /settings as explicit shell_authenticated routes while enforcing PBAC and menu_bound access on /overview", () => {
    mockUseNavigationStore.getState().hasRouteAccess.mockReturnValue(false);
    for (const shellPath of ["/hub", "/settings"]) {
      currentPathname = shellPath;
      const { unmount } = render(
        <RouteGuard>
          <div data-testid="shell-content">{shellPath}</div>
        </RouteGuard>,
      );
      expect(screen.getByTestId("shell-content")).toBeInTheDocument();
      expect(mockRouterPush).not.toHaveBeenCalled();
      unmount();
    }

    // /overview is now menu_bound with menuRouteKey "/overview" (requires dashboard.view + authorized menu)
    vi.clearAllMocks();
    currentPathname = "/overview";
    mockCanAccessPage.mockImplementation((p?: string) => p !== "/overview");
    const { unmount: unmountPbac } = render(
      <RouteGuard>
        <div data-testid="overview-content">/overview</div>
      </RouteGuard>,
    );
    expect(screen.queryByTestId("overview-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    unmountPbac();

    vi.clearAllMocks();
    mockCanAccessPage.mockReturnValue(true);
    mockUseNavigationStore
      .getState()
      .hasRouteAccess.mockImplementation((p: string) => p === "/crm");
    mockUseNavigationStore.getState().workspaceRouteMap = { crm: ["/crm"] };
    render(
      <RouteGuard>
        <div data-testid="overview-content">/overview</div>
      </RouteGuard>,
    );
    expect(screen.queryByTestId("overview-content")).not.toBeInTheDocument();
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
  });

  it("enforces requiresTenantContext on shell_authenticated routes /my-plan and /my-subscription", async () => {
    mockUserContext.activeTenantId = null;
    mockUserContext.isPlatform = true;
    mockUserContext.isTenant = false;
    mockUseNavigationStore.getState().routesContextKey = "platform:user";

    for (const tenantShellRoute of ["/my-plan", "/my-subscription"]) {
      currentPathname = tenantShellRoute;
      const { unmount } = render(
        <RouteGuard>
          <div data-testid="tenant-shell-content">{tenantShellRoute}</div>
        </RouteGuard>,
      );
      expect(screen.queryByTestId("tenant-shell-content")).not.toBeInTheDocument();
      expect(await screen.findByTestId("tenant-context-gate")).toHaveAttribute(
        "data-route",
        tenantShellRoute,
      );
      unmount();
    }
  });

  it("renders TenantContextRequiredGate for /work-items when in Platform context (832-NEG-05)", async () => {
    mockUserContext.activeTenantId = null;
    mockUserContext.isPlatform = true;
    mockUserContext.isTenant = false;
    mockUseNavigationStore.getState().routesContextKey = "platform:user";
    mockRouteDescriptors.clear();
    currentPathname = "/work-items";

    render(
      <RouteGuard>
        <div data-testid="work-items-content">Work Items</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("work-items-content")).not.toBeInTheDocument();
    expect(await screen.findByTestId("tenant-context-gate")).toHaveAttribute(
      "data-route",
      "/work-items",
    );
  });

  it("routes authenticated users visiting /login through auth_to_workspace using Tier 0 and ?redirect= via '/'", () => {
    currentPathname = "/login";
    window.history.replaceState({}, "", "/login?redirect=%2Fcrm%2Fleads");
    mockUseAppStore.getState().defaultRedirectPath = "/stale-overview-leak";
    const { unmount } = render(
      <RouteGuard>
        <div data-testid="login-screen">Login</div>
      </RouteGuard>,
    );
    expect(mockRouterReplace).toHaveBeenCalledWith(
      `/?redirect=${encodeURIComponent("/crm/leads")}`,
    );
    unmount();

    vi.clearAllMocks();
    mockUseAppStore.getState().subscriptionStatus = "PendingPayment";
    const { unmount: unmountPending } = render(
      <RouteGuard>
        <div data-testid="login-screen">Login</div>
      </RouteGuard>,
    );
    expect(mockRouterReplace).toHaveBeenCalledWith("/activate-workspace");
    unmountPending();

    vi.clearAllMocks();
    mockUseAppStore.getState().mustChangePassword = true;
    render(
      <RouteGuard>
        <div data-testid="login-screen">Login</div>
      </RouteGuard>,
    );
    expect(mockRouterReplace).toHaveBeenCalledWith("/change-password");
  });

  it("blocks protected children during SSR pre-mount (!isMounted) while allowing public pages", () => {
    currentPathname = "/crm";
    const protectedHtml = renderToString(
      <RouteGuard>
        <div data-testid="protected-ssr">Secret CRM Data</div>
      </RouteGuard>,
    );
    expect(protectedHtml).not.toContain("Secret CRM Data");
    expect(protectedHtml).toContain("shell-bootstrap-skeleton");

    currentPathname = "/login";
    mockUseAppStore.getState().isAuthenticated = false;
    mockHasToken.mockReturnValue(false);
    const publicHtml = renderToString(
      <RouteGuard>
        <div data-testid="public-ssr">Login Screen</div>
      </RouteGuard>,
    );
    expect(publicHtml).toContain("Login Screen");
  });

  it("never flashes unauthorized children synchronously when transitioning from an allowed route to a denied route", () => {
    let deniedRenderCount = 0;
    const DeniedChild = () => {
      deniedRenderCount += 1;
      return <div data-testid="denied-child">Denied</div>;
    };

    currentPathname = "/overview";
    const { rerender } = render(
      <RouteGuard>
        <div data-testid="overview-child">Overview</div>
      </RouteGuard>,
    );
    expect(screen.getByTestId("overview-child")).toBeInTheDocument();

    currentPathname = "/crm";
    mockCanAccessPage.mockImplementation((p?: string) => p !== "/crm");
    rerender(
      <RouteGuard>
        <DeniedChild />
      </RouteGuard>,
    );

    expect(deniedRenderCount).toBe(0);
    expect(screen.queryByTestId("denied-child")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
  });

  it("blocks fail-open when navigation is not yet synced for current contextKey and recovers with NavigationErrorRecovery on routesError", () => {
    currentPathname = "/crm";
    const navState = mockUseNavigationStore.getState();
    navState.isNavSyncedForContext.mockReturnValue(false);

    const { rerender } = render(
      <RouteGuard>
        <div data-testid="crm-content">CRM</div>
      </RouteGuard>,
    );
    expect(screen.queryByTestId("crm-content")).not.toBeInTheDocument();
    expect(screen.getByTestId("shell-bootstrap-skeleton")).toBeInTheDocument();
    expect(mockRouterPush).not.toHaveBeenCalled();

    navState.routesError = "503 Navigation Service Unavailable";
    rerender(
      <RouteGuard>
        <div data-testid="crm-content">CRM</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("crm-content")).not.toBeInTheDocument();
    const recovery = screen.getByTestId("nav-error-recovery");
    expect(recovery).toBeInTheDocument();
    expect(recovery).toHaveAttribute("data-error", "503 Navigation Service Unavailable");

    fireEvent.click(screen.getByText("Retry Navigation"));
    expect(mockRefreshNavigation).toHaveBeenCalledTimes(1);
  });

  it("renders TenantContextRequiredGate inside DashboardLayout without mounting the child page", async () => {
    let childMounted = 0;
    const SensitivePage = () => {
      childMounted += 1;
      return <div data-testid="data-exchange-page">Data Exchange</div>;
    };

    currentPathname = "/data-exchange";
    mockRouteDescriptors.set("/data-exchange", {
      route: "/data-exchange",
      accessState: "tenant_context_required",
      requiresTenantContext: true,
    });
    mockUseNavigationStore.getState().hasRouteAccess.mockReturnValue(false);

    render(
      <RouteGuard>
        <SensitivePage />
      </RouteGuard>,
    );

    expect(childMounted).toBe(0);
    expect(await screen.findByTestId("dashboard-layout")).toBeInTheDocument();
    expect(await screen.findByTestId("tenant-context-gate")).toHaveAttribute(
      "data-route",
      "/data-exchange",
    );
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it("renders PlatformContextRequiredGate and FeatureUnavailableGate inside DashboardLayout without mounting the child page", async () => {
    let childMounted = 0;
    const GuardedPage = () => {
      childMounted += 1;
      return <div data-testid="guarded-page">Guarded</div>;
    };

    currentPathname = "/tenants";
    mockRouteDescriptors.set("/tenants", {
      route: "/tenants",
      accessState: "platform_context_required",
      requiresTenantContext: false,
    });
    mockUseNavigationStore.getState().hasRouteAccess.mockReturnValue(false);

    const { rerender } = render(
      <RouteGuard>
        <GuardedPage />
      </RouteGuard>,
    );

    expect(childMounted).toBe(0);
    expect(await screen.findByTestId("dashboard-layout")).toBeInTheDocument();
    expect(screen.getByTestId("platform-context-gate")).toHaveAttribute("data-route", "/tenants");

    currentPathname = "/crm";
    mockRouteDescriptors.set("/crm", {
      route: "/crm",
      accessState: "feature_disabled",
      requiredFeature: "CRM.Core",
      requiresTenantContext: false,
    });
    rerender(
      <RouteGuard>
        <GuardedPage />
      </RouteGuard>,
    );

    expect(childMounted).toBe(0);
    expect(screen.getByTestId("feature-unavailable-gate")).toHaveAttribute(
      "data-feature",
      "CRM.Core",
    );
  });

  it("routes unauthorized direct /crm deep links to /not-authorized without silent redirect (832-R1)", () => {
    const navState = mockUseNavigationStore.getState();
    navState.hasRouteAccess.mockImplementation((p: string) => p === "/overview");
    navState.workspaceRouteMap = { user: ["/overview"] };
    currentPathname = "/crm";
    mockRouteDescriptors.clear();

    render(
      <RouteGuard>
        <div data-testid="crm-content">CRM</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("crm-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("routes PBAC-denied direct /crm deep links to /not-authorized even when sibling workspace routes exist (832-R1)", () => {
    const navState = mockUseNavigationStore.getState();
    currentPathname = "/crm";
    mockCanAccessPage.mockImplementation((p?: string) => p !== "/crm");
    mockRouteDescriptors.set("/crm", {
      route: "/crm",
      accessState: "authorized",
      workspaceKey: "crm",
      requiresTenantContext: true,
    });
    navState.hasRouteAccess.mockImplementation(
      (p: string) => p === "/overview" || p === "/crm/leads",
    );
    navState.workspaceRouteMap = {
      user: ["/overview"],
      crm: ["/crm/leads"],
    };

    render(
      <RouteGuard>
        <div data-testid="crm-content">CRM</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("crm-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("routes nav-denied direct /hrms deep links to /not-authorized without silent sibling redirect (832-R1)", () => {
    const navState = mockUseNavigationStore.getState();
    currentPathname = "/hrms";
    mockCanAccessPage.mockImplementation(
      (p?: string) => p === "/hrms" || p === "/hrms/employment-records",
    );
    navState.hasRouteAccess.mockImplementation(
      (p: string) => p === "/overview" || p === "/hrms/employment-records",
    );
    navState.workspaceRouteMap = {
      user: ["/overview"],
      hrms: ["/hrms/employment-records"],
    };

    render(
      <RouteGuard>
        <div data-testid="hrms-content">HRMS</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("hrms-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("keeps /hrms fail-closed at /not-authorized for zero-HRMS callers without bouncing to /hub or /venue (832-R1)", () => {
    const navState = mockUseNavigationStore.getState();
    currentPathname = "/hrms";
    mockCanAccessPage.mockImplementation((p?: string) => p === "/hub" || p === "/venue");
    navState.hasRouteAccess.mockImplementation((p: string) => p === "/venue");
    navState.workspaceRouteMap = {
      venue: ["/venue"],
    };

    render(
      <RouteGuard>
        <div data-testid="hrms-content">HRMS</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("hrms-content")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("performs complete forceLogout cleanup (including app-storage) and redirects cleanly when Case 4 returns null principal", async () => {
    const removeItemSpy = vi.spyOn(window.localStorage, "removeItem");
    window.localStorage.setItem(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({ state: { isAuthenticated: true } }),
    );
    mockUseAppStore.getState().isAuthenticated = false;
    mockHasToken.mockReturnValue(true);
    mockGetCurrentPrincipal.mockResolvedValue(null);
    currentPathname = "/venue";

    render(
      <RouteGuard>
        <div data-testid="venue-content">Venue</div>
      </RouteGuard>,
    );

    await waitFor(() => {
      expect(mockClearTokens).toHaveBeenCalled();
      expect(mockUseNavigationStore.getState().reset).toHaveBeenCalled();
      expect(mockUseAppStore.getState().logout).toHaveBeenCalled();
      expect(mockQueryClear).toHaveBeenCalled();
      expect(removeItemSpy).toHaveBeenCalledWith(STORAGE_KEYS.APP_STORE);
      expect(mockRouterPush).toHaveBeenCalledWith(
        `/login?redirect=${encodeURIComponent("/venue")}`,
      );
    });
  });

  it("passes principal permissions and roles directly to setAuth in Case 4 without inheriting stale permissions", async () => {
    mockUseAppStore.getState().isAuthenticated = false;
    mockUseAppStore.getState().permissions = ["tenants.delete"];
    mockHasToken.mockReturnValue(true);
    mockGetCurrentPrincipal.mockResolvedValue({
      id: "user-2",
      username: "limited",
      permissions: [],
      roles: [],
    });
    currentPathname = "/hub";

    render(
      <RouteGuard>
        <div data-testid="hub-content">Hub</div>
      </RouteGuard>,
    );

    await waitFor(() => {
      expect(mockUseAppStore.getState().setAuth).toHaveBeenCalledWith(
        expect.objectContaining({ id: "user-2" }),
        [],
        [],
      );
    });
  });

  it("preserves ?redirect= and cleans app-storage when Case 2 silent refresh fails", async () => {
    const removeItemSpy = vi.spyOn(window.localStorage, "removeItem");
    window.localStorage.setItem(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({ state: { isAuthenticated: true } }),
    );
    mockUseAppStore.getState().isAuthenticated = true;
    mockHasToken.mockReturnValue(false);
    mockRefreshToken.mockResolvedValue({ kind: "error", error: "expired" });
    currentPathname = "/crm";

    render(
      <RouteGuard>
        <div data-testid="crm-content">CRM</div>
      </RouteGuard>,
    );

    await waitFor(() => {
      expect(mockClearTokens).toHaveBeenCalled();
      expect(mockUseAppStore.getState().logout).toHaveBeenCalled();
      expect(removeItemSpy).toHaveBeenCalledWith(STORAGE_KEYS.APP_STORE);
      expect(mockRouterPush).toHaveBeenCalledWith(`/login?redirect=${encodeURIComponent("/crm")}`);
    });
  });

  it("keeps the Account shell mounted without shell-bootstrap-skeleton blank flash when navigating across /account/* routes", () => {
    let shellMountCount = 0;
    let shellUnmountCount = 0;
    const PersistentAccountShell = ({ children }: { children: React.ReactNode }) => {
      React.useEffect(() => {
        shellMountCount += 1;
        return () => {
          shellUnmountCount += 1;
        };
      }, []);
      return <div data-testid="persistent-account-shell">{children}</div>;
    };

    currentPathname = "/account/integrations";
    const { rerender } = render(
      <RouteGuard>
        <PersistentAccountShell>
          <div data-testid="integrations-page">Integrations</div>
        </PersistentAccountShell>
      </RouteGuard>,
    );

    expect(shellMountCount).toBe(1);
    expect(shellUnmountCount).toBe(0);
    expect(screen.getByTestId("integrations-page")).toBeInTheDocument();
    expect(screen.queryByTestId("shell-bootstrap-skeleton")).not.toBeInTheDocument();

    for (const nextRoute of [
      "/account/integrations/new",
      "/account/integrations/pat-123",
      "/account/security",
      "/account/dossier",
    ]) {
      currentPathname = nextRoute;
      rerender(
        <RouteGuard>
          <PersistentAccountShell>
            <div data-testid="account-target-page">{nextRoute}</div>
          </PersistentAccountShell>
        </RouteGuard>,
      );

      expect(screen.getByTestId("persistent-account-shell")).toBeInTheDocument();
      expect(screen.getByTestId("account-target-page")).toHaveTextContent(nextRoute);
      expect(screen.queryByTestId("shell-bootstrap-skeleton")).not.toBeInTheDocument();
      expect(shellMountCount).toBe(1);
      expect(shellUnmountCount).toBe(0);
    }
  });

  it("keeps DashboardLayout shell mounted across intra-context menu_bound navigations and permission updates", () => {
    let shellMountCount = 0;
    const PersistentWorkspaceShell = ({ children }: { children: React.ReactNode }) => {
      React.useEffect(() => {
        shellMountCount += 1;
      }, []);
      return <div data-testid="persistent-workspace-shell">{children}</div>;
    };

    currentPathname = "/overview";
    const { rerender } = render(
      <RouteGuard>
        <PersistentWorkspaceShell>
          <div data-testid="workspace-page">/overview</div>
        </PersistentWorkspaceShell>
      </RouteGuard>,
    );

    expect(shellMountCount).toBe(1);
    expect(screen.queryByTestId("shell-bootstrap-skeleton")).not.toBeInTheDocument();

    currentPathname = "/crm";
    rerender(
      <RouteGuard>
        <PersistentWorkspaceShell>
          <div data-testid="workspace-page">/crm</div>
        </PersistentWorkspaceShell>
      </RouteGuard>,
    );
    expect(shellMountCount).toBe(1);
    expect(screen.getByTestId("workspace-page")).toHaveTextContent("/crm");
    expect(screen.queryByTestId("shell-bootstrap-skeleton")).not.toBeInTheDocument();

    mockUseAppStore.getState().permissions = ["crm.leads.view"];
    currentPathname = "/venue";
    rerender(
      <RouteGuard>
        <PersistentWorkspaceShell>
          <div data-testid="workspace-page">/venue</div>
        </PersistentWorkspaceShell>
      </RouteGuard>,
    );
    expect(shellMountCount).toBe(1);
    expect(screen.getByTestId("workspace-page")).toHaveTextContent("/venue");
    expect(screen.queryByTestId("shell-bootstrap-skeleton")).not.toBeInTheDocument();
  });

  it("still blocks unauthorized children synchronously when transitioning from an allowed Account route to a denied module route", () => {
    let deniedRenderCount = 0;
    const DeniedChild = () => {
      deniedRenderCount += 1;
      return <div data-testid="denied-child">Denied</div>;
    };

    currentPathname = "/account/integrations";
    const { rerender } = render(
      <RouteGuard>
        <div data-testid="account-integrations">Integrations</div>
      </RouteGuard>,
    );
    expect(screen.getByTestId("account-integrations")).toBeInTheDocument();

    currentPathname = "/crm";
    mockCanAccessPage.mockImplementation((p?: string) => p !== "/crm");
    rerender(
      <RouteGuard>
        <DeniedChild />
      </RouteGuard>,
    );

    expect(deniedRenderCount).toBe(0);
    expect(screen.queryByTestId("denied-child")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
  });

  it("keeps persistent outer shell mounted inside RouteGuard while an inner Suspense route transition displays its skeleton", async () => {
    let resolveRoute!: (mod: { default: React.ComponentType }) => void;
    const LazyCreatePat = React.lazy(
      () =>
        new Promise<{ default: React.ComponentType }>((res) => {
          resolveRoute = res;
        }),
    );

    const ShellWithSuspense = ({ children }: { children: React.ReactNode }) => (
      <div data-testid="account-shell">
        <header data-testid="account-topbar">Topbar</header>
        <aside data-testid="account-rail">Left Rail</aside>
        <React.Suspense fallback={<div data-testid="pat-create-skeleton">Skeleton</div>}>
          {children}
        </React.Suspense>
      </div>
    );

    currentPathname = "/account/integrations";
    const { rerender } = render(
      <RouteGuard>
        <ShellWithSuspense>
          <div data-testid="integrations-view">Integrations</div>
        </ShellWithSuspense>
      </RouteGuard>,
    );
    expect(screen.getByTestId("account-topbar")).toBeInTheDocument();
    expect(screen.getByTestId("integrations-view")).toBeInTheDocument();

    currentPathname = "/account/integrations/new";
    rerender(
      <RouteGuard>
        <ShellWithSuspense>
          <LazyCreatePat />
        </ShellWithSuspense>
      </RouteGuard>,
    );

    expect(screen.getByTestId("account-topbar")).toBeInTheDocument();
    expect(screen.getByTestId("account-rail")).toBeInTheDocument();
    expect(screen.getByTestId("pat-create-skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("shell-bootstrap-skeleton")).not.toBeInTheDocument();

    resolveRoute({ default: () => <div data-testid="pat-create-view">Create PAT</div> });
    await waitFor(() => {
      expect(screen.getByTestId("pat-create-view")).toBeInTheDocument();
    });
    expect(screen.getByTestId("account-topbar")).toBeInTheDocument();
    expect(screen.getByTestId("account-rail")).toBeInTheDocument();
  });

  it("holds loading without redirecting to /login while isAuthTransitioning is true during impersonation handoff", () => {
    currentPathname = "/users";
    mockHasToken.mockReturnValue(false);
    mockUseAppStore.getState().isAuthenticated = true;
    mockUseAppStore.getState().isAuthTransitioning = true;
    mockUseAppStore.getState().user = null;
    mockUseNavigationStore.getState().routesLoaded = false;

    render(
      <RouteGuard>
        <div data-testid="users-content">Users</div>
      </RouteGuard>,
    );

    expect(screen.getByTestId("shell-bootstrap-skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("users-content")).not.toBeInTheDocument();
    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(mockRefreshToken).not.toHaveBeenCalled();
    expect(mockGetCurrentPrincipal).not.toHaveBeenCalled();
  });

  it("restores principal via Case 4 when hasToken and isAuthenticated are true but user was scrubbed during identity transition", async () => {
    currentPathname = "/hub";
    mockHasToken.mockReturnValue(true);
    mockUseAppStore.getState().isAuthenticated = true;
    mockUseAppStore.getState().isAuthTransitioning = false;
    mockUseAppStore.getState().user = null;
    mockGetCurrentPrincipal.mockResolvedValueOnce({
      id: "impersonated-1",
      username: "ahly.front_desk",
      permissions: ["venue-dashboard.view"],
      roles: [],
    });

    render(
      <RouteGuard>
        <div data-testid="hub-content">Hub</div>
      </RouteGuard>,
    );

    await waitFor(() => {
      expect(mockGetCurrentPrincipal).toHaveBeenCalledTimes(1);
    });
    expect(mockUseAppStore.getState().setAuth).toHaveBeenCalledWith(
      expect.objectContaining({ username: "ahly.front_desk" }),
      ["venue-dashboard.view"],
      [],
    );
    expect(mockRouterPush).not.toHaveBeenCalledWith(expect.stringContaining("/login"));
  });

  it("does not bounce authenticated users away from /forgot-password or /reset-password and skips silent refresh there", () => {
    for (const recoveryPath of ["/forgot-password", "/reset-password"]) {
      vi.clearAllMocks();
      currentPathname = recoveryPath;
      mockUseAppStore.getState().isAuthenticated = true;
      mockHasToken.mockReturnValue(false);

      const { unmount } = render(
        <RouteGuard>
          <div data-testid={`recovery-${recoveryPath}`}>Recovery Content</div>
        </RouteGuard>,
      );

      expect(screen.getByTestId(`recovery-${recoveryPath}`)).toBeInTheDocument();
      expect(mockRouterReplace).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
      expect(mockRefreshToken).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("redirects authenticated sessions with requireMfaEnrollment=true to /account/security?mfa_enroll=true and permits /account/security", () => {
    currentPathname = "/dashboard";
    mockUseAppStore.getState().requireMfaEnrollment = true;

    const { rerender } = render(
      <RouteGuard>
        <div data-testid="dashboard-content">Dashboard</div>
      </RouteGuard>,
    );

    expect(mockRouterReplace).toHaveBeenCalledWith("/account/security?mfa_enroll=true");
    expect(screen.queryByTestId("dashboard-content")).not.toBeInTheDocument();

    vi.clearAllMocks();
    currentPathname = "/account/security";
    rerender(
      <RouteGuard>
        <div data-testid="security-content">Security</div>
      </RouteGuard>,
    );

    expect(screen.getByTestId("security-content")).toBeInTheDocument();
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it.each([
    ["customer_account", "/account/security"],
    ["customer_account", "/account/dossier"],
    [null, "/account/security"],
  ] as const)("denies %s the operational account route %s", (family, path) => {
    mockUseAppStore.getState().principalType = family;
    currentPathname = path;
    render(
      <RouteGuard>
        <div data-testid="operator-console" />
      </RouteGuard>,
    );
    expect(screen.queryByTestId("operator-console")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
  });

  it("permits customer enrollment only while mandatory and redirects other account pages to setup", () => {
    const store = mockUseAppStore.getState();
    store.principalType = "customer_account";
    store.requireMfaEnrollment = true;
    currentPathname = "/account/dossier";
    const page = () => (
      <RouteGuard>
        <div data-testid="enrollment" />
      </RouteGuard>
    );
    const { rerender } = render(page());
    expect(mockRouterReplace).toHaveBeenCalledWith("/account/security?mfa_enroll=true");
    currentPathname = "/account/security";
    rerender(page());
    expect(screen.getByTestId("enrollment")).toBeInTheDocument();
    store.requireMfaEnrollment = false;
    rerender(page());
    expect(screen.queryByTestId("enrollment")).not.toBeInTheDocument();
  });

  it("prioritizes mustChangePassword over requireMfaEnrollment in the auth-wall ordering", () => {
    currentPathname = "/dashboard";
    mockUseAppStore.getState().mustChangePassword = true;
    mockUseAppStore.getState().requireMfaEnrollment = true;

    render(
      <RouteGuard>
        <div data-testid="dashboard-content">Dashboard</div>
      </RouteGuard>,
    );

    expect(mockRouterReplace).toHaveBeenCalledWith("/change-password");
  });

  it("allows /logout cleanly without stalling behind PendingPayment, mustChangePassword, requireMfaEnrollment, or token-loss redirect loops (FE-LOW-01)", () => {
    currentPathname = "/logout";
    mockUseAppStore.getState().subscriptionStatus = "PendingPayment";
    mockUseAppStore.getState().mustChangePassword = true;
    mockUseAppStore.getState().requireMfaEnrollment = true;

    const { rerender } = render(
      <RouteGuard>
        <div data-testid="logout-content">Signing out...</div>
      </RouteGuard>,
    );

    expect(screen.getByTestId("logout-content")).toBeInTheDocument();
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(mockRouterPush).not.toHaveBeenCalled();

    // Even unauthenticated or missing in-memory token during logout transitions passes cleanly
    mockHasToken.mockReturnValue(false);
    mockUseAppStore.getState().isAuthenticated = false;
    rerender(
      <RouteGuard>
        <div data-testid="logout-content">Signing out...</div>
      </RouteGuard>,
    );
    expect(screen.getByTestId("logout-content")).toBeInTheDocument();
    expect(mockRouterPush).not.toHaveBeenCalled();
  });
});
