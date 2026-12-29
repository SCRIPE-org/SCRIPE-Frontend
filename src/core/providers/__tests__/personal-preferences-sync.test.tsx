import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { broadcastTenantContext } from "@core/services/api-factory";
import {
  ACCOUNT_PREFERENCES_SYNCED_EVENT,
  broadcastAccountPreferencesSynced,
} from "@core/common/personal-preferences-sync";

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => true,
    getAccessToken: () => "jwt-token",
    subscribe: () => () => {},
  },
}));

const { mockApiGet, mockApiPut } = vi.hoisted(() => ({
  mockApiGet: vi.fn(),
  mockApiPut: vi.fn(),
}));

vi.mock("@core/services/api-factory", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/services/api-factory")>();
  return {
    ...actual,
    getModuleApiService: () => ({
      get: mockApiGet,
      put: mockApiPut,
    }),
  };
});

import { ThemeProvider, useTheme } from "../theme-provider";
import { I18nProvider, useI18n } from "../i18n-provider";
import { SettingsProvider, useSettings } from "@core/settings";
import { UserSettingsSyncProvider, useUserSettingsSync } from "../useUserSettingsSync";
import {
  consumeDeferredUserSettingsFlush,
  stageDeferredUserSettingsFlush,
} from "../user-settings-deferred-flush";
import { NxThemeSwitcher } from "@core/ui/layout/common/theme-switcher";
import { LanguageSwitcher } from "@core/ui/layout/common/language-switcher";

function SyncProbe() {
  const { theme, resolvedTheme } = useTheme();
  const { language } = useI18n();
  const sync = useUserSettingsSync();
  return (
    <div>
      <span data-testid="probe-theme">{theme}</span>
      <span data-testid="probe-resolved">{resolvedTheme}</span>
      <span data-testid="probe-lang">{language}</span>
      <span data-testid="probe-ready">{String(sync.isSettingsReady)}</span>
    </div>
  );
}

function LanguageTriggerHarness() {
  const { setLanguage } = useI18n();
  return (
    <>
      <LanguageSwitcher />
      <button
        type="button"
        data-testid="select-ar"
        onClick={() => {
          setLanguage("ar");
          window.dispatchEvent(
            new CustomEvent("settings-changed", {
              detail: { changedField: "language", changedFields: ["language"], source: "user" },
            }),
          );
        }}
      >
        AR
      </button>
    </>
  );
}

function SettingsMutatorProbe() {
  const { updateSetting } = useSettings();
  return (
    <div>
      <button
        type="button"
        data-testid="toggle-hc-off"
        onClick={() => updateSetting("highContrast", false)}
      >
        HC Off
      </button>
      <button
        type="button"
        data-testid="toggle-rm-off"
        onClick={() => updateSetting("reducedMotion", false)}
      >
        RM Off
      </button>
      <button
        type="button"
        data-testid="set-font-xl"
        onClick={() => updateSetting("fontSize", "xl")}
      >
        Font XL
      </button>
      <button
        type="button"
        data-testid="set-spacing-compact"
        onClick={() => updateSetting("spacingSize", "compact")}
      >
        Compact
      </button>
    </div>
  );
}

describe("Unified personal preferences sync and storage key hygiene", () => {
  const storageMap = new Map<string, string>();
  const originalGetItem = window.localStorage.getItem;
  const originalSetItem = window.localStorage.setItem;
  const originalRemoveItem = window.localStorage.removeItem;
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    storageMap.clear();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    Object.defineProperty(window.localStorage, "getItem", {
      configurable: true,
      value: vi.fn((key: string) => storageMap.get(key) ?? null),
    });
    Object.defineProperty(window.localStorage, "setItem", {
      configurable: true,
      value: vi.fn((key: string, value: string) => {
        storageMap.set(key, value);
      }),
    });
    Object.defineProperty(window.localStorage, "removeItem", {
      configurable: true,
      value: vi.fn((key: string) => {
        storageMap.delete(key);
      }),
    });

    sessionStorage.clear();
    broadcastTenantContext(null);
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.style.colorScheme = "";

    mockApiGet.mockResolvedValue({
      themeMode: "dark",
      languageCode: "en",
      highContrastEnabled: false,
      reducedMotionEnabled: false,
      fontSizeScale: "medium",
      interfaceDensity: "comfortable",
      sidebarCollapsedByDefault: false,
      rowVersion: "rv-initial",
    });
    mockApiPut.mockResolvedValue({ rowVersion: "rv-after-put" });

    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      mustChangePassword: false,
      requireMfaEnrollment: false,
      isAuthTransitioning: false,
      _hasHydrated: true,
      sidebarOpen: true,
      tenantCode: "PLATFORM",
      user: {
        id: "enc-user-v1",
        username: "superadmin",
        tenantId: "enc-tenant-v1",
        tenantCode: "PLATFORM",
      } as never,
      permissions: [],
      roles: [],
      restrictedFields: {},
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Object.defineProperty(window.localStorage, "getItem", {
      configurable: true,
      value: originalGetItem,
    });
    Object.defineProperty(window.localStorage, "setItem", {
      configurable: true,
      value: originalSetItem,
    });
    Object.defineProperty(window.localStorage, "removeItem", {
      configurable: true,
      value: originalRemoveItem,
    });
    broadcastTenantContext(null);
    queryClient.clear();
  });

  function renderAppTree(children: React.ReactNode) {
    return render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <I18nProvider locales={[]} initialLanguage="en">
            <UserSettingsSyncProvider>{children}</UserSettingsSyncProvider>
          </I18nProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );
  }

  it("persists NxThemeSwitcher clicks under scr_theme, removes legacy theme key, and PUTs within 300ms even without scr_dash_settings", async () => {
    vi.useFakeTimers();
    storageMap.set(LEGACY_STORAGE_KEYS.THEME, "dark");

    renderAppTree(
      <>
        <NxThemeSwitcher />
        <SyncProbe />
      </>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(storageMap.get(STORAGE_KEYS.THEME)).toBe("dark");
    expect(storageMap.has(LEGACY_STORAGE_KEYS.THEME)).toBe(false);

    // Ensure scr_dash_settings is absent so we prove chrome toggles never drop.
    storageMap.delete(STORAGE_KEYS.DASHBOARD_SETTINGS);

    const toggleButton = screen.getByRole("button");
    await act(async () => {
      fireEvent.click(toggleButton);
    });

    expect(storageMap.get(STORAGE_KEYS.THEME)).toBe("light");
    expect(storageMap.has(LEGACY_STORAGE_KEYS.THEME)).toBe(false);
    expect(screen.getByTestId("probe-theme").textContent).toBe("light");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(mockApiPut).toHaveBeenCalledTimes(1);
    expect(mockApiPut).toHaveBeenCalledWith(
      "/v1/account/preferences",
      expect.objectContaining({ themeMode: "light", rowVersion: "rv-initial" }),
      expect.any(AbortSignal),
    );
  });

  it("does not refetch or revert theme when AES-GCM user.id and tenantId ciphertexts rotate for the same username", async () => {
    vi.useFakeTimers();
    renderAppTree(
      <>
        <NxThemeSwitcher />
        <SyncProbe />
      </>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(mockApiGet).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(screen.getByTestId("probe-theme").textContent).toBe("light");
    expect(mockApiPut).toHaveBeenCalledTimes(1);

    // Simulate /auth/user/principal refresh returning fresh AES-GCM ciphertexts.
    await act(async () => {
      useAppStore.getState().setAuth(
        {
          id: "enc-user-v2-new-nonce",
          username: "superadmin",
          tenantId: "enc-tenant-v2-new-nonce",
          tenantCode: "PLATFORM",
          principalType: "user",
        } as never,
        [],
        [],
        false,
        "user",
      );
      await vi.advanceTimersByTimeAsync(50);
    });

    expect(mockApiGet).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("probe-theme").textContent).toBe("light");
    expect(storageMap.get(STORAGE_KEYS.THEME)).toBe("light");
  });

  it("invalidates and refetches preferences when switching to a genuinely different username", async () => {
    vi.useFakeTimers();
    renderAppTree(<SyncProbe />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(mockApiGet).toHaveBeenCalledTimes(1);

    await act(async () => {
      useAppStore.getState().setAuth(
        {
          id: "enc-auditor-1",
          username: "auditor",
          tenantId: "enc-tenant-v1",
          tenantCode: "PLATFORM",
          principalType: "user",
        } as never,
        [],
        [],
        false,
        "user",
      );
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(mockApiGet).toHaveBeenCalledTimes(2);
  });

  it("does not overwrite a pending local theme toggle when an in-flight GET resolves with stale dark mode", async () => {
    vi.useFakeTimers();
    let resolveInitialGet!: (value: Record<string, unknown>) => void;
    mockApiGet.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveInitialGet = resolve;
        }),
    );

    storageMap.set(STORAGE_KEYS.THEME, "dark");
    renderAppTree(
      <>
        <NxThemeSwitcher />
        <SyncProbe />
      </>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // User flips to light while initial GET is still in flight.
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(storageMap.get(STORAGE_KEYS.THEME)).toBe("light");

    // Stale GET returns themeMode: "dark" — must NOT revert the user's pending light choice.
    await act(async () => {
      resolveInitialGet({
        themeMode: "dark",
        languageCode: "en",
        rowVersion: "rv-stale-get",
      });
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(storageMap.get(STORAGE_KEYS.THEME)).toBe("light");
    expect(screen.getByTestId("probe-theme").textContent).toBe("light");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(mockApiPut).toHaveBeenCalledWith(
      "/v1/account/preferences",
      expect.objectContaining({ themeMode: "light", rowVersion: "rv-stale-get" }),
      expect.any(AbortSignal),
    );
  });

  it("syncs language changes to scr_lang, cookie, and /v1/account/preferences without reverting on ciphertext rotation", async () => {
    vi.useFakeTimers();
    renderAppTree(
      <>
        <LanguageTriggerHarness />
        <SyncProbe />
      </>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("select-ar"));
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(storageMap.get(STORAGE_KEYS.LANGUAGE)).toBe("ar");
    expect(document.cookie).toContain(`${STORAGE_KEYS.LANGUAGE}=ar`);
    expect(mockApiPut).toHaveBeenCalledWith(
      "/v1/account/preferences",
      expect.objectContaining({ languageCode: "ar", rowVersion: "rv-initial" }),
      expect.any(AbortSignal),
    );

    await act(async () => {
      useAppStore.getState().setAuth(
        {
          id: "enc-user-rotated",
          username: "superadmin",
          tenantId: "enc-tenant-rotated",
          tenantCode: "PLATFORM",
          principalType: "user",
        } as never,
        [],
        [],
        false,
        "user",
      );
      await vi.advanceTimersByTimeAsync(50);
    });

    expect(mockApiGet).toHaveBeenCalledTimes(1);
    expect(storageMap.get(STORAGE_KEYS.LANGUAGE)).toBe("ar");
    expect(screen.getByTestId("probe-lang").textContent).toBe("ar");
  });

  it("keeps pending chrome saves alive across child route unmount and reconciles account-view broadcasts without redundant PUTs", async () => {
    vi.useFakeTimers();

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <I18nProvider locales={[]} initialLanguage="en">
            <UserSettingsSyncProvider>
              <NxThemeSwitcher />
              <SyncProbe />
            </UserSettingsSyncProvider>
          </I18nProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Click topbar theme toggle, then immediately navigate to Account shell (unmounting switcher).
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });

    rerender(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <I18nProvider locales={[]} initialLanguage="en">
            <UserSettingsSyncProvider>
              <div data-testid="account-view-route">Account Preferences</div>
              <SyncProbe />
            </UserSettingsSyncProvider>
          </I18nProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(mockApiPut).toHaveBeenCalledTimes(1);
    expect(mockApiPut).toHaveBeenCalledWith(
      "/v1/account/preferences",
      expect.objectContaining({ themeMode: "light" }),
      expect.any(AbortSignal),
    );

    // Account view saves an update directly and broadcasts it; sync hook adopts rowVersion and
    // updates local cache without issuing another PUT.
    const accountSyncedSpy = vi.fn();
    window.addEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, accountSyncedSpy);
    await act(async () => {
      broadcastAccountPreferencesSynced({
        source: "account-view",
        preferences: {
          themeMode: "system",
          highContrastEnabled: true,
          fontSizeScale: "large",
          rowVersion: "rv-from-account",
        },
      });
      await vi.advanceTimersByTimeAsync(400);
    });
    window.removeEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, accountSyncedSpy);

    expect(mockApiPut).toHaveBeenCalledTimes(1);
    const cached = JSON.parse(storageMap.get(STORAGE_KEYS.DASHBOARD_SETTINGS) ?? "{}") as Record<
      string,
      unknown
    >;
    expect(cached.highContrast).toBe(true);
    expect(cached.fontSize).toBe("large");
  });

  it("replays deferred settings flush across AES-GCM id rotation for matching username and tenantCode, while failing closed on mismatch", () => {
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      tenantCode: "ALAHLY",
      user: {
        id: "enc-user-old",
        username: "superadmin",
        tenantId: "enc-tenant-old",
        tenantCode: "ALAHLY",
      } as never,
    });
    expect(stageDeferredUserSettingsFlush({ themeMode: "light" })).toBe(true);

    // Rotate encrypted user.id and tenantId for same username + tenantCode -> MUST replay.
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      tenantCode: "ALAHLY",
      user: {
        id: "enc-user-new",
        username: "SUPERADMIN",
        tenantId: "enc-tenant-new",
        tenantCode: "alahly",
      } as never,
    });
    expect(consumeDeferredUserSettingsFlush()).toEqual({ themeMode: "light" });

    // Re-stage and switch username -> MUST discard fail-closed.
    expect(stageDeferredUserSettingsFlush({ themeMode: "dark" })).toBe(true);
    useAppStore.setState({
      user: {
        id: "enc-user-new",
        username: "auditor",
        tenantId: "enc-tenant-new",
        tenantCode: "ALAHLY",
      } as never,
    });
    expect(consumeDeferredUserSettingsFlush()).toBeNull();

    // Re-stage and switch tenantCode -> MUST discard fail-closed.
    useAppStore.setState({
      tenantCode: "ALAHLY",
      user: {
        id: "enc-user-new",
        username: "superadmin",
        tenantId: "enc-tenant-old",
        tenantCode: "ALAHLY",
      } as never,
    });
    expect(stageDeferredUserSettingsFlush({ themeMode: "dark" })).toBe(true);
    useAppStore.setState({
      tenantCode: "ZAMALEK",
      user: {
        id: "enc-user-new",
        username: "superadmin",
        tenantId: "enc-tenant-other",
        tenantCode: "ZAMALEK",
      } as never,
    });
    expect(consumeDeferredUserSettingsFlush()).toBeNull();
  });

  it("hydrates all personal ergonomics mirrors from GET /v1/account/preferences without clobbering Layer-3 tenant defaults", async () => {
    vi.useFakeTimers();
    storageMap.set(STORAGE_KEYS.PREF_THEME, "light");
    storageMap.set(STORAGE_KEYS.PREF_LANG, "en");
    storageMap.set(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED, "false");

    mockApiGet.mockResolvedValueOnce({
      themeMode: "dark",
      languageCode: "ar",
      sidebarCollapsedByDefault: true,
      interfaceDensity: "compact",
      highContrastEnabled: true,
      reducedMotionEnabled: true,
      fontSizeScale: "large",
      operatingTimezone: "Africa/Cairo",
      rowVersion: "rv-ergonomics-1",
    });

    renderAppTree(<SyncProbe />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // Layer-3 tenant default keys remain untouched
    expect(storageMap.get(STORAGE_KEYS.PREF_THEME)).toBe("light");
    expect(storageMap.get(STORAGE_KEYS.PREF_LANG)).toBe("en");
    expect(storageMap.get(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED)).toBe("false");

    // Personal ergonomics mirrors + DOM + store are hydrated
    expect(storageMap.get(STORAGE_KEYS.PREF_DENSITY)).toBe("compact");
    expect(document.documentElement.getAttribute("data-density")).toBe("compact");
    expect(useAppStore.getState().density).toBe("compact");
    expect(storageMap.get(STORAGE_KEYS.PREF_HIGH_CONTRAST)).toBe("true");
    expect(document.documentElement.getAttribute("data-high-contrast")).toBe("true");
    expect(storageMap.get(STORAGE_KEYS.PREF_REDUCED_MOTION)).toBe("true");
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBe("true");
    expect(storageMap.get(STORAGE_KEYS.PREF_FONT_SIZE)).toBe("large");
    expect(storageMap.get(STORAGE_KEYS.PREF_TIMEZONE)).toBe("Africa/Cairo");
  });

  it("keeps scr_pref_* ergonomics mirrors aligned when SettingsProvider mutates highContrast, reducedMotion, fontSize, or spacingSize", async () => {
    vi.useFakeTimers();
    storageMap.set(STORAGE_KEYS.PREF_HIGH_CONTRAST, "true");
    storageMap.set(STORAGE_KEYS.PREF_REDUCED_MOTION, "true");
    storageMap.set(STORAGE_KEYS.PREF_FONT_SIZE, "small");
    storageMap.set(STORAGE_KEYS.PREF_DENSITY, "comfortable");
    storageMap.set(
      STORAGE_KEYS.DASHBOARD_SETTINGS,
      JSON.stringify({
        highContrast: true,
        reducedMotion: true,
        fontSize: "small",
        spacingSize: "comfortable",
        autoSave: true,
      }),
    );
    mockApiGet.mockResolvedValueOnce({
      themeMode: "dark",
      languageCode: "en",
      highContrastEnabled: true,
      reducedMotionEnabled: true,
      fontSizeScale: "small",
      interfaceDensity: "comfortable",
      sidebarCollapsedByDefault: false,
      rowVersion: "rv-settings-1",
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <SettingsProvider>
            <I18nProvider locales={[]} initialLanguage="en">
              <UserSettingsSyncProvider>
                <SettingsMutatorProbe />
              </UserSettingsSyncProvider>
            </I18nProvider>
          </SettingsProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("toggle-hc-off"));
      fireEvent.click(screen.getByTestId("toggle-rm-off"));
      fireEvent.click(screen.getByTestId("set-font-xl"));
      fireEvent.click(screen.getByTestId("set-spacing-compact"));
    });

    expect(storageMap.get(STORAGE_KEYS.PREF_HIGH_CONTRAST)).toBe("false");
    expect(storageMap.has(STORAGE_KEYS.PREF_REDUCED_MOTION)).toBe(false);
    expect(storageMap.get(STORAGE_KEYS.PREF_FONT_SIZE)).toBe("xl");
    expect(storageMap.get(STORAGE_KEYS.PREF_DENSITY)).toBe("compact");
    expect(document.documentElement.getAttribute("data-density")).toBe("compact");
    expect(useAppStore.getState().density).toBe("compact");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(mockApiPut).toHaveBeenCalledWith(
      "/v1/account/preferences",
      expect.objectContaining({
        highContrastEnabled: false,
        reducedMotionEnabled: false,
        fontSizeScale: "xl",
        interfaceDensity: "compact",
      }),
      expect.any(AbortSignal),
    );
  });

  it("renders UserSettingsSyncProvider children safely on public routes when localStorage throws SecurityError", () => {
    useAppStore.setState({
      isAuthenticated: false,
      principalType: null,
      user: null,
    });
    const getItemSpy = vi.spyOn(localStorage, "getItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });

    try {
      render(
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <I18nProvider locales={[]} initialLanguage="en">
              <UserSettingsSyncProvider>
                <div data-testid="public-route-content">Login Form</div>
              </UserSettingsSyncProvider>
            </I18nProvider>
          </ThemeProvider>
        </QueryClientProvider>,
      );

      expect(screen.getByTestId("public-route-content")).toHaveTextContent("Login Form");
    } finally {
      getItemSpy.mockRestore();
    }
  });

  it("resolves current stored language instead of applying a stale queued StorageEvent newValue", async () => {
    storageMap.set(STORAGE_KEYS.LANGUAGE, "en");
    mockApiGet.mockResolvedValueOnce({
      themeMode: "dark",
      languageCode: "en",
      rowVersion: "rv-lang-1",
    });

    renderAppTree(<SyncProbe />);
    await act(async () => {
      await Promise.resolve();
    });

    // Simulate stale queued event carrying "ar" after current tab already wrote "en"
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: STORAGE_KEYS.LANGUAGE, newValue: "ar" }),
      );
    });

    expect(screen.getByTestId("probe-lang")).toHaveTextContent("en");
    expect(document.documentElement.getAttribute("dir")).toBe("ltr");
  });

  it("publishes retryUpdated.rowVersion on 409 conflict recovery in broadcast and query cache", async () => {
    vi.useFakeTimers();
    storageMap.set(STORAGE_KEYS.THEME, "dark");
    queryClient.setQueryData(["sovereign-account", "preferences"], {
      themeMode: "dark",
      languageCode: "en",
      rowVersion: "rv-old",
    });
    mockApiGet
      .mockResolvedValueOnce({ themeMode: "dark", languageCode: "en", rowVersion: "rv-old" })
      .mockResolvedValueOnce({ themeMode: "dark", languageCode: "en", rowVersion: "rv-A" });
    mockApiPut
      .mockRejectedValueOnce(Object.assign(new Error("conflict"), { status: 409 }))
      .mockResolvedValueOnce({ themeMode: "light", languageCode: "en", rowVersion: "rv-B" });

    const syncedEvents: Array<{ rowVersion?: string | null }> = [];
    const onSynced = (e: Event) => {
      const detail = (e as CustomEvent<{ preferences?: { rowVersion?: string | null } }>).detail;
      if (detail?.preferences) syncedEvents.push(detail.preferences);
    };
    window.addEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, onSynced);

    try {
      renderAppTree(<NxThemeSwitcher />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      await act(async () => {
        storageMap.set(STORAGE_KEYS.THEME, "light");
        window.dispatchEvent(
          new CustomEvent("settings-changed", {
            detail: { changedField: "theme", changedFields: ["theme"], source: "user" },
          }),
        );
        await vi.advanceTimersByTimeAsync(300);
      });

      const cached = queryClient.getQueryData<{ rowVersion?: string }>([
        "sovereign-account",
        "preferences",
      ]);
      expect(cached?.rowVersion).toBe("rv-B");
      expect(syncedEvents.at(-1)?.rowVersion).toBe("rv-B");
    } finally {
      window.removeEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, onSynced);
    }
  });

  it("does not cancel a pending chrome theme edit when an account-view full snapshot arrives with an older themeMode", async () => {
    vi.useFakeTimers();
    storageMap.set(STORAGE_KEYS.THEME, "dark");
    storageMap.set(
      STORAGE_KEYS.DASHBOARD_SETTINGS,
      JSON.stringify({ highContrast: false, interfaceDensity: "default", spacingSize: "default" }),
    );
    mockApiGet.mockResolvedValueOnce({
      themeMode: "dark",
      languageCode: "en",
      interfaceDensity: "default",
      highContrastEnabled: false,
      rowVersion: "rv-1",
    });
    mockApiPut.mockResolvedValueOnce({
      themeMode: "light",
      languageCode: "en",
      interfaceDensity: "compact",
      rowVersion: "rv-3",
    });

    renderAppTree(<SyncProbe />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    // User toggles chrome theme to light (pending debounce) and highContrast to true
    await act(async () => {
      storageMap.set(STORAGE_KEYS.THEME, "light");
      storageMap.set(
        STORAGE_KEYS.DASHBOARD_SETTINGS,
        JSON.stringify({ highContrast: true, spacingSize: "default" }),
      );
      window.dispatchEvent(
        new CustomEvent("settings-changed", {
          detail: {
            changedField: "theme",
            changedFields: ["theme", "highContrast"],
            source: "user",
          },
        }),
      );
    });

    // Concurrent account-view density save broadcasts full snapshot carrying OLD themeMode="dark" and highContrast=false
    await act(async () => {
      broadcastAccountPreferencesSynced({
        source: "account-view",
        preferences: {
          themeMode: "dark",
          languageCode: "en",
          interfaceDensity: "compact",
          highContrastEnabled: false,
          rowVersion: "rv-2",
        },
      });
    });

    // Cache must NOT revert pending highContrast edit
    const cachedSettings = JSON.parse(storageMap.get(STORAGE_KEYS.DASHBOARD_SETTINGS) ?? "{}");
    expect(cachedSettings.highContrast).toBe(true);

    // Debounce fires and persists BOTH newer local edits with fresh rv-2
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(mockApiPut).toHaveBeenCalledTimes(1);
    expect(mockApiPut).toHaveBeenCalledWith(
      "/v1/account/preferences",
      expect.objectContaining({
        themeMode: "light",
        highContrastEnabled: true,
        rowVersion: "rv-2",
      }),
      expect.any(AbortSignal),
    );
  });

  it("preserves fontSize='default' in scr_pref_font_size mirror without coercing to 'medium'", async () => {
    vi.useFakeTimers();
    storageMap.set(
      STORAGE_KEYS.DASHBOARD_SETTINGS,
      JSON.stringify({ fontSize: "medium", autoSave: true }),
    );
    mockApiGet.mockResolvedValueOnce({
      themeMode: "dark",
      languageCode: "en",
      fontSizeScale: "medium",
      rowVersion: "rv-fs-1",
    });

    function DefaultFontProbe() {
      const { updateSetting } = useSettings();
      return (
        <button
          type="button"
          data-testid="set-font-default"
          onClick={() => updateSetting("fontSize", "default")}
        >
          Default
        </button>
      );
    }

    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <SettingsProvider>
            <I18nProvider locales={[]} initialLanguage="en">
              <UserSettingsSyncProvider>
                <DefaultFontProbe />
              </UserSettingsSyncProvider>
            </I18nProvider>
          </SettingsProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("set-font-default"));
    });

    expect(storageMap.get(STORAGE_KEYS.PREF_FONT_SIZE)).toBe("default");
  });
});
