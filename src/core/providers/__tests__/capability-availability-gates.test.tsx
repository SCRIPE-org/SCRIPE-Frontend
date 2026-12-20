import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RouteGuard } from "../route-guard";
import { CapabilityUnavailableGate } from "@core/components/tenant-context";
import { en as coreEn } from "@core/locales/en";
import { ar as coreAr } from "@core/locales/ar";

const {
  mockRouterReplace,
  mockRouterPush,
  mockUseAppStore,
  mockUseNavigationStore,
  mockHasToken,
  mockAdminContext,
  mockCanAccessPage,
} = vi.hoisted(() => {
  const mockRouterReplace = vi.fn();
  const mockRouterPush = vi.fn();
  const mockHasToken = vi.fn(() => true);
  const mockCanAccessPage = vi.fn((_path?: string) => true);

  const appState = {
    isAuthenticated: true,
    isAuthTransitioning: false,
    _hasHydrated: true,
    user: { username: "admin@scripe-dev.local" },
    permissions: [] as string[],
    subscriptionStatus: "Active",
    mustChangePassword: false,
    requireMfaEnrollment: false,
    setAuth: vi.fn(),
    logout: vi.fn(),
  };

  const mockUseAppStore = Object.assign(
    (selector: (s: typeof appState) => unknown) => selector(appState),
    { getState: () => appState },
  );

  const navState = {
    routesLoaded: true,
    routesContextKey: "tenant-1:admin@scripe-dev.local",
    routesError: null as string | null,
    routesLoadedAt: 1000,
    workspaceRouteMap: { overview: ["/overview"], admin: ["/audit"] } as Record<string, string[]>,
    workspaceGroups: [
      {
        workspaceKey: "overview",
        effectiveHomeRoute: "/overview",
        isLocked: false,
        accessibleItemCount: 1,
      },
    ],
    routeDescriptors: new Map(),
    isNavSyncedForContext: vi.fn(() => true),
    getRouteDescriptor: vi.fn(() => null),
    hasRouteAccess: vi.fn((_p: string) => true),
    reset: vi.fn(),
  };

  const mockUseNavigationStore = Object.assign(
    (selector: (s: typeof navState) => unknown) => selector(navState),
    { getState: () => navState },
  );

  const mockAdminContext = {
    activeTenantId: "tenant-1" as string | null,
    isPlatform: false,
    isTenant: true,
  };

  return {
    mockRouterReplace,
    mockRouterPush,
    mockUseAppStore,
    mockUseNavigationStore,
    mockHasToken,
    mockAdminContext,
    mockCanAccessPage,
  };
});

let currentPathname = "/media";
let currentLanguage: "en" | "ar" = "en";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    replace: mockRouterReplace,
    push: mockRouterPush,
    back: vi.fn(),
  }),
  usePathname: () => currentPathname,
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ clear: vi.fn() }),
}));

vi.mock("@core/store/useAppStore", () => ({ useAppStore: mockUseAppStore }));
vi.mock("@core/store/useSudoStore", () => ({
  useSudoStore: { getState: () => ({ reset: vi.fn() }) },
}));
vi.mock("@core/store/usePatOneTimeSecretStore", () => ({
  usePatOneTimeSecretStore: { getState: () => ({ clearPendingReceipt: vi.fn() }) },
}));
vi.mock("@core/navigation/store/useNavigationStore", () => ({
  useNavigationStore: mockUseNavigationStore,
}));
vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      refreshToken: vi.fn(),
      getCurrentPrincipal: vi.fn(),
      logout: vi.fn().mockResolvedValue(undefined),
    },
  }),
}));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({ canAccessPage: mockCanAccessPage }),
}));
vi.mock("@core/providers/navigation-provider", () => ({
  useNavigation: () => ({ refreshNavigation: vi.fn() }),
}));
vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: () => mockAdminContext,
}));
vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: mockHasToken,
    isTokenExpired: () => false,
    getAccessToken: () => "tok-valid",
    clearTokens: vi.fn(),
    subscribe: () => () => {},
  },
}));
vi.mock("@core/ui/layout/deferred-dashboard-layout", () => ({
  DeferredDashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dashboard-layout">{children}</div>
  ),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => {
    const dict = currentLanguage === "ar" ? coreAr : coreEn;
    const lookup = (key: string): string => {
      const value = key.split(".").reduce<unknown>((acc, part) => {
        if (acc && typeof acc === "object" && part in acc) {
          return (acc as Record<string, unknown>)[part];
        }
        return undefined;
      }, dict);
      return typeof value === "string" ? value : key;
    };
    return {
      t: lookup,
      direction: currentLanguage === "ar" ? ("rtl" as const) : ("ltr" as const),
      language: currentLanguage,
    };
  },
}));

describe("Capability Availability Lifecycle & Direct-URL Recovery (SCRIPE-832)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentLanguage = "en";
    mockHasToken.mockReturnValue(true);
    mockUseAppStore.getState().isAuthenticated = true;
    mockUseAppStore.getState().user = { username: "admin@scripe-dev.local" };
    mockAdminContext.activeTenantId = "tenant-1";
    mockAdminContext.isPlatform = false;
    mockAdminContext.isTenant = true;
    mockCanAccessPage.mockReturnValue(true);
    const nav = mockUseNavigationStore.getState();
    nav.routesLoaded = true;
    nav.routesContextKey = "tenant-1:admin@scripe-dev.local";
    nav.routesError = null;
    nav.isNavSyncedForContext.mockReturnValue(true);
    nav.getRouteDescriptor.mockReturnValue(null);
    nav.hasRouteAccess.mockReturnValue(true);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("renders inline unavailable recovery with zero redirect and zero mount for dev routes in production (832-NEG-01)", () => {
    vi.stubEnv("NODE_ENV", "production");
    mockHasToken.mockReturnValue(false);
    mockUseAppStore.getState().isAuthenticated = false;

    for (const devRoute of ["/skeleton-poc", "/sileo-playground"]) {
      currentPathname = devRoute;
      const { unmount } = render(
        <RouteGuard>
          <div data-testid="dev-child">Dev Tool</div>
        </RouteGuard>,
      );

      expect(screen.queryByTestId("dev-child")).not.toBeInTheDocument();
      const gate = screen.getByTestId("capability-unavailable-gate");
      expect(gate.tagName).toBe("MAIN");
      expect(gate).toHaveAttribute("data-availability", "retired");
      expect(gate).not.toHaveTextContent(devRoute);
      expect(screen.getByTestId("gate-go-login")).toBeInTheDocument();
      expect(screen.queryByTestId("gate-go-hub")).not.toBeInTheDocument();
      expect(screen.queryByTestId("feature-gate-upgrade")).not.toBeInTheDocument();
      expect(mockRouterReplace).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("renders inline retired recovery with zero redirect and zero mount for retired customization routes (832-NEG-02)", () => {
    const retiredRoutes = [
      "/customization/themes",
      "/customization/gallery",
      "/customization/menus",
    ];

    for (const retiredRoute of retiredRoutes) {
      currentPathname = retiredRoute;
      const { unmount } = render(
        <RouteGuard>
          <div data-testid="retired-child">Legacy View</div>
        </RouteGuard>,
      );

      expect(screen.queryByTestId("retired-child")).not.toBeInTheDocument();
      expect(screen.getByTestId("dashboard-layout")).toBeInTheDocument();
      const gate = screen.getByTestId("capability-unavailable-gate");
      expect(gate).toHaveAttribute("data-availability", "retired");
      expect(screen.queryByTestId("feature-gate-upgrade")).not.toBeInTheDocument();
      expect(mockRouterReplace).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("renders CapabilityUnavailableGate inside DashboardLayout without upgrade CTA for deferred routes (832-NEG-03)", () => {
    for (const deferredRoute of ["/media", "/customization/menus/customize", "/marketplace"]) {
      currentPathname = deferredRoute;
      const { unmount } = render(
        <RouteGuard>
          <div data-testid="deferred-child">Deferred View</div>
        </RouteGuard>,
      );

      expect(screen.queryByTestId("deferred-child")).not.toBeInTheDocument();
      expect(screen.getByTestId("dashboard-layout")).toBeInTheDocument();
      const gate = screen.getByTestId("capability-unavailable-gate");
      expect(gate).toHaveAttribute("data-availability", "deferred");
      expect(gate).toHaveTextContent(coreEn.contextGates.capabilityUnavailable.deferred.title);
      expect(screen.queryByTestId("feature-gate-upgrade")).not.toBeInTheDocument();
      expect(mockRouterReplace).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("routes direct unauthorized /audit deep links to /not-authorized without silent workspace redirect (832-NEG-06)", () => {
    currentPathname = "/audit";
    mockCanAccessPage.mockReturnValue(false);

    const { unmount } = render(
      <RouteGuard>
        <div data-testid="audit-child">Audit Log</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("audit-child")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    expect(mockRouterReplace).not.toHaveBeenCalled();
    unmount();

    vi.clearAllMocks();
    mockCanAccessPage.mockReturnValue(true);
    mockUseNavigationStore.getState().hasRouteAccess.mockReturnValue(false);

    render(
      <RouteGuard>
        <div data-testid="audit-child">Audit Log</div>
      </RouteGuard>,
    );

    expect(screen.queryByTestId("audit-child")).not.toBeInTheDocument();
    expect(mockRouterPush).toHaveBeenCalledWith("/not-authorized");
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("renders CapabilityUnavailableGate with localized EN/AR RTL parity, LTR BiDi route code, touch floor, and zero upgrade CTAs", () => {
    currentLanguage = "ar";
    render(
      <CapabilityUnavailableGate status="preview" routePattern="/customization/menus/customize" />,
    );

    const gate = screen.getByTestId("capability-unavailable-gate");
    expect(gate).toHaveAttribute("dir", "rtl");
    expect(gate).toHaveAttribute("data-availability", "preview");
    expect(gate).toHaveTextContent(coreAr.contextGates.capabilityUnavailable.preview.title);
    const code = gate.querySelector("code");
    expect(code).toHaveAttribute("dir", "ltr");
    expect(code?.className).toContain("break-all");
    expect(code?.className).toContain("max-w-full");
    expect(screen.getByTestId("gate-go-hub").className).toContain("min-h-11");
    expect(screen.getByTestId("gate-go-back").className).toContain("min-h-11");
    expect(screen.queryByTestId("feature-gate-upgrade")).not.toBeInTheDocument();
  });
});
