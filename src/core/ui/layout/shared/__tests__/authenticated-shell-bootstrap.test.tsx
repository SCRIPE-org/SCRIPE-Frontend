/** Splashless AuthenticatedShellFrame rendering, deep-link safety, and NavigationStore v4 tests. */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildPostAuthEntryUrl,
  extractEligibleDeepLink,
  isSafeRedirectTarget,
} from "@core/common/redirect-safety";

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
vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      user: { id: "u-1", username: "admin", firstName: "Admin", avatarUrl: null },
      subscriptionStatus: null,
      gracePhase: null,
      editionName: null,
      isAuthenticated: true,
    }),
}));

import { AuthenticatedShellFrame } from "@core/ui/layout/shared/authenticated-shell-frame";
import { NAV_STORE_VERSION, useNavigationStore } from "@core/navigation/store/useNavigationStore";

describe("AuthenticatedShellFrame splashless bootstrap, deep-link safety & NavigationStore v4", () => {
  beforeEach(() => {
    sessionStorage.clear();
    useNavigationStore.setState({
      routesLoaded: true,
      routesLoadedAt: Date.now(),
      isInitialLoading: false,
      routesError: null,
    });
  });

  afterEach(() => vi.restoreAllMocks());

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

  it("never persists or rehydrates routesLoaded=true or landingResolution in useNavigationStore", () => {
    const opts = useNavigationStore.persist.getOptions();
    expect(opts.partialize?.(useNavigationStore.getState())).toMatchObject({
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
