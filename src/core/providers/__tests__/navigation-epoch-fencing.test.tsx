import * as React from "react";
import { act, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ContextScopeStaleError,
  advanceContextCacheEpoch,
  ensureContextCacheIsolation,
  performUnifiedContextPurge,
} from "@core/cache";
import { NavigationProvider, isTransientHttpError, useNavigation } from "../navigation-provider";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { NavigationData } from "@core/navigation/domain/entities/NavigationData";
import { WorkspaceGroup } from "@core/navigation/domain/entities/WorkspaceGroup";
import { useAppStore } from "@core/store/useAppStore";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";

const mockFetchBootstrap = vi.fn();
const mockFetchWorkspaceMenu = vi.fn();
const navTestState = { tenantId: "tenant-alpha" as string | null, token: true };

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/hub",
}));

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => navTestState.token,
    getAccessToken: () => (navTestState.token ? "jwt-token-alpha" : null),
    clearTokens: () => {
      navTestState.token = false;
    },
    subscribe: () => () => {},
  },
}));

vi.mock("@core/common/broadcast-auth", () => ({
  authBroadcast: { onImpersonation: () => () => {} },
}));

vi.mock("@core/hooks/useUserContext", () => ({
  useUserContext: () => ({
    activeTenantId: navTestState.tenantId,
    isPlatform: navTestState.tenantId === null,
  }),
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    navigationRepository: {
      fetchNavigationBootstrap: (...args: unknown[]) => mockFetchBootstrap(...args),
      fetchWorkspaceMenu: (...args: unknown[]) => mockFetchWorkspaceMenu(...args),
    },
  }),
}));

function buildBootstrapFixture() {
  const crmGroup = new WorkspaceGroup({
    workspaceId: "ws-crm",
    workspaceKey: "crm",
    workspaceNameEn: "CRM",
    workspaceNameAr: "المبيعات",
    workspaceIcon: "Users",
    workspaceSortOrder: 1,
    colorHue: 180,
    colorChroma: 0.14,
    workspaceType: "Module",
    menuItems: [],
    isLocked: false,
    homeRoute: "/crm",
    platformHomeRoute: null,
    effectiveHomeRoute: "/crm",
    isPinned: true,
    pinSortOrder: 1,
    contextScope: "TenantOnly",
    accessibleItemCount: 2,
  });
  return {
    navigationData: new NavigationData({
      menuItems: [],
      routes: ["/crm/leads"],
      workspaceGroups: [crmGroup.toData()],
    }),
    routes: ["/crm/leads", "/hub"],
    workspaceRouteMap: { crm: ["/crm/leads"] },
    routeDescriptors: [
      {
        route: "/crm/leads",
        accessState: "authorized" as const,
        workspaceKey: "crm",
        requiredFeature: null,
        requiresTenantContext: false,
      },
    ],
    landingResolution: {
      targetKind: "workspace" as const,
      route: "/crm",
      workspaceKey: "crm",
      sourceReason: "UserPreference" as const,
      isEnforced: false,
      enforcingRoleName: null,
      wasFallbackApplied: false,
      fallbackReason: null,
    },
  };
}

function seedSession(permissions = ["CRM.Leads.Read"]) {
  useAppStore.setState({
    user: new SessionPrincipal({
      principalType: "user",
      id: "u-1",
      username: "alice",
      firstName: "Alice",
      lastName: "User",
      phoneNumber: "+1000000000",
      userTypeName: "User",
      tenantId: "tenant-alpha",
    }),
    isAuthenticated: true,
    isAuthTransitioning: false,
    _hasHydrated: true,
    mustChangePassword: false,
    requireMfaEnrollment: false,
    permissions,
    roles: [],
    restrictedFields: {},
  });
}

describe("NavigationProvider stale-epoch fencing & permission-change store reset", () => {
  let queryClient: QueryClient;
  let cleanupIsolation: () => void;

  beforeEach(() => {
    vi.clearAllMocks();
    navTestState.tenantId = "tenant-alpha";
    navTestState.token = true;
    useNavigationStore.getState().clearRouteData();
    useNavigationStore.getState().reset();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    cleanupIsolation = ensureContextCacheIsolation(queryClient);
    seedSession();
  });

  it("never retries ContextScopeStaleError and blocks stale bootstrap resolve/reject store writes", async () => {
    expect(isTransientHttpError(new ContextScopeStaleError())).toBe(false);

    let resolveBootstrap: ((v: ReturnType<typeof buildBootstrapFixture>) => void) | null = null;
    let rejectBootstrap: ((e: Error) => void) | null = null;
    mockFetchBootstrap
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveBootstrap = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((_res, reject) => {
            rejectBootstrap = reject;
          }),
      );

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <NavigationProvider>{children}</NavigationProvider>
      </QueryClientProvider>
    );
    const { rerender } = render(<div />, { wrapper });
    await waitFor(() => expect(resolveBootstrap).not.toBeNull());

    act(() => {
      performUnifiedContextPurge(queryClient, "tenant-switch", {
        clearStoresAndPreferences: true,
        preservePublicQueries: true,
      });
      resolveBootstrap?.(buildBootstrapFixture());
    });
    await act(async () => Promise.resolve());

    expect(useNavigationStore.getState().routesLoaded).toBe(false);
    expect(useNavigationStore.getState().allRoutes.size).toBe(0);
    expect(useNavigationStore.getState().isNavSyncedForContext("tenant-alpha:alice")).toBe(false);

    act(() => {
      advanceContextCacheEpoch();
    });
    rerender(<div />);
    await waitFor(() => expect(rejectBootstrap).not.toBeNull());
    act(() => {
      advanceContextCacheEpoch();
      rejectBootstrap?.(new Error("Stale Tenant A network failure"));
    });
    await act(async () => Promise.resolve());

    expect(useNavigationStore.getState().routesError).toBeNull();
    cleanupIsolation();
  });

  it("blocks late JIT fetchWorkspaceMenu writes after epoch advance and clears nav store synchronously on permission-change", async () => {
    mockFetchBootstrap.mockResolvedValue(buildBootstrapFixture());
    let resolveWs: ((v: NavigationData) => void) | null = null;
    mockFetchWorkspaceMenu.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveWs = resolve;
        }),
    );

    let fetchWs: ((key: string) => Promise<NavigationData | null>) | null = null;
    const Consumer = () => {
      fetchWs = useNavigation().fetchWorkspaceMenu;
      return null;
    };
    render(
      <QueryClientProvider client={queryClient}>
        <NavigationProvider>
          <Consumer />
        </NavigationProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => expect(useNavigationStore.getState().routesLoaded).toBe(true));
    expect(useNavigationStore.getState().isNavSyncedForContext("tenant-alpha:alice")).toBe(true);

    let pendingWs!: Promise<NavigationData | null>;
    act(() => {
      pendingWs = fetchWs!("venue");
    });
    await waitFor(() => expect(resolveWs).not.toBeNull());

    act(() => {
      advanceContextCacheEpoch();
      resolveWs?.(
        new NavigationData({ menuItems: [], routes: ["/venue/bookings"], workspaceGroups: [] }),
      );
    });
    expect(await pendingWs).toBeNull();
    expect(useNavigationStore.getState().hasWorkspaceData("venue")).toBe(false);

    // Synchronous permDigest change resets NavigationStore immediately before React effects flush
    act(() => {
      useAppStore.setState({ permissions: ["CRM.Leads.Read", "CRM.Deals.Write"] });
      expect(useNavigationStore.getState().routesLoaded).toBe(false);
      expect(useNavigationStore.getState().allRoutes.size).toBe(0);
      expect(useNavigationStore.getState().isNavSyncedForContext("tenant-alpha:alice")).toBe(false);
    });
    cleanupIsolation();
  });
});
