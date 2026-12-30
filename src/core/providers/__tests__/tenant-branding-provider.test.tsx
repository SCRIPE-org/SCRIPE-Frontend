import React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BRAND } from "@core/config/branding";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { TENANTS_ENDPOINTS } from "@core/config/api-endpoints";

const {
  mockApiGet,
  mockApiGetPublic,
  mockAppState,
  tokenState,
  tokenListeners,
  sessionCleanupListeners,
  contextCleanupListeners,
} = vi.hoisted(() => ({
  mockApiGet: vi.fn(),
  mockApiGetPublic: vi.fn(),
  mockAppState: {
    isAuthenticated: true,
    user: { username: "user@club.org" } as { username: string; tenantCode?: string | null } | null,
    requireMfaEnrollment: false,
    mustChangePassword: false,
    tenantCode: null as string | null,
    setSidebarOpen: vi.fn(),
  },
  tokenState: {
    hasToken: true,
  },
  tokenListeners: new Set<() => void>(),
  sessionCleanupListeners: new Set<() => void>(),
  contextCleanupListeners: new Set<() => void>(),
}));

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => tokenState.hasToken,
    subscribe: (listener: () => void) => {
      tokenListeners.add(listener);
      return () => {
        tokenListeners.delete(listener);
      };
    },
  },
}));

vi.mock("@core/common/session-cleanup-registry", () => ({
  registerSessionCleanupCallback: (cb: () => void) => {
    sessionCleanupListeners.add(cb);
    return () => {
      sessionCleanupListeners.delete(cb);
    };
  },
  registerContextTransitionCleanupCallback: (cb: () => void) => {
    contextCleanupListeners.add(cb);
    return () => {
      contextCleanupListeners.delete(cb);
    };
  },
}));

vi.mock("@core/services/api-factory", () => ({
  getModuleApiService: () => ({
    get: mockApiGet,
    getPublic: mockApiGetPublic,
  }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: typeof mockAppState) => unknown) => selector(mockAppState),
}));

vi.mock("@core/hooks/use-resolved-file-url", () => ({
  useResolvedFileUrl: (url: string | null | undefined) => url ?? "",
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({ setTheme: vi.fn(), resolvedTheme: "light" }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ setLanguage: vi.fn() }),
}));

import { TenantBrandingProvider, useTenantBranding } from "../tenant-branding-provider";
import {
  normalizeSafeTenantCode,
  normalizeSafeTenantDomain,
  projectSafePublicBranding,
  resolvePreMfaBrandingLookup,
} from "../pre-mfa-branding";

function BrandingProbe() {
  const ctx = useTenantBranding();
  return (
    <div>
      <span data-testid="app-name">{ctx.appName}</span>
      <span data-testid="logo-url">{ctx.vectorLogoUrl}</span>
      <span data-testid="primary-color">{ctx.primaryColor ?? "none"}</span>
      <span data-testid="theme-mode">{ctx.governedThemeMode}</span>
      <span data-testid="is-tenant">{String(ctx.isTenantContext)}</span>
      <span data-testid="is-loading">{String(ctx.isLoading)}</span>
      <span data-testid="default-theme">{ctx.defaultThemeMode ?? "none"}</span>
      <span data-testid="default-lang">{ctx.defaultLanguage ?? "none"}</span>
      <span data-testid="default-sidebar">
        {ctx.defaultSidebarCollapsed === null ? "none" : String(ctx.defaultSidebarCollapsed)}
      </span>
    </div>
  );
}

describe("TenantBrandingProvider refresh metadata, null mirror clearing, and pre-MFA governance", () => {
  const storageBacking = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    storageBacking.clear();
    tokenListeners.clear();
    sessionCleanupListeners.clear();
    contextCleanupListeners.clear();
    tokenState.hasToken = true;
    mockAppState.isAuthenticated = true;
    mockAppState.user = { username: "user@club.org" };
    mockAppState.requireMfaEnrollment = false;
    mockAppState.mustChangePassword = false;
    mockAppState.tenantCode = null;
    window.history.replaceState({}, "", "/");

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

  it.each([
    ["Keys | SCRIPE", "Keys | Club", "Dashboard | Club"],
    ["Keys | Club", "Keys | Club", "Dashboard | Club"],
    ["Keys | SCRIPE Club", "Keys | SCRIPE Club", "Dashboard | Club"],
    ["Keys | SCRIPE", "Keys | Club", null],
  ] as const)(
    "only restores a title it still owns (%s → %s → %s)",
    async (initial, branded, next) => {
      const previous = document.title;
      try {
        document.title = initial;
        mockApiGet.mockResolvedValueOnce({ tenantId: "t1", name: "Club", displayName: "Club" });
        const view = render(
          <TenantBrandingProvider>
            <BrandingProbe />
          </TenantBrandingProvider>,
        );
        await waitFor(() => expect(screen.getByTestId("app-name").textContent).toBe("Club"));
        expect(document.title).toBe(branded);
        if (next) document.title = next;
        view.unmount();
        expect(document.title).toBe(next ?? initial);
      } finally {
        document.title = previous;
      }
    },
  );

  it.each(["Club", "Club | SCRIPE"])(
    "leaves a replacement title with the same text intact for %s",
    async (name) => {
      const previous = document.title;
      try {
        document.title = "Keys | SCRIPE";
        mockApiGet.mockResolvedValueOnce({ tenantId: "t1", name, displayName: name });
        const view = render(
          <TenantBrandingProvider>
            <BrandingProbe />
          </TenantBrandingProvider>,
        );
        await waitFor(() => expect(document.title).toBe(`Keys | ${name}`));
        const replacement = document.createElement("title");
        replacement.textContent = document.title;
        document.head.querySelector("title")!.replaceWith(replacement);
        view.unmount();
        expect(document.title).toBe(`Keys | ${name}`);
      } finally {
        document.title = previous;
      }
    },
  );

  it("does not append an already applied tenant name ending in the platform name", async () => {
    const previous = document.title;
    try {
      const name = "Club | SCRIPE";
      document.title = `Keys | ${name}`;
      mockApiGet.mockResolvedValueOnce({ tenantId: "t1", name, displayName: name });
      render(
        <TenantBrandingProvider>
          <BrandingProbe />
        </TenantBrandingProvider>,
      );
      await waitFor(() => expect(screen.getByTestId("app-name").textContent).toBe(name));
      expect(document.title).toBe(`Keys | ${name}`);
    } finally {
      document.title = previous;
    }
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
        dashboardThemeJson: sharedThemeJson,
        termsOfServiceUrl: null,
        privacyPolicyUrl: null,
        isSafeMode: false,
        allowUserThemeOverride: true,
        allowedUserSettingsJson: null,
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
        dashboardThemeJson: sharedThemeJson,
        termsOfServiceUrl: null,
        privacyPolicyUrl: null,
        isSafeMode: false,
        allowUserThemeOverride: false,
        allowedUserSettingsJson: JSON.stringify(["colorTheme"]),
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
        dashboardThemeJson: null,
        termsOfServiceUrl: null,
        privacyPolicyUrl: null,
        isSafeMode: false,
        allowUserThemeOverride: true,
        allowedUserSettingsJson: null,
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
      expect(updated._allowUserOverride).toBe(false);
      expect(updated._allowedUserPaths).toEqual(["colorTheme"]);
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
      expect(cleared._allowUserOverride).toBe(true);
    });
  });

  it("suppresses authenticated CURRENT_BRANDING fetch during MFA enrollment and renders strictly allowlisted public projection from /customization/resolve", async () => {
    mockAppState.requireMfaEnrollment = true;
    mockAppState.tenantCode = "ahly";
    mockApiGetPublic.mockResolvedValueOnce({
      tenantId: "enc-ahly",
      name: "Al-Ahly SC",
      companyName: "Al-Ahly Sports Club",
      displayName: "Al-Ahly SC",
      logoUrl: "https://cdn.scripe.org/ahly/logo.png",
      darkLogoUrl: "https://cdn.scripe.org/ahly/logo-dark.png",
      faviconUrl: "https://cdn.scripe.org/ahly/favicon.ico",
      verifiedDomain: "ahly.scripe.org",
      primaryColor: "#C8102E",
      secondaryColor: "#111111",
      governedThemeMode: "dark",
      termsOfServiceUrl: "https://ahly.scripe.org/terms",
      privacyPolicyUrl: "https://ahly.scripe.org/privacy",
      // Non-public / policy / draft / dashboard-theme fields MUST be stripped pre-MFA:
      draftBrandingJson: '{"secret":"unpublished-draft"}',
      dashboardThemeJson: '{"theme":"dark","layoutTemplate":"sidebar"}',
      allowUserThemeOverride: false,
      allowedUserSettingsJson: '["colorTheme"]',
      passwordPolicy: { minLength: 16 },
      authenticationMode: "SsoOnly",
      status: "suspended",
      statusReason: "internal-billing-note",
      isSafeMode: false,
    });

    const loadedSpy = vi.fn();
    window.addEventListener("tenant-branding-loaded", loadedSpy);

    render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("is-loading").textContent).toBe("false");
    });

    // Protected authenticated branding endpoint MUST NOT be called under MFA wall (zero 403s)
    expect(mockApiGet).not.toHaveBeenCalled();
    expect(mockApiGetPublic).toHaveBeenCalledTimes(1);
    expect(mockApiGetPublic).toHaveBeenCalledWith(`${TENANTS_ENDPOINTS.TENANTS.RESOLVE}?code=AHLY`);

    expect(screen.getByTestId("app-name").textContent).toBe("Al-Ahly SC");
    expect(screen.getByTestId("logo-url").textContent).toBe("https://cdn.scripe.org/ahly/logo.png");
    expect(screen.getByTestId("primary-color").textContent).toBe("#C8102E");
    expect(screen.getByTestId("theme-mode").textContent).toBe("dark");
    expect(screen.getByTestId("is-tenant").textContent).toBe("true");
    // Typed defaults and override policy fields MUST remain stripped pre-MFA
    expect(screen.getByTestId("default-theme").textContent).toBe("none");
    expect(screen.getByTestId("default-lang").textContent).toBe("none");
    expect(screen.getByTestId("default-sidebar").textContent).toBe("none");
    expect(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS)).toBeUndefined();
    expect(loadedSpy).toHaveBeenCalled();

    window.removeEventListener("tenant-branding-loaded", loadedSpy);
  });

  it("falls back safely to platform BRAND defaults without network errors when MFA enrollment is pending on a platform host with no tenant code", async () => {
    mockAppState.requireMfaEnrollment = true;
    mockAppState.tenantCode = null;

    render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("is-loading").textContent).toBe("false");
    });

    expect(mockApiGet).not.toHaveBeenCalled();
    expect(mockApiGetPublic).not.toHaveBeenCalled();
    expect(screen.getByTestId("app-name").textContent).toBe(BRAND.name);
    expect(screen.getByTestId("is-tenant").textContent).toBe("false");
  });

  it("fails closed to platform BRAND defaults when /customization/resolve rejects an unverified/unknown domain during MFA enrollment and upgrades cleanly after MFA completes", async () => {
    mockAppState.requireMfaEnrollment = true;
    mockAppState.tenantCode = "UNKNOWN";
    mockApiGetPublic.mockRejectedValueOnce({ status: 404 });

    const { rerender } = render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("is-loading").textContent).toBe("false");
    });

    expect(mockApiGet).not.toHaveBeenCalled();
    expect(mockApiGetPublic).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("app-name").textContent).toBe(BRAND.name);
    expect(screen.getByTestId("is-tenant").textContent).toBe("false");

    // Once MFA enrollment completes, provider MUST fetch authenticated CURRENT_BRANDING
    mockAppState.requireMfaEnrollment = false;
    mockApiGet.mockResolvedValueOnce({
      tenantId: "enc-ahly",
      name: "Al-Ahly SC",
      companyName: "Al-Ahly Sports Club",
      displayName: "Al-Ahly SC",
      logoUrl: "https://cdn.scripe.org/ahly/logo.png",
      faviconUrl: null,
      primaryColor: "#C8102E",
      secondaryColor: null,
      loginBrandingJson: null,
      loginTextOverridesJson: null,
      dashboardThemeJson: JSON.stringify({ colorTheme: "lime" }),
      termsOfServiceUrl: null,
      privacyPolicyUrl: null,
      isSafeMode: false,
      allowUserThemeOverride: true,
      allowedUserSettingsJson: null,
      settingsVersion: 4,
    });

    rerender(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(TENANTS_ENDPOINTS.TENANTS.CURRENT_BRANDING);
      expect(screen.getByTestId("app-name").textContent).toBe("Al-Ahly SC");
    });
    const synced = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
    expect(synced._settingsVersion).toBe(4);
    expect(synced.colorTheme).toBe("lime");
  });

  it("suppresses protected branding fetch while mustChangePassword wall is active too", async () => {
    mockAppState.mustChangePassword = true;
    mockAppState.tenantCode = "CITY";
    mockApiGetPublic.mockResolvedValueOnce({
      tenantId: "enc-city",
      name: "City Club",
      companyName: "City Club",
      logoUrl: null,
      faviconUrl: null,
      primaryColor: "#0055AA",
      isSafeMode: false,
    });

    render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("app-name").textContent).toBe("City Club");
    });
    expect(mockApiGet).not.toHaveBeenCalled();
    expect(mockApiGetPublic).toHaveBeenCalledWith(`${TENANTS_ENDPOINTS.TENANTS.RESOLVE}?code=CITY`);
  });

  it("clears pre-MFA branding cache and resets to platform defaults on logout, token expiry, and tenant context transition", async () => {
    mockAppState.requireMfaEnrollment = true;
    mockAppState.tenantCode = "AHLY";
    mockApiGetPublic
      .mockResolvedValueOnce({
        tenantId: "enc-ahly",
        name: "Al-Ahly SC",
        companyName: "Al-Ahly SC",
        primaryColor: "#C8102E",
        isSafeMode: false,
      })
      .mockResolvedValueOnce({
        tenantId: "enc-city",
        name: "City Club",
        companyName: "City Club",
        primaryColor: "#0055AA",
        isSafeMode: false,
      });

    const { rerender } = render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("app-name").textContent).toBe("Al-Ahly SC");
    });

    // Session expiry (token cleared) MUST immediately wipe branding & cache
    await act(async () => {
      tokenState.hasToken = false;
      for (const listener of tokenListeners) listener();
    });
    await waitFor(() => {
      expect(screen.getByTestId("app-name").textContent).toBe(BRAND.name);
      expect(screen.getByTestId("is-tenant").textContent).toBe("false");
    });

    // Switch tenant/user realm and re-authenticate under MFA wall -> must NOT leak AHLY branding
    tokenState.hasToken = true;
    mockAppState.user = { username: "user@city.org" };
    mockAppState.tenantCode = "CITY";
    await act(async () => {
      for (const cb of contextCleanupListeners) cb();
      for (const listener of tokenListeners) listener();
    });
    rerender(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("app-name").textContent).toBe("City Club");
    });

    // Full logout cleanup callback MUST clear branding immediately
    await act(async () => {
      mockAppState.isAuthenticated = false;
      mockAppState.user = null;
      for (const cb of sessionCleanupListeners) cb();
    });
    rerender(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("app-name").textContent).toBe(BRAND.name);
      expect(screen.getByTestId("primary-color").textContent).toBe("none");
    });
  });

  it("enforces strict domain/code sanitization, strips unsafe URLs/colors, and rejects safe-mode/draft payloads in projectSafePublicBranding", () => {
    expect(normalizeSafeTenantCode("ahly_01")).toBe("AHLY_01");
    expect(normalizeSafeTenantCode("../evil")).toBeNull();
    expect(normalizeSafeTenantCode("ahly\r\nX-Injected: 1")).toBeNull();

    expect(normalizeSafeTenantDomain("ahly.scripe.org")).toBe("ahly.scripe.org");
    expect(normalizeSafeTenantDomain("localhost")).toBeNull();
    expect(normalizeSafeTenantDomain("admin.scripe.org")).toBeNull();
    expect(normalizeSafeTenantDomain("evil.com/path")).toBeNull();
    expect(normalizeSafeTenantDomain("ahly.scripe.org\n")).toBeNull();

    expect(
      resolvePreMfaBrandingLookup({
        tenantCode: null,
        hostname: "localhost",
        search: "?_tenant=city",
      }),
    ).toEqual({ code: "CITY", scopeKey: "code:CITY" });
    expect(
      resolvePreMfaBrandingLookup({
        tenantCode: null,
        hostname: "ahly.scripe.org",
        search: "",
      }),
    ).toEqual({ domain: "ahly.scripe.org", scopeKey: "domain:ahly.scripe.org" });
    expect(
      resolvePreMfaBrandingLookup({
        tenantCode: null,
        hostname: "localhost",
        search: "?_tenant=../bad",
      }),
    ).toBeNull();

    // Safe mode fails closed to platform defaults
    expect(
      projectSafePublicBranding({
        name: "Al-Ahly",
        isSafeMode: true,
      }),
    ).toBeNull();

    // Unsafe script-scheme URLs, CSS injection colors, and draft/policy fields are stripped
    const unsafeScriptLogo = ["java", "script:alert(1)"].join("");
    const unsafeScriptTerms = ["java", "script:void(0)"].join("");
    const projected = projectSafePublicBranding({
      tenantId: "enc-1",
      name: "Acme Club",
      logoUrl: unsafeScriptLogo,
      darkLogoUrl: "//evil.example/logo.png",
      faviconUrl: "/api/v1/downloads/session-123",
      primaryColor: "red; background:url(https://evil.example)",
      secondaryColor: "#22C55E",
      termsOfServiceUrl: unsafeScriptTerms,
      privacyPolicyUrl: "https://acme.example/privacy",
      defaultThemeMode: "dark",
      defaultLanguage: "ar",
      defaultSidebarCollapsed: true,
      allowUserPreferenceOverride: false,
      allowedUserPreferencePathsJson: '["themeMode"]',
      dashboardThemeJson: '{"theme":"dark"}',
      draftBrandingJson: '{"unpublished":true}',
      allowUserThemeOverride: false,
      allowedUserSettingsJson: '["theme"]',
      governedThemeMode: "invalid-mode",
      isSafeMode: false,
    });

    expect(projected).not.toBeNull();
    expect(projected?.logoUrl).toBeNull();
    expect(projected?.darkLogoUrl).toBeNull();
    expect(projected?.faviconUrl).toBe("/api/v1/downloads/session-123");
    expect(projected?.primaryColor).toBeNull();
    expect(projected?.secondaryColor).toBe("#22C55E");
    expect(projected?.termsOfServiceUrl).toBeNull();
    expect(projected?.privacyPolicyUrl).toBe("https://acme.example/privacy");
    expect(projected?.defaultThemeMode).toBeNull();
    expect(projected?.defaultLanguage).toBeNull();
    expect(projected?.defaultSidebarCollapsed).toBeNull();
    expect(projected?.allowUserPreferenceOverride).toBe(true);
    expect(projected?.allowedUserPreferencePathsJson).toBeNull();
    expect(projected?.dashboardThemeJson).toBeNull();
    expect(projected?.allowedUserSettingsJson).toBeNull();
    expect(projected?.allowUserThemeOverride).toBe(true);
    expect(projected?.governedThemeMode).toBe("system");
    expect(projected?.settingsVersion).toBe(0);
  });

  it("prefers typed tenant defaults and override policies over legacy fallbacks and fails closed on malformed allowedUserPreferencePathsJson", async () => {
    mockApiGet.mockResolvedValueOnce({
      tenantId: "t-typed",
      name: "Typed Club",
      companyName: "Typed Club",
      logoUrl: null,
      faviconUrl: null,
      primaryColor: null,
      secondaryColor: null,
      loginBrandingJson: null,
      loginTextOverridesJson: null,
      defaultThemeMode: "dark",
      defaultLanguage: "ar",
      defaultSidebarCollapsed: true,
      allowUserPreferenceOverride: false,
      allowedUserPreferencePathsJson: "{not-valid-json",
      dashboardThemeJson: JSON.stringify({
        theme: "light",
        language: "en",
        sidebarCollapsed: false,
      }),
      allowUserThemeOverride: true,
      allowedUserSettingsJson: JSON.stringify(["theme"]),
      termsOfServiceUrl: null,
      privacyPolicyUrl: null,
      isSafeMode: false,
      settingsVersion: 5,
    });

    render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("default-theme").textContent).toBe("dark");
      expect(screen.getByTestId("default-lang").textContent).toBe("ar");
      expect(screen.getByTestId("default-sidebar").textContent).toBe("true");
    });

    const mirrored = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
    expect(mirrored.theme).toBe("dark");
    expect(mirrored.language).toBe("ar");
    expect(mirrored.sidebarCollapsed).toBe(true);
    expect(mirrored._allowUserOverride).toBe(false);
    expect(mirrored._allowedUserPaths).toBeNull();
    expect(mirrored._settingsVersion).toBe(5);
  });

  it("fails closed when allowUserPreferenceOverride is true but allowedUserPreferencePathsJson is malformed, while preserving absent allowlists", async () => {
    mockApiGet
      .mockResolvedValueOnce({
        tenantId: "t-malformed",
        name: "Malformed Policy Club",
        companyName: "Malformed Policy Club",
        allowUserPreferenceOverride: true,
        allowedUserPreferencePathsJson: "{broken-json",
        isSafeMode: false,
        settingsVersion: 2,
      })
      .mockResolvedValueOnce({
        tenantId: "t-malformed",
        name: "Malformed Policy Club",
        companyName: "Malformed Policy Club",
        allowUserPreferenceOverride: true,
        allowedUserPreferencePathsJson: null,
        allowedUserSettingsJson: null,
        isSafeMode: false,
        settingsVersion: 3,
      });

    render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      const mirrored = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
      expect(mirrored._settingsVersion).toBe(2);
      expect(mirrored._allowUserOverride).toBe(false);
      expect(mirrored._allowedUserPaths).toBeNull();
    });

    await act(async () => {
      window.dispatchEvent(new Event("tenant-branding-refresh"));
    });

    await waitFor(() => {
      const mirrored = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
      expect(mirrored._settingsVersion).toBe(3);
      expect(mirrored._allowUserOverride).toBe(true);
      expect(mirrored._allowedUserPaths).toBeNull();
    });
  });

  it("clears each missing scr_pref_* tenant default independently while preserving valid sibling values including false", async () => {
    storageBacking.set(STORAGE_KEYS.PREF_THEME, "light");
    storageBacking.set(STORAGE_KEYS.PREF_LANG, "ar");
    storageBacking.set(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED, "true");

    mockApiGet.mockResolvedValueOnce({
      tenantId: "t-partial-defaults",
      name: "Partial Defaults Club",
      companyName: "Partial Defaults Club",
      defaultThemeMode: "dark",
      defaultLanguage: null,
      defaultSidebarCollapsed: false,
      dashboardThemeJson: null,
      allowUserPreferenceOverride: true,
      isSafeMode: false,
      settingsVersion: 4,
    });

    render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("default-theme").textContent).toBe("dark");
      expect(screen.getByTestId("default-lang").textContent).toBe("none");
      expect(screen.getByTestId("default-sidebar").textContent).toBe("false");
    });

    expect(storageBacking.get(STORAGE_KEYS.PREF_THEME)).toBe("dark");
    expect(storageBacking.get(STORAGE_KEYS.PREF_LANG)).toBeUndefined();
    expect(storageBacking.get(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED)).toBe("false");
  });

  it("discards stale in-flight branding responses on context transition and refetches in place while keeping logout fetch-free", async () => {
    let resolveStale!: (value: Record<string, unknown>) => void;
    const stalePromise = new Promise<Record<string, unknown>>((resolve) => {
      resolveStale = resolve;
    });

    mockApiGet.mockReturnValueOnce(stalePromise).mockResolvedValueOnce({
      tenantId: "enc-fresh",
      name: "Fresh Club",
      companyName: "Fresh Club",
      displayName: "Fresh Club",
      primaryColor: "#0EA5E9",
      isSafeMode: false,
      allowUserThemeOverride: true,
      settingsVersion: 2,
    });

    render(
      <TenantBrandingProvider>
        <BrandingProbe />
      </TenantBrandingProvider>,
    );

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledTimes(1);
    });

    // Fire an in-place context transition while username/tenantCode/hasToken stay identical
    await act(async () => {
      for (const cb of contextCleanupListeners) cb();
    });

    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId("app-name").textContent).toBe("Fresh Club");
    });

    // Late resolution of pre-transition request MUST NOT overwrite Fresh Club
    await act(async () => {
      resolveStale({
        tenantId: "enc-stale",
        name: "Stale Club",
        companyName: "Stale Club",
        displayName: "Stale Club",
        primaryColor: "#EF4444",
        isSafeMode: false,
      });
      await Promise.resolve();
    });

    expect(screen.getByTestId("app-name").textContent).toBe("Fresh Club");

    // Session logout cleanup clears branding WITHOUT triggering any refetch
    const callsBeforeLogout = mockApiGet.mock.calls.length;
    await act(async () => {
      for (const cb of sessionCleanupListeners) cb();
    });
    expect(screen.getByTestId("app-name").textContent).toBe(BRAND.name);
    expect(mockApiGet).toHaveBeenCalledTimes(callsBeforeLogout);
  });
});
