import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, renderHook, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { TENANT_SECURITY_POLICY_KEYS } from "@core/common/types/tenant-settings.types";
import { DEFAULT_TENANT_SETTINGS } from "../../domain/entities/TenantSettings";

const {
  mockCustomizationService,
  mockTenantSettingsRepo,
  mockHasSecurityPerm,
  mockPermissionOverrides,
  mockAdminContext,
} = vi.hoisted(() => ({
  mockCustomizationService: {
    getAuditLog: vi.fn().mockResolvedValue({ items: [], totalCount: 0 }),
    publishBranding: vi.fn().mockResolvedValue(undefined),
    discardDraft: vi.fn().mockResolvedValue(undefined),
    rollback: vi.fn().mockResolvedValue(undefined),
    saveTenantDisplayPrefs: vi.fn().mockResolvedValue(undefined),
  },
  mockTenantSettingsRepo: {
    getMySettings: vi.fn(),
    updateMySettings: vi.fn(),
    updateSecurityPolicy: vi.fn(),
  },
  mockHasSecurityPerm: { value: true },
  mockPermissionOverrides: { map: new Map<string, boolean>() },
  mockAdminContext: { isImpersonating: false },
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, setLanguage: vi.fn(), language: "en" }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn(), toast: vi.fn() }),
}));

vi.mock("@core/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => undefined,
}));

vi.mock("@core/ui/image-upload-field", () => ({
  ImageUploadField: () => null,
}));

vi.mock("@core/routing/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@core/hooks/use-permission", () => {
  const has = (perm?: string) =>
    perm && mockPermissionOverrides.map.has(perm)
      ? mockPermissionOverrides.map.get(perm)!
      : mockHasSecurityPerm.value;
  return { usePermission: has, usePermissions: () => ({ has }) };
});

vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: () => ({
    activeTenantId: "tenant-1",
    activeTenantName: "Test Tenant",
    isImpersonating: mockAdminContext.isImpersonating,
  }),
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({ setTheme: vi.fn(), theme: "light" }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: { setSidebarOpen: ReturnType<typeof vi.fn> }) => unknown) =>
    selector({ setSidebarOpen: vi.fn() }),
}));

vi.mock("@core/services/module-bridges", () => ({
  getMyTenantSettingsSnapshot: async () => {
    const result = await mockTenantSettingsRepo.getMySettings();
    if (!result || result.kind === "err") {
      throw result?.error ?? new Error("Failed to fetch settings");
    }
    return {
      defaultThemeMode: result.value.defaultThemeMode ?? null,
      defaultLanguage: result.value.defaultLanguage ?? null,
      defaultSidebarCollapsed: result.value.defaultSidebarCollapsed ?? null,
      rowVersion: result.value.rowVersion ?? null,
    };
  },
}));

vi.mock("@modules/customization/di", () => ({
  customizationContainer: {
    customizationService: mockCustomizationService,
    tenantSettingsRepository: mockTenantSettingsRepo,
  },
}));

import { useCustomizationViewModel } from "../viewmodels/useCustomizationViewModel";
import {
  tenantSettingsKeys,
  useTenantSettingsViewModel,
} from "../viewmodels/useTenantSettingsViewModel";
import { TenantSettingsMapper } from "../../data/mappers/TenantSettingsMapper";
import { CustomizationSection } from "../components/CustomizationSection";
import { SecuritySection } from "../components/SecuritySection";
import { SecurityPolicyConflictAlert, TenantSettingsView } from "../views/TenantSettingsView";
import { TenantService } from "@modules/identity/tenants/src/data/services/TenantService";

function createQueryWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("Branding partial-update preservation and security-policy endpoint isolation", () => {
  const storageBacking = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    mockTenantSettingsRepo.getMySettings.mockReset();
    mockTenantSettingsRepo.updateMySettings.mockReset();
    mockTenantSettingsRepo.updateSecurityPolicy.mockReset();
    storageBacking.clear();
    mockHasSecurityPerm.value = true;

    vi.spyOn(window.localStorage, "getItem").mockImplementation(
      (key: string) => storageBacking.get(key) ?? null,
    );
    vi.spyOn(window.localStorage, "setItem").mockImplementation((key: string, val: string) => {
      storageBacking.set(key, val);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("saves ONLY typed tenant display default fields in saveAdminPrefs without writing legacy DashboardThemeJson", async () => {
    mockTenantSettingsRepo.getMySettings.mockResolvedValue({
      kind: "ok",
      value: {
        ...DEFAULT_TENANT_SETTINGS,
        defaultThemeMode: "light",
        defaultLanguage: "en",
        defaultSidebarCollapsed: false,
        rowVersion: "rv-1",
      },
    });
    storageBacking.set(STORAGE_KEYS.PREF_THEME, "light");
    storageBacking.set(STORAGE_KEYS.PREF_LANG, "en");

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useCustomizationViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    act(() => {
      result.current.updatePrefsField("theme", "dark");
    });

    await act(async () => {
      result.current.saveAdminPrefs();
    });

    await waitFor(() => {
      expect(mockCustomizationService.saveTenantDisplayPrefs).toHaveBeenCalledTimes(1);
    });

    expect(mockCustomizationService.saveTenantDisplayPrefs).toHaveBeenCalledWith(
      {
        defaultThemeMode: "dark",
        defaultLanguage: "en",
        defaultSidebarCollapsed: false,
      },
      "rv-1",
    );

    const persisted = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
    expect(persisted.theme).toBe("dark");
    expect(persisted.language).toBe("en");
    expect(persisted.sidebarCollapsed).toBe(false);
  });

  it("omits all security-policy fields from branding saves and routes security changes to security-policy endpoint with RowVersion refresh", async () => {
    const serverSettings = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      primaryColor: "#000000",
      require2FA: false,
      passwordMinLength: 8,
      rowVersion: "AQIDBA==",
    };
    mockTenantSettingsRepo.getMySettings
      .mockResolvedValueOnce({ kind: "ok", value: serverSettings })
      .mockResolvedValueOnce({
        kind: "ok",
        value: { ...serverSettings, companyName: "Updated Co", rowVersion: "BQYHCA==" },
      });
    mockTenantSettingsRepo.updateMySettings.mockResolvedValue({ kind: "ok", value: undefined });
    mockTenantSettingsRepo.updateSecurityPolicy.mockResolvedValue({ kind: "ok", value: undefined });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    // Case 1: Branding-only edit -> MUST NEVER call updateSecurityPolicy or leak security fields
    act(() => {
      result.current.updateField("companyName", "Updated Co");
      result.current.updateField("primaryColor", "#C6FF00");
    });

    await act(async () => {
      result.current.saveSettings();
    });

    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
    });
    expect(mockTenantSettingsRepo.updateSecurityPolicy).not.toHaveBeenCalled();

    const generalPayload = mockTenantSettingsRepo.updateMySettings.mock.calls[0]?.[0] as Record<
      string,
      unknown
    >;
    expect(generalPayload.companyName).toBe("Updated Co");
    expect(generalPayload.primaryColor).toBe("#C6FF00");
    expect(generalPayload.rowVersion).toBe("AQIDBA==");
    for (const secKey of TENANT_SECURITY_POLICY_KEYS) {
      expect(generalPayload[secKey]).toBeUndefined();
    }

    // Mapper also guarantees zero security fields AND zero legacy customization keys in outbound DTOs
    const mappedDto = TenantSettingsMapper.toCustomizationRequest({
      ...serverSettings,
      defaultThemeMode: "dark",
      defaultLanguage: "ar",
      defaultSidebarCollapsed: true,
      allowUserPreferenceOverride: false,
      allowedUserPreferencePathsJson: '["themeMode"]',
      dashboardThemeJson: '{"theme":"light"}',
      allowAdminThemeOverride: true,
      allowedAdminSettingsJson: '["colorTheme"]',
    }) as Record<string, unknown>;
    for (const secKey of TENANT_SECURITY_POLICY_KEYS) {
      expect(mappedDto[secKey]).toBeUndefined();
    }
    expect("dashboardThemeJson" in mappedDto).toBe(false);
    expect("allowAdminThemeOverride" in mappedDto).toBe(false);
    expect("allowedAdminSettingsJson" in mappedDto).toBe(false);
    expect(mappedDto.defaultThemeMode).toBe("dark");
    expect(mappedDto.defaultLanguage).toBe("ar");
    expect(mappedDto.defaultSidebarCollapsed).toBe(true);
    expect(mappedDto.allowUserPreferenceOverride).toBe(false);
    expect(mappedDto.allowedUserPreferencePathsJson).toBe('["themeMode"]');

    // Case 2: Both branding + security edit -> refreshes RowVersion before calling updateSecurityPolicy
    mockTenantSettingsRepo.getMySettings.mockReset();
    mockTenantSettingsRepo.updateMySettings.mockReset();
    mockTenantSettingsRepo.updateSecurityPolicy.mockReset();
    mockTenantSettingsRepo.getMySettings.mockResolvedValue({
      kind: "ok",
      value: { ...serverSettings, companyName: "Next Co", rowVersion: "CQkJCQ==" },
    });
    mockTenantSettingsRepo.updateMySettings.mockResolvedValue({ kind: "ok", value: undefined });
    mockTenantSettingsRepo.updateSecurityPolicy.mockResolvedValue({ kind: "ok", value: undefined });

    act(() => {
      result.current.updateField("companyName", "Brand Two");
      result.current.updateField("require2FA", true);
      result.current.updateField("passwordExpiryDays", 90);
    });

    await act(async () => {
      result.current.saveSettings();
    });

    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(1);
    });
    expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
    const secPayload = mockTenantSettingsRepo.updateSecurityPolicy.mock.calls[0]?.[0] as Record<
      string,
      unknown
    >;
    expect(secPayload.require2FA).toBe(true);
    expect(secPayload.passwordExpiryDays).toBe(90);
    expect(secPayload.companyName).toBeUndefined();
    expect(secPayload.rowVersion).toBe("CQkJCQ==");
    expect(TENANT_SECURITY_POLICY_KEYS.has("passwordExpiryDays")).toBe(true);
  });

  it("splits security vs branding requests cleanly in identity TenantService.updateSettings", async () => {
    const put = vi.fn().mockResolvedValue(undefined);
    const get = vi.fn().mockResolvedValue({ rowVersion: "NEW_VER" });
    const service = new TenantService({ put, get } as never);

    await service.updateSettings("enc-tenant-1", {
      require2FA: true,
      passwordMinLength: 12,
      passwordExpiryDays: 90,
      rowVersion: "OLD_VER",
    });

    expect(put).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0]?.[0]).toContain("/tenants/enc-tenant-1/security-policy");
    expect(put.mock.calls[0]?.[1]).toEqual({
      require2FA: true,
      passwordMinLength: 12,
      passwordExpiryDays: 90,
      rowVersion: "OLD_VER",
    });
  });

  it("disables security policy fields when admin lacks tenant_security_policy.update permission", () => {
    const { container } = render(
      <SecuritySection
        settings={DEFAULT_TENANT_SETTINGS}
        updateField={vi.fn()}
        canUpdate={false}
      />,
    );
    const fieldset = container.querySelector("fieldset");
    expect(fieldset).toHaveAttribute("disabled");
  });

  it("saves typed defaults cleanly when localStorage is empty on fresh session", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mockTenantSettingsRepo.getMySettings.mockResolvedValue({
      kind: "ok",
      value: {
        ...DEFAULT_TENANT_SETTINGS,
        defaultThemeMode: "light",
        defaultLanguage: "en",
        defaultSidebarCollapsed: false,
        rowVersion: "rv-fresh",
      },
    });

    const { result } = renderHook(() => useCustomizationViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    act(() => {
      result.current.updatePrefsField("theme", "dark");
    });

    await act(async () => {
      result.current.saveAdminPrefs();
    });

    await waitFor(() => {
      expect(mockCustomizationService.saveTenantDisplayPrefs).toHaveBeenCalledTimes(1);
    });

    expect(mockCustomizationService.saveTenantDisplayPrefs).toHaveBeenCalledWith(
      {
        defaultThemeMode: "dark",
        defaultLanguage: "en",
        defaultSidebarCollapsed: false,
      },
      "rv-fresh",
    );
    expect(
      JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}"),
    ).toMatchObject({
      theme: "dark",
      language: "en",
      sidebarCollapsed: false,
    });
  });

  it("ignores programmatic security field mutations when tenant_security_policy.update permission is absent", async () => {
    mockHasSecurityPerm.value = false;
    const serverSettings = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      require2FA: false,
      rowVersion: "AQIDBA==",
    };
    mockTenantSettingsRepo.getMySettings.mockResolvedValue({
      kind: "ok",
      value: serverSettings,
    });
    mockTenantSettingsRepo.updateMySettings.mockResolvedValue({ kind: "ok", value: undefined });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    act(() => {
      result.current.updateField("require2FA", true);
      result.current.updateField("companyName", "Brand Only Co");
    });

    await act(async () => {
      result.current.saveSettings();
    });

    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
    });
    expect(mockTenantSettingsRepo.updateSecurityPolicy).not.toHaveBeenCalled();
  });

  it("never leaks client enforcement metadata into outbound typed saveTenantDisplayPrefs while keeping local mirror lock flags intact", async () => {
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({
        layoutTemplate: "split",
        staleRemovedKey: "should-not-resurface",
        _allowAdminOverride: false,
        _allowedAdminPaths: ["colorTheme"],
        _settingsVersion: 9,
        theme: "light",
        language: "en",
        sidebarCollapsed: false,
      }),
    );

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mockTenantSettingsRepo.getMySettings.mockResolvedValue({
      kind: "ok",
      value: {
        ...DEFAULT_TENANT_SETTINGS,
        defaultThemeMode: "light",
        defaultLanguage: "en",
        defaultSidebarCollapsed: false,
        rowVersion: "rv-live-2",
      },
    });

    const { result: custResult } = renderHook(() => useCustomizationViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    act(() => {
      custResult.current.updatePrefsField("theme", "dark");
    });
    await act(async () => {
      custResult.current.saveAdminPrefs();
    });
    await waitFor(() => {
      expect(mockCustomizationService.saveTenantDisplayPrefs).toHaveBeenCalledTimes(1);
    });

    const custSent = mockCustomizationService.saveTenantDisplayPrefs.mock.calls[0]?.[0] as Record<
      string,
      unknown
    >;
    expect(custSent).toEqual({
      defaultThemeMode: "dark",
      defaultLanguage: "en",
      defaultSidebarCollapsed: false,
    });
    expect(custSent.staleRemovedKey).toBeUndefined();
    expect(custSent._allowAdminOverride).toBeUndefined();
    expect(custSent._allowedAdminPaths).toBeUndefined();
    expect(custSent._settingsVersion).toBeUndefined();

    // Local browser mirror keeps client enforcement flags intact for SettingsProvider
    const localMirror = JSON.parse(
      storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}",
    );
    expect(localMirror._allowAdminOverride).toBe(false);
    expect(localMirror._allowedAdminPaths).toEqual(["colorTheme"]);
  });

  it("reconciles committed general updates when security save fails, prevents duplicate general writes on retry, and blocks stale RowVersion rebasing", async () => {
    const initialServer = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      require2FA: false,
      passwordMinLength: 8,
      rowVersion: "v1",
    };
    const committedGeneralServer = {
      ...initialServer,
      companyName: "Committed Brand",
      rowVersion: "v2",
    };

    mockTenantSettingsRepo.getMySettings
      .mockResolvedValueOnce({ kind: "ok", value: initialServer })
      .mockResolvedValue({ kind: "ok", value: committedGeneralServer });
    mockTenantSettingsRepo.updateMySettings.mockResolvedValue({ kind: "ok", value: undefined });
    mockTenantSettingsRepo.updateSecurityPolicy
      .mockResolvedValueOnce({ kind: "err", error: new Error("Sudo elevation cancelled") })
      .mockResolvedValueOnce({ kind: "ok", value: undefined });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    act(() => {
      result.current.updateField("companyName", "Committed Brand");
      result.current.updateField("require2FA", true);
    });

    await act(async () => {
      result.current.saveSettings();
    });

    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(1);
    });

    // Committed branding must now stay visible and unsaved security edit must survive
    expect(result.current.settings.companyName).toBe("Committed Brand");
    expect(result.current.settings.require2FA).toBe(true);
    expect(result.current.settings.rowVersion).toBe("v2");

    // Retry must ONLY submit securityPolicy (general write is no longer dirty)
    await act(async () => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(2);
    });
    expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);

    // Intervening second-editor security change must abort blind RowVersion rebasing
    mockTenantSettingsRepo.updateMySettings.mockClear();
    mockTenantSettingsRepo.updateSecurityPolicy.mockClear();
    mockTenantSettingsRepo.getMySettings.mockResolvedValue({
      kind: "ok",
      value: {
        ...committedGeneralServer,
        companyName: "Second Brand",
        passwordMinLength: 16,
        rowVersion: "v3",
      },
    });
    await act(async () => {
      result.current.resetForm();
    });
    act(() => {
      result.current.updateField("companyName", "Second Brand");
      result.current.updateField("require2FA", true);
    });
    await act(async () => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
    });
    expect(mockTenantSettingsRepo.updateSecurityPolicy).not.toHaveBeenCalled();
    expect(result.current.settings.companyName).toBe("Second Brand");
    expect(result.current.settings.passwordMinLength).toBe(16);
    expect(result.current.settings.require2FA).toBe(true);
    expect(result.current.securityConflict?.divergedKeys).toContain("passwordMinLength");

    // Immediate blind retry MUST still be blocked until the administrator explicitly reconciles
    await act(async () => {
      result.current.saveSettings();
    });
    expect(mockTenantSettingsRepo.updateSecurityPolicy).not.toHaveBeenCalled();

    // After explicit reconciliation, retry proceeds against the reviewed v3 baseline
    act(() => {
      result.current.acknowledgeSecurityConflict();
    });
    expect(result.current.securityConflict).toBeNull();
    await act(async () => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(1);
    });
  });

  it("preserves general and security edits typed while mixed save is pending when security PUT fails", async () => {
    const initialServer = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      passwordMinLength: 8,
      require2FA: false,
      rowVersion: "v1",
    };
    const committedGeneral = {
      ...initialServer,
      companyName: "Submitted Co",
      rowVersion: "v2",
    };

    let resolveGeneralPut: (val: { kind: "ok"; value: undefined }) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockResolvedValueOnce({ kind: "ok", value: initialServer })
      .mockResolvedValue({ kind: "ok", value: committedGeneral });
    mockTenantSettingsRepo.updateMySettings.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveGeneralPut = resolve;
        }),
    );
    mockTenantSettingsRepo.updateSecurityPolicy.mockResolvedValue({
      kind: "err",
      error: new Error("Security validation failed"),
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    act(() => {
      result.current.updateField("companyName", "Submitted Co");
      result.current.updateField("passwordMinLength", 10);
    });

    act(() => {
      result.current.saveSettings();
    });

    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
    });

    // While updateMySettings is still awaiting, user edits both security and general fields again
    act(() => {
      result.current.updateField("passwordMinLength", 12);
      result.current.updateField("companyName", "InFlight Co");
    });

    await act(async () => {
      resolveGeneralPut({ kind: "ok", value: undefined });
    });

    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(1);
    });

    // Newer in-flight edits must survive recovery instead of reverting to submitted snapshot
    expect(result.current.settings.passwordMinLength).toBe(12);
    expect(result.current.settings.companyName).toBe("InFlight Co");
  });

  it("reconciles server-committed general changes when updateMySettings HTTP response is lost", async () => {
    const initialServer = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      require2FA: false,
      rowVersion: "v1",
    };
    const committedOnServerAfterDroppedResponse = {
      ...initialServer,
      companyName: "Committed Despite Timeout",
      rowVersion: "v2",
    };

    mockTenantSettingsRepo.getMySettings
      .mockResolvedValueOnce({ kind: "ok", value: initialServer })
      .mockResolvedValue({ kind: "ok", value: committedOnServerAfterDroppedResponse });
    mockTenantSettingsRepo.updateMySettings.mockRejectedValueOnce(new Error("Network timeout"));
    mockTenantSettingsRepo.updateSecurityPolicy.mockResolvedValue({ kind: "ok", value: undefined });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    act(() => {
      result.current.updateField("companyName", "Committed Despite Timeout");
      result.current.updateField("require2FA", true);
    });

    await act(async () => {
      result.current.saveSettings();
    });

    await waitFor(() => {
      expect(result.current.settings.rowVersion).toBe("v2");
    });
    expect(result.current.settings.companyName).toBe("Committed Despite Timeout");
    expect(result.current.settings.require2FA).toBe(true);
    expect(mockTenantSettingsRepo.updateSecurityPolicy).not.toHaveBeenCalled();

    // Retry now sends ONLY the pending security update with the refreshed v2 rowVersion
    await act(async () => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(1);
    });
    expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
  });

  it("blocks blind RowVersion rebasing in TenantService.updateSettings when another editor changes security policy mid-flight", async () => {
    const put = vi.fn().mockResolvedValue(undefined);
    const get = vi
      .fn()
      .mockResolvedValueOnce({ rowVersion: "v1", passwordMinLength: 8, require2FA: false })
      .mockResolvedValueOnce({ rowVersion: "v3", passwordMinLength: 16, require2FA: false });
    const service = new TenantService({ put, get } as never);

    await expect(
      service.updateSettings("enc-tenant-1", {
        companyName: "Updated Co",
        require2FA: true,
        rowVersion: "v1",
      }),
    ).rejects.toThrow(/changed concurrently/i);

    // Only the general settings PUT occurred; security-policy PUT was blocked before rebasing v3
    expect(put).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0]?.[0]).toMatch(/\/tenants\/enc-tenant-1\/settings/i);
  });

  it("does not restore canceled edits when resetForm runs while a mixed save is pending", async () => {
    const initialServer = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      require2FA: false,
      rowVersion: "v1",
    };
    const committedGeneral = {
      ...initialServer,
      companyName: "Committed While Canceled",
      rowVersion: "v2",
    };

    let resolveGeneralPut: (val: { kind: "ok"; value: undefined }) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockResolvedValueOnce({ kind: "ok", value: initialServer })
      .mockResolvedValue({ kind: "ok", value: committedGeneral });
    mockTenantSettingsRepo.updateMySettings.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveGeneralPut = resolve;
        }),
    );
    mockTenantSettingsRepo.updateSecurityPolicy.mockResolvedValue({
      kind: "err",
      error: new Error("Security failure after cancel"),
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    act(() => {
      result.current.updateField("companyName", "Committed While Canceled");
      result.current.updateField("require2FA", true);
    });
    act(() => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
    });

    // User clicks Cancel before general PUT / security PUT completes
    act(() => {
      result.current.resetForm();
    });
    expect(result.current.hasChanges).toBe(false);

    await act(async () => {
      resolveGeneralPut({ kind: "ok", value: undefined });
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(1);
    });

    // Server cache updates to committed general baseline, but canceled require2FA=true MUST NOT come back
    expect(result.current.settings.companyName).toBe("Committed While Canceled");
    expect(result.current.settings.require2FA).toBe(false);
    expect(result.current.hasChanges).toBe(false);
  });

  it("pins the open form baseline against background query refreshes so untouched policy fields never leak as edits", async () => {
    const serverV1 = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Acme",
      passwordMinLength: 8,
      require2FA: false,
      rowVersion: "v1",
    };
    const serverV2 = {
      ...serverV1,
      require2FA: true,
      rowVersion: "v2",
    };

    mockTenantSettingsRepo.getMySettings
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockResolvedValue({ kind: "ok", value: serverV2 });
    mockTenantSettingsRepo.updateSecurityPolicy.mockResolvedValue({ kind: "ok", value: undefined });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.rowVersion).toBe("v1");
    });

    // At v1, edit ONLY passwordMinLength (require2FA remains untouched)
    act(() => {
      result.current.updateField("passwordMinLength", 12);
    });

    // Background save/refresh writes v2 (with remote require2FA=true) into the shared query cache
    act(() => {
      client.setQueryData(tenantSettingsKeys.my(), serverV2);
    });

    // Save must use pinned v1 baseline: detects require2FA changed on server and refuses silent v2 overwrite
    await act(async () => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(result.current.securityConflict).not.toBeNull();
    });
    expect(mockTenantSettingsRepo.updateSecurityPolicy).not.toHaveBeenCalled();
    expect(result.current.securityConflict?.divergedKeys).toContain("require2FA");

    // Inspect SecurityPolicyConflictAlert: displays server vs draft values & requires review checkbox before acknowledge
    const onReload = vi.fn();
    const onUseServer = vi.fn();
    const onAck = vi.fn();
    const { getByText, getByRole } = render(
      <SecurityPolicyConflictAlert
        conflict={result.current.securityConflict!}
        onReload={onReload}
        onUseServerField={onUseServer}
        onAcknowledge={onAck}
        t={(k) => k}
      />,
    );
    expect(getByText("tenantSettings.require2FA")).toBeInTheDocument();
    expect(getByText("tenantSettings.passwordMinLength")).toBeInTheDocument();
    const ackBtn = getByRole("button", { name: "tenantSettings.reconcileKeepMine" });
    expect(ackBtn).toBeDisabled();

    act(() => {
      getByRole("checkbox").click();
    });
    expect(ackBtn).toBeEnabled();
    act(() => {
      ackBtn.click();
    });
    expect(onAck).toHaveBeenCalledTimes(1);
  });

  it("blocks blind retries when general PUT and verification GET both fail until explicit reconciliation completes", async () => {
    const serverV1 = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      rowVersion: "v1",
    };
    const serverAfterReconnect = {
      ...serverV1,
      companyName: "Already Saved",
      rowVersion: "v2",
    };

    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce({ kind: "ok", value: serverAfterReconnect })
      .mockResolvedValue({ kind: "ok", value: serverAfterReconnect });
    mockTenantSettingsRepo.updateMySettings.mockRejectedValueOnce(new Error("Connection reset"));

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    act(() => {
      result.current.updateField("companyName", "Already Saved");
    });

    await act(async () => {
      result.current.saveSettings();
    });

    await waitFor(() => {
      expect(result.current.unverifiedGeneralSave).toBe(true);
    });

    // Blind retry MUST NOT resend updateMySettings while outcome is unverified
    act(() => {
      result.current.saveSettings();
    });
    expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);

    // Explicit verify reconciles server state and drops already-committed draft keys
    let verified = false;
    await act(async () => {
      verified = await result.current.verifyAndReconcileSettings();
    });
    expect(verified).toBe(true);
    expect(result.current.unverifiedGeneralSave).toBe(false);
    expect(result.current.hasChanges).toBe(false);
  });

  it("raises a security conflict during verifyAndReconcileSettings when another admin changed policy concurrently, keeps live draft conflict diffs synced, and resets confirmation in TenantSettingsView", async () => {
    const serverV1 = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      passwordMinLength: 8,
      rowVersion: "v1",
    };
    const serverV2 = {
      ...serverV1,
      companyName: "Updated Brand",
      passwordMinLength: 16,
      rowVersion: "v2",
    };

    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockRejectedValueOnce(new Error("Verify timeout"))
      .mockResolvedValueOnce({ kind: "ok", value: serverV2 })
      .mockResolvedValue({ kind: "ok", value: serverV2 });
    mockTenantSettingsRepo.updateMySettings.mockRejectedValueOnce(new Error("Socket hangup"));

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { getByLabelText, getByRole, getByText, queryByText } = render(<TenantSettingsView />, {
      wrapper: createQueryWrapper(client),
    });

    const companyInput = (await waitFor(() =>
      getByLabelText("tenantSettings.companyName"),
    )) as HTMLInputElement;
    const minLenInput = getByLabelText("tenantSettings.passwordMinLength") as HTMLInputElement;
    expect(minLenInput.value).toBe("8");

    fireEvent.change(companyInput, { target: { value: "Updated Brand" } });
    fireEvent.change(minLenInput, { target: { value: "10" } });

    await act(async () => {
      fireEvent.click(getByRole("button", { name: "tenantSettings.saveSettings" }));
    });
    await waitFor(() => {
      expect(getByText("tenantSettings.unverifiedGeneralSaveTitle")).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(getByRole("button", { name: "tenantSettings.verifyServerSettings" }));
    });

    // Verify must clear the unverified banner AND surface the concurrent policy conflict inside TenantSettingsView
    await waitFor(() => {
      expect(queryByText("tenantSettings.unverifiedGeneralSaveTitle")).not.toBeInTheDocument();
      expect(getByText("tenantSettings.securityPolicyConflictTitle")).toBeInTheDocument();
    });
    expect(getByText("16")).toBeInTheDocument();
    expect(getByText("10")).toBeInTheDocument();

    const confirmCheckbox = getByRole("checkbox", {
      name: "tenantSettings.securityPolicyConflictConfirmLabel",
    });
    const keepMineButton = getByRole("button", { name: "tenantSettings.reconcileKeepMine" });
    expect(keepMineButton).toBeDisabled();

    fireEvent.click(confirmCheckbox);
    expect(keepMineButton).toBeEnabled();

    // Updating the conflicted policy field in the real production view MUST update the displayed draft AND reset confirmation
    fireEvent.change(minLenInput, { target: { value: "12" } });
    await waitFor(() => {
      expect(getByText("12")).toBeInTheDocument();
      expect(getByRole("button", { name: "tenantSettings.reconcileKeepMine" })).toBeDisabled();
    });
  });

  it("preserves explicit mid-save reversions back to pinned base values and keeps unverified warning visible until deferred reloadFromServer completes", async () => {
    const serverV1 = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      passwordMinLength: 8,
      rowVersion: "v1",
    };
    const committedGeneral = {
      ...serverV1,
      companyName: "Submitted Co",
      rowVersion: "v2",
    };
    const serverReloaded = {
      ...committedGeneral,
      companyName: "Server Reloaded Co",
      rowVersion: "v3",
    };

    let resolveGeneralPut: (val: { kind: "ok"; value: undefined }) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockResolvedValueOnce({ kind: "ok", value: committedGeneral })
      .mockResolvedValueOnce({ kind: "ok", value: committedGeneral })
      .mockResolvedValue({ kind: "ok", value: committedGeneral });
    mockTenantSettingsRepo.updateMySettings.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveGeneralPut = resolve;
        }),
    );
    mockTenantSettingsRepo.updateSecurityPolicy.mockResolvedValue({
      kind: "err",
      error: new Error("Sudo elevation cancelled"),
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(client),
    });

    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Initial Co");
    });

    act(() => {
      result.current.updateField("companyName", "Submitted Co");
      result.current.updateField("passwordMinLength", 10);
    });
    act(() => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1);
    });

    // While general PUT waits, revert companyName back to Initial Co (same as pinned base!)
    act(() => {
      result.current.updateField("companyName", "Initial Co");
    });

    await act(async () => {
      resolveGeneralPut({ kind: "ok", value: undefined });
    });
    await waitFor(() => {
      expect(mockTenantSettingsRepo.updateSecurityPolicy).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(result.current.isSaving).toBe(false);
      expect(client.isFetching({ queryKey: tenantSettingsKeys.my() })).toBe(0);
    });

    // Explicit reversion back to "Initial Co" MUST NOT be overwritten by committed "Submitted Co"
    expect(result.current.settings.companyName).toBe("Initial Co");

    // Verify reloadFromServer keeps unverifiedGeneralSave visible and Save blocked while deferred GET is pending
    let resolveReloadGet: (val: { kind: "ok"; value: typeof serverReloaded }) => void = () => {};
    mockTenantSettingsRepo.updateMySettings.mockRejectedValueOnce(new Error("Dropped"));
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockRejectedValueOnce(new Error("Verify failed"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveReloadGet = resolve;
          }),
      )
      .mockResolvedValue({ kind: "ok", value: serverReloaded });

    await act(async () => {
      result.current.saveSettings();
    });
    await waitFor(() => {
      expect(result.current.unverifiedGeneralSave).toBe(true);
    });

    let reloadPromise!: Promise<boolean>;
    act(() => {
      reloadPromise = result.current.reloadFromServer();
    });

    // While deferred reload GET is pending, warning stays visible and Save remains blocked
    expect(result.current.unverifiedGeneralSave).toBe(true);
    act(() => {
      result.current.saveSettings();
    });
    expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(2);

    let reloaded = false;
    await act(async () => {
      resolveReloadGet({ kind: "ok", value: serverReloaded });
      reloaded = await reloadPromise;
    });
    expect(reloaded).toBe(true);
    expect(result.current.unverifiedGeneralSave).toBe(false);
    await waitFor(() => {
      expect(result.current.settings.companyName).toBe("Server Reloaded Co");
    });
  });

  it("preserves edits and honors Cancel made while verifyAndReconcileSettings GET is pending", async () => {
    const serverV1 = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Initial Co",
      passwordMinLength: 8,
      rowVersion: "v1",
    };
    const serverV2 = {
      ...serverV1,
      companyName: "Updated Brand",
      passwordMinLength: 16,
      rowVersion: "v2",
    };

    // Scenario A: edit made during pending Verify GET is preserved instead of overwritten by stale pre-GET snapshot
    let resolveVerifyA: (val: { kind: "ok"; value: typeof serverV2 }) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockRejectedValueOnce(new Error("Verify failed"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveVerifyA = resolve;
          }),
      )
      .mockResolvedValue({ kind: "ok", value: serverV2 });
    mockTenantSettingsRepo.updateMySettings.mockRejectedValueOnce(new Error("Dropped"));

    const clientA = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const hookA = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(clientA),
    });

    await waitFor(() => {
      expect(hookA.result.current.settings.rowVersion).toBe("v1");
    });

    act(() => {
      hookA.result.current.updateField("companyName", "Updated Brand");
      hookA.result.current.updateField("passwordMinLength", 10);
    });
    await act(async () => {
      hookA.result.current.saveSettings();
    });
    await waitFor(() => {
      expect(hookA.result.current.unverifiedGeneralSave).toBe(true);
    });

    let verifyPromiseA!: Promise<boolean>;
    act(() => {
      verifyPromiseA = hookA.result.current.verifyAndReconcileSettings();
    });
    // Edit field to 12 while Verify GET is pending
    act(() => {
      hookA.result.current.updateField("passwordMinLength", 12);
    });

    await act(async () => {
      resolveVerifyA({ kind: "ok", value: serverV2 });
      await verifyPromiseA;
    });

    expect(hookA.result.current.unverifiedGeneralSave).toBe(false);
    expect(hookA.result.current.settings.passwordMinLength).toBe(12);
    expect(hookA.result.current.securityConflict?.diffs[0]).toMatchObject({
      field: "passwordMinLength",
      previousValue: 8,
      serverValue: 16,
      draftValue: 12,
    });
    hookA.unmount();

    // Scenario B: Cancel (resetForm) during pending Verify GET is not resurrected when Verify resolves
    let resolveVerifyB: (val: { kind: "ok"; value: typeof serverV2 }) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockRejectedValueOnce(new Error("Verify failed"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveVerifyB = resolve;
          }),
      )
      .mockResolvedValue({ kind: "ok", value: serverV2 });
    mockTenantSettingsRepo.updateMySettings.mockRejectedValueOnce(new Error("Dropped"));

    const clientB = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const hookB = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(clientB),
    });

    await waitFor(() => {
      expect(hookB.result.current.settings.rowVersion).toBe("v1");
    });

    act(() => {
      hookB.result.current.updateField("companyName", "Updated Brand");
      hookB.result.current.updateField("passwordMinLength", 10);
    });
    await act(async () => {
      hookB.result.current.saveSettings();
    });
    await waitFor(() => {
      expect(hookB.result.current.unverifiedGeneralSave).toBe(true);
    });

    let verifyPromiseB!: Promise<boolean>;
    act(() => {
      verifyPromiseB = hookB.result.current.verifyAndReconcileSettings();
    });
    // Cancel draft while Verify GET is pending
    act(() => {
      hookB.result.current.resetForm();
    });

    await act(async () => {
      resolveVerifyB({ kind: "ok", value: serverV2 });
      await verifyPromiseB;
    });

    expect(hookB.result.current.hasChanges).toBe(false);
    expect(hookB.result.current.securityConflict).toBeNull();
    expect(hookB.result.current.settings.passwordMinLength).toBe(16);
    hookB.unmount();
  });

  it("dispatches tenant-branding-refresh on recovery/verify/reload, checks mid-save policy edits on branding-only saves, keeps unverified warning after Cancel, preserves mid-save/verify reversions, releases empty pin, and binds Verify to its write epoch", async () => {
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");
    const serverV1 = {
      ...DEFAULT_TENANT_SETTINGS,
      companyName: "Company A",
      passwordMinLength: 8,
      rowVersion: "v1",
    };
    const serverV2 = {
      ...serverV1,
      companyName: "Company B",
      passwordMinLength: 16,
      rowVersion: "v2",
    };

    // 1. Release pinned baseline when last edit is reverted before saving
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockResolvedValue({ kind: "ok", value: serverV2 });
    const clientPin = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const pinHook = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(clientPin),
    });
    await waitFor(() => expect(pinHook.result.current.settings.rowVersion).toBe("v1"));
    act(() => {
      pinHook.result.current.updateField("companyName", "Company B");
      pinHook.result.current.updateField("companyName", "Company A");
    });
    expect(pinHook.result.current.hasChanges).toBe(false);
    act(() => {
      clientPin.setQueryData(tenantSettingsKeys.my(), serverV2);
    });
    await waitFor(() => expect(pinHook.result.current.settings.companyName).toBe("Company B"));
    act(() => {
      pinHook.result.current.updateField("companyName", "Company A");
    });
    expect(pinHook.result.current.hasChanges).toBe(true);
    expect(pinHook.result.current.settings.companyName).toBe("Company A");
    pinHook.unmount();

    // 2. Mid-save reversion back to A remains actionable (hasChanges=true) after PUT of B succeeds
    let resolveSuccessPut: (v: { kind: "ok"; value: undefined }) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockResolvedValue({
        kind: "ok",
        value: { ...serverV1, companyName: "Company B", rowVersion: "v2" },
      });
    mockTenantSettingsRepo.updateMySettings.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSuccessPut = resolve;
        }),
    );
    const clientRev = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const revHook = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(clientRev),
    });
    await waitFor(() => expect(revHook.result.current.settings.rowVersion).toBe("v1"));
    act(() => {
      revHook.result.current.updateField("companyName", "Company B");
    });
    act(() => {
      revHook.result.current.saveSettings();
    });
    await waitFor(() => expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(1));
    act(() => {
      revHook.result.current.updateField("companyName", "Company A");
    });
    await act(async () => {
      resolveSuccessPut({ kind: "ok", value: undefined });
    });
    await waitFor(() => expect(revHook.result.current.isSaving).toBe(false));
    expect(revHook.result.current.settings.companyName).toBe("Company A");
    expect(revHook.result.current.hasChanges).toBe(true);
    revHook.unmount();

    // 3. Branding-only save + mid-save policy edit + remote policy change raises conflict & dispatches branding refresh on recovery
    let rejectBrandingPut: (e: Error) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockResolvedValueOnce({ kind: "ok", value: serverV2 })
      .mockResolvedValue({ kind: "ok", value: serverV2 });
    mockTenantSettingsRepo.updateMySettings.mockImplementationOnce(
      () =>
        new Promise((_res, rej) => {
          rejectBrandingPut = rej;
        }),
    );
    const clientBrand = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const brandHook = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(clientBrand),
    });
    await waitFor(() => expect(brandHook.result.current.settings.rowVersion).toBe("v1"));
    act(() => {
      brandHook.result.current.updateField("companyName", "Company B");
    });
    act(() => {
      brandHook.result.current.saveSettings();
    });
    await waitFor(() => expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(2));
    // Add policy edit while branding-only PUT is in-flight
    act(() => {
      brandHook.result.current.updateField("passwordMinLength", 12);
    });
    dispatchSpy.mockClear();
    await act(async () => {
      rejectBrandingPut(new Error("Network error"));
    });
    await waitFor(() => expect(brandHook.result.current.securityConflict).not.toBeNull());
    expect(brandHook.result.current.securityConflict?.divergedKeys).toContain("passwordMinLength");
    expect(brandHook.result.current.securityConflict?.diffs[0]?.draftValue).toBe(12);
    expect(
      dispatchSpy.mock.calls.some(
        ([ev]) => ev instanceof Event && ev.type === "tenant-branding-refresh",
      ),
    ).toBe(true);
    brandHook.unmount();

    // 4. Cancel during failed general PUT still surfaces unverifiedGeneralSave; stale Verify cannot clear a newer failed Save; Verify retains reversion 10 -> 8
    let rejectCancelPut: (e: Error) => void = () => {};
    let resolveStaleVerify: (v: { kind: "ok"; value: typeof serverV2 }) => void = () => {};
    let resolveFreshVerify: (v: { kind: "ok"; value: typeof serverV2 }) => void = () => {};
    mockTenantSettingsRepo.getMySettings
      .mockReset()
      .mockResolvedValueOnce({ kind: "ok", value: serverV1 })
      .mockRejectedValueOnce(new Error("Recovery GET failed"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveStaleVerify = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFreshVerify = resolve;
          }),
      )
      .mockResolvedValue({ kind: "ok", value: serverV2 });
    mockTenantSettingsRepo.updateMySettings.mockImplementationOnce(
      () =>
        new Promise((_res, rej) => {
          rejectCancelPut = rej;
        }),
    );
    const clientVerify = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const verifyHook = renderHook(() => useTenantSettingsViewModel(), {
      wrapper: createQueryWrapper(clientVerify),
    });
    await waitFor(() => expect(verifyHook.result.current.settings.rowVersion).toBe("v1"));
    act(() => {
      verifyHook.result.current.updateField("companyName", "Company B");
    });
    act(() => {
      verifyHook.result.current.saveSettings();
    });
    await waitFor(() => expect(mockTenantSettingsRepo.updateMySettings).toHaveBeenCalledTimes(3));
    // Cancel while PUT is pending -> unverifiedGeneralSave MUST still appear when PUT + recovery GET fail
    act(() => {
      verifyHook.result.current.resetForm();
    });
    await act(async () => {
      rejectCancelPut(new Error("Dropped"));
    });
    await waitFor(() => expect(verifyHook.result.current.unverifiedGeneralSave).toBe(true));

    // Edit passwordMinLength 8 -> 10, start first Verify (stale), then supersede with second Verify while reverting 10 -> 8
    act(() => {
      verifyHook.result.current.updateField("passwordMinLength", 10);
    });
    let staleVerifyPromise!: Promise<boolean>;
    let freshVerifyPromise!: Promise<boolean>;
    act(() => {
      staleVerifyPromise = verifyHook.result.current.verifyAndReconcileSettings();
    });
    act(() => {
      freshVerifyPromise = verifyHook.result.current.verifyAndReconcileSettings();
      // Revert 10 -> 8 while Verify is pending
      verifyHook.result.current.updateField("passwordMinLength", 8);
    });
    // Superseded first Verify resolves first — MUST be ignored and keep unverifiedGeneralSave=true
    let staleOk = true;
    await act(async () => {
      resolveStaleVerify({ kind: "ok", value: serverV2 });
      staleOk = await staleVerifyPromise;
    });
    expect(staleOk).toBe(false);
    expect(verifyHook.result.current.unverifiedGeneralSave).toBe(true);

    // Active second Verify resolves -> clears warning, preserves reverted draft 8 vs server 16, and raises conflict
    let freshOk = false;
    await act(async () => {
      resolveFreshVerify({ kind: "ok", value: serverV2 });
      freshOk = await freshVerifyPromise;
    });
    expect(freshOk).toBe(true);
    expect(verifyHook.result.current.unverifiedGeneralSave).toBe(false);
    expect(verifyHook.result.current.settings.passwordMinLength).toBe(8);
    expect(verifyHook.result.current.securityConflict?.diffs[0]).toMatchObject({
      field: "passwordMinLength",
      previousValue: 8,
      serverValue: 16,
      draftValue: 8,
    });
    verifyHook.unmount();
  });

  it("hides Publish/Discard/Restore and blocks mutations for view-only and impersonated sessions", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    mockCustomizationService.getAuditLog.mockResolvedValue({
      items: [
        {
          versionNumber: 2,
          changeType: "publish",
          changedByAdminName: "Admin",
          changedAt: "2026-12-20T12:00:00Z",
        },
      ],
      totalCount: 1,
    });

    try {
      // 1. View-only auditor (lacks tenant_settings.update)
      mockPermissionOverrides.map.set("tenant_settings.update", false);
      mockAdminContext.isImpersonating = false;

      const viewOnlyHook = renderHook(() => useCustomizationViewModel(), { wrapper });
      await waitFor(() => expect(viewOnlyHook.result.current.isAuditLogLoading).toBe(false));
      expect(viewOnlyHook.result.current.canUpdateSettings).toBe(false);

      act(() => {
        viewOnlyHook.result.current.publishBranding(3);
        viewOnlyHook.result.current.discardDraft();
        viewOnlyHook.result.current.rollback(2);
        viewOnlyHook.result.current.saveAdminPrefs();
      });
      expect(mockCustomizationService.publishBranding).not.toHaveBeenCalled();
      expect(mockCustomizationService.discardDraft).not.toHaveBeenCalled();
      expect(mockCustomizationService.rollback).not.toHaveBeenCalled();
      expect(mockCustomizationService.saveTenantDisplayPrefs).not.toHaveBeenCalled();
      viewOnlyHook.unmount();

      const viewOnlyRender = render(
        <CustomizationSection
          settings={{
            ...DEFAULT_TENANT_SETTINGS,
            draftBrandingJson: '{"primaryColor":"#123456"}',
            settingsVersion: 3,
          }}
        />,
        { wrapper },
      );
      expect(
        viewOnlyRender.queryByRole("button", { name: "tenantSettings.customization.publish" }),
      ).not.toBeInTheDocument();
      expect(
        viewOnlyRender.queryByRole("button", { name: "tenantSettings.customization.discardDraft" }),
      ).not.toBeInTheDocument();
      expect(
        viewOnlyRender.queryByRole("button", { name: "tenantSettings.customization.restore" }),
      ).not.toBeInTheDocument();
      viewOnlyRender.unmount();

      // 2. Impersonating admin with permissions -> still fails closed on all mutations
      mockPermissionOverrides.map.set("tenant_settings.update", true);
      mockAdminContext.isImpersonating = true;

      const impHook = renderHook(() => useCustomizationViewModel(), { wrapper });
      expect(impHook.result.current.canUpdateSettings).toBe(false);
      act(() => {
        impHook.result.current.publishBranding(3);
        impHook.result.current.discardDraft();
        impHook.result.current.rollback(2);
        impHook.result.current.saveAdminPrefs();
      });
      expect(mockCustomizationService.publishBranding).not.toHaveBeenCalled();
      expect(mockCustomizationService.discardDraft).not.toHaveBeenCalled();
      expect(mockCustomizationService.rollback).not.toHaveBeenCalled();
      expect(mockCustomizationService.saveTenantDisplayPrefs).not.toHaveBeenCalled();
      impHook.unmount();

      // 3. Authorized non-impersonated admin -> sees Publish, Discard Draft & Restore
      mockAdminContext.isImpersonating = false;
      const authorizedRender = render(
        <CustomizationSection
          settings={{
            ...DEFAULT_TENANT_SETTINGS,
            draftBrandingJson: '{"primaryColor":"#123456"}',
            settingsVersion: 3,
          }}
        />,
        { wrapper },
      );
      await waitFor(() =>
        expect(
          authorizedRender.getAllByRole("button", { name: "tenantSettings.customization.restore" })
            .length,
        ).toBeGreaterThan(0),
      );
      expect(
        authorizedRender.getByRole("button", { name: "tenantSettings.customization.publish" }),
      ).toBeInTheDocument();
      expect(
        authorizedRender.getByRole("button", { name: "tenantSettings.customization.discardDraft" }),
      ).toBeInTheDocument();
      authorizedRender.unmount();
    } finally {
      mockPermissionOverrides.map.clear();
      mockAdminContext.isImpersonating = false;
    }
  });

  it("preserves unrelated legacy defaults in PREF_DASHBOARD_SETTINGS mirror while sending typed-only display prefs payload", async () => {
    const storageBacking = new Map<string, string>();
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({
        spacingSize: "spacious",
        _allowAdminOverride: false,
        _allowedAdminPaths: ["colorTheme"],
        _settingsVersion: 7,
      }),
    );
    const getSpy = vi
      .spyOn(window.localStorage, "getItem")
      .mockImplementation((key: string) => storageBacking.get(key) ?? null);
    const setSpy = vi
      .spyOn(window.localStorage, "setItem")
      .mockImplementation((key: string, val: string) => {
        storageBacking.set(key, val);
      });

    mockTenantSettingsRepo.getMySettings.mockResolvedValueOnce({
      kind: "ok",
      value: {
        ...DEFAULT_TENANT_SETTINGS,
        dashboardThemeJson: JSON.stringify({ spacingSize: "spacious", theme: "light" }),
        rowVersion: "rv-legacy-1",
      },
    });
    mockCustomizationService.saveTenantDisplayPrefs.mockResolvedValueOnce(undefined);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = createQueryWrapper(client);
    try {
      const { result } = renderHook(() => useCustomizationViewModel(), { wrapper });
      act(() => {
        result.current.updatePrefsField("theme", "dark");
        result.current.updatePrefsField("language", "ar");
        result.current.updatePrefsField("sidebarCollapsed", true);
      });
      act(() => {
        result.current.saveAdminPrefs();
      });

      await waitFor(() => {
        expect(mockCustomizationService.saveTenantDisplayPrefs).toHaveBeenCalledTimes(1);
      });
      expect(mockCustomizationService.saveTenantDisplayPrefs).toHaveBeenCalledWith(
        {
          defaultThemeMode: "dark",
          defaultLanguage: "ar",
          defaultSidebarCollapsed: true,
        },
        "rv-legacy-1",
      );

      await waitFor(() => {
        const mirrored = JSON.parse(
          storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}",
        );
        expect(mirrored.theme).toBe("dark");
        expect(mirrored.language).toBe("ar");
        expect(mirrored.sidebarCollapsed).toBe(true);
        expect(mirrored.spacingSize).toBe("spacious");
        expect(mirrored._allowAdminOverride).toBe(false);
        expect(mirrored._allowedAdminPaths).toEqual(["colorTheme"]);
        expect(mirrored._settingsVersion).toBe(7);
      });
    } finally {
      getSpy.mockRestore();
      setSpy.mockRestore();
    }
  });
});
