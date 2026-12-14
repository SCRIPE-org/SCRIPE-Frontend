import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, renderHook, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { TENANT_SECURITY_POLICY_KEYS } from "@core/common/types/tenant-settings.types";
import { DEFAULT_TENANT_SETTINGS } from "../../domain/entities/TenantSettings";

const {
  mockCustomizationService,
  mockTenantSettingsRepo,
  mockSaveTenantDisplayPrefsBridge,
  mockHasSecurityPerm,
} = vi.hoisted(() => ({
  mockCustomizationService: {
    getAuditLog: vi.fn().mockResolvedValue({ items: [], totalCount: 0 }),
    getSystemSettings: vi.fn().mockResolvedValue({}),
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
  mockSaveTenantDisplayPrefsBridge: vi.fn().mockResolvedValue(undefined),
  mockHasSecurityPerm: { value: true },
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

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => mockHasSecurityPerm.value,
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: vi.fn(), theme: "light" }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: { setSidebarOpen: ReturnType<typeof vi.fn> }) => unknown) =>
    selector({ setSidebarOpen: vi.fn() }),
}));

vi.mock("@core/services/module-bridges", () => ({
  saveTenantDisplayPrefs: (json: string) => mockSaveTenantDisplayPrefsBridge(json),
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
import { SecuritySection } from "../components/SecuritySection";
import { TenantService } from "@modules/identity/tenants/src/data/services/TenantService";
import { useDashboardTheme } from "@/modules/analytics/monitoring/dashboard/src/presentation/hooks/useDashboardTheme";

function createQueryWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("Branding partial-update preservation and security-policy endpoint isolation", () => {
  const storageBacking = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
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

  it("preserves unrelated DashboardThemeJson keys instead of performing a 3-key wipe in saveAdminPrefs", async () => {
    const richDashboardTheme = {
      layoutTemplate: "minimal",
      headerStyle: "floating",
      cardRadius: "lg",
      accentColor: "#FF5500",
      overviewLayout: ["kpis", "charts"],
      theme: "light",
      language: "en",
      sidebarCollapsed: false,
    };
    storageBacking.set(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS, JSON.stringify(richDashboardTheme));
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

    const sentJson = mockCustomizationService.saveTenantDisplayPrefs.mock.calls[0]?.[0] as string;
    const sentObj = JSON.parse(sentJson) as Record<string, unknown>;
    expect(sentObj).toMatchObject({
      layoutTemplate: "minimal",
      headerStyle: "floating",
      cardRadius: "lg",
      accentColor: "#FF5500",
      overviewLayout: ["kpis", "charts"],
      theme: "dark",
      language: "en",
      sidebarCollapsed: false,
    });

    const persisted = JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}");
    expect(persisted.layoutTemplate).toBe("minimal");
    expect(persisted.overviewLayout).toEqual(["kpis", "charts"]);
    expect(persisted.theme).toBe("dark");
  });

  it("preserves sibling display/overview keys when saving from useDashboardTheme", async () => {
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({
        theme: "dark",
        language: "ar",
        sidebarCollapsed: true,
        overviewLayout: ["activity"],
      }),
    );

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useDashboardTheme(), {
      wrapper: createQueryWrapper(client),
    });

    await act(async () => {
      result.current.saveDraft();
    });

    await waitFor(() => {
      expect(mockSaveTenantDisplayPrefsBridge).toHaveBeenCalledTimes(1);
    });

    const sent = JSON.parse(mockSaveTenantDisplayPrefsBridge.mock.calls[0]?.[0] as string);
    expect(sent.theme).toBe("dark");
    expect(sent.language).toBe("ar");
    expect(sent.sidebarCollapsed).toBe(true);
    expect(sent.overviewLayout).toEqual(["activity"]);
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

    // Mapper also guarantees zero security fields in customization DTOs
    const mappedDto = TenantSettingsMapper.toCustomizationRequest(serverSettings);
    for (const secKey of TENANT_SECURITY_POLICY_KEYS) {
      expect((mappedDto as Record<string, unknown>)[secKey]).toBeUndefined();
    }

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

  it("merges server DashboardThemeJson from tenantSettingsKeys.my() when localStorage is empty on fresh session", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(tenantSettingsKeys.my(), {
      ...DEFAULT_TENANT_SETTINGS,
      dashboardThemeJson: JSON.stringify({
        layoutTemplate: "split",
        headerStyle: "sticky",
        overviewLayout: ["alerts", "kpis"],
        theme: "light",
        language: "en",
        sidebarCollapsed: false,
      }),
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

    const sentObj = JSON.parse(
      mockCustomizationService.saveTenantDisplayPrefs.mock.calls[0]?.[0] as string,
    ) as Record<string, unknown>;
    expect(sentObj).toMatchObject({
      layoutTemplate: "split",
      headerStyle: "sticky",
      overviewLayout: ["alerts", "kpis"],
      theme: "dark",
      language: "en",
      sidebarCollapsed: false,
    });
    expect(
      JSON.parse(storageBacking.get(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS) || "{}"),
    ).toMatchObject({
      layoutTemplate: "split",
      theme: "dark",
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
});
