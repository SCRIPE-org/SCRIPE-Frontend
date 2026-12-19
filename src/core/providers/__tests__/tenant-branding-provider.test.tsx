import React from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";

const { mockApiGet, mockAppState } = vi.hoisted(() => ({
  mockApiGet: vi.fn(),
  mockAppState: {
    isAuthenticated: true,
    user: { username: "admin@club.org" },
    setSidebarOpen: vi.fn(),
  },
}));

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => true,
    subscribe: () => () => {},
  },
}));

vi.mock("@core/services/api-factory", () => ({
  getModuleApiService: () => ({
    get: mockApiGet,
  }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: typeof mockAppState) => unknown) => selector(mockAppState),
}));

vi.mock("@core/hooks/use-resolved-file-url", () => ({
  useResolvedFileUrl: (url: string | null | undefined) => url ?? null,
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({ setTheme: vi.fn() }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ setLanguage: vi.fn() }),
}));

import { TenantBrandingProvider } from "../tenant-branding-provider";

describe("TenantBrandingProvider refresh metadata & null mirror clearing", () => {
  const storageBacking = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    storageBacking.clear();
    vi.spyOn(window.localStorage, "getItem").mockImplementation(
      (key: string) => storageBacking.get(key) ?? null,
    );
    vi.spyOn(window.localStorage, "setItem").mockImplementation((key: string, val: string) => {
      storageBacking.set(key, val);
    });
    vi.spyOn(window.localStorage, "removeItem").mockImplementation((key: string) => {
      storageBacking.delete(key);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("refreshes PREF_DASHBOARD_SETTINGS override metadata even when dashboardThemeJson stays identical, and clears stale defaults when refreshed dashboardThemeJson is null", async () => {
    const sharedThemeJson = JSON.stringify({ colorTheme: "lime", layoutTemplate: "minimal" });
    mockApiGet
      .mockResolvedValueOnce({
        tenantId: "t1",
        name: "Club",
        companyName: "Club",
        logoUrl: null,
        faviconUrl: null,
        primaryColor: null,
        secondaryColor: null,
        loginBrandingJson: null,
        loginTextOverridesJson: null,
        customFeaturesJson: null,
        slotConfigJson: null,
        dashboardThemeJson: sharedThemeJson,
        termsOfServiceUrl: null,
        privacyPolicyUrl: null,
        isSafeMode: false,
        allowAdminThemeOverride: true,
        allowedAdminSettingsJson: null,
        settingsVersion: 1,
      })
      .mockResolvedValueOnce({
        tenantId: "t1",
        name: "Club",
        companyName: "Club",
        logoUrl: null,
        faviconUrl: null,
        primaryColor: null,
        secondaryColor: null,
        loginBrandingJson: null,
        loginTextOverridesJson: null,
        customFeaturesJson: null,
        slotConfigJson: null,
        dashboardThemeJson: sharedThemeJson,
        termsOfServiceUrl: null,
        privacyPolicyUrl: null,
        isSafeMode: false,
        allowAdminThemeOverride: false,
        allowedAdminSettingsJson: JSON.stringify(["colorTheme"]),
        settingsVersion: 2,
      })
      .mockResolvedValueOnce({
        tenantId: "t1",
        name: "Club",
        companyName: "Club",
        logoUrl: null,
        faviconUrl: null,
        primaryColor: null,
        secondaryColor: null,
        loginBrandingJson: null,
        loginTextOverridesJson: null,
        customFeaturesJson: null,
        slotConfigJson: null,
        dashboardThemeJson: null,
        termsOfServiceUrl: null,
        privacyPolicyUrl: null,
        isSafeMode: false,
        allowAdminThemeOverride: true,
        allowedAdminSettingsJson: null,
        settingsVersion: 3,
      });

    render(
      <TenantBrandingProvider>
        <div>child</div>
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      const initial = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
      expect(initial._settingsVersion).toBe(1);
    });

    // Metadata-only refresh (identical dashboardThemeJson) MUST update lock flags and version
    await act(async () => {
      window.dispatchEvent(new Event("tenant-branding-refresh"));
    });
    await waitFor(() => {
      const updated = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
      expect(updated._allowAdminOverride).toBe(false);
      expect(updated._allowedAdminPaths).toEqual(["colorTheme"]);
      expect(updated._settingsVersion).toBe(2);
    });

    // Refresh returning dashboardThemeJson: null MUST clear old tenant theme defaults while retaining metadata
    await act(async () => {
      window.dispatchEvent(new Event("tenant-branding-refresh"));
    });
    await waitFor(() => {
      const cleared = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
      expect(cleared._settingsVersion).toBe(3);
      expect(cleared.colorTheme).toBeUndefined();
      expect(cleared.layoutTemplate).toBeUndefined();
      expect(cleared._allowAdminOverride).toBe(true);
    });
  });
});
