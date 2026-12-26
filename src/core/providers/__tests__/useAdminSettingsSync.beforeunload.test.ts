import { cleanup, renderHook } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { broadcastTenantContext } from "@core/services/api-factory";

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => true,
    getAccessToken: () => "jwt-keepalive-token",
    subscribe: () => () => {},
  },
}));

const { mockApiGet, mockApiPut } = vi.hoisted(() => ({
  mockApiGet: vi.fn().mockResolvedValue({
    themeMode: "light",
    languageCode: "en",
    highContrastEnabled: false,
    reducedMotionEnabled: false,
    fontSizeScale: "medium",
    interfaceDensity: "default",
    sidebarCollapsedByDefault: false,
    rowVersion: "rv-init",
  }),
  mockApiPut: vi.fn().mockResolvedValue({ rowVersion: "rv-next" }),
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

import { useAdminSettingsSync } from "../useAdminSettingsSync";

describe("useAdminSettingsSync beforeunload keepalive headers (BUG-03)", () => {
  const originalFetch = global.fetch;
  const originalLocalGetItem = window.localStorage.getItem;
  const originalLocalSetItem = window.localStorage.setItem;
  const storageMap = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    storageMap.clear();
    Object.defineProperty(window.localStorage, "getItem", {
      configurable: true,
      value: vi.fn((key: string) => storageMap.get(key) ?? null),
    });
    Object.defineProperty(window.localStorage, "setItem", {
      configurable: true,
      value: vi.fn((key: string, val: string) => {
        storageMap.set(key, val);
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
    useAppStore.setState({
      isAuthenticated: true,
      mustChangePassword: false,
      _hasHydrated: true,
      sidebarOpen: true,
      user: { id: "user-1", username: "u1", tenantId: "tenant-ctx-42" } as never,
    });
  });

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
    Object.defineProperty(window.localStorage, "getItem", {
      configurable: true,
      value: originalLocalGetItem,
    });
    Object.defineProperty(window.localStorage, "setItem", {
      configurable: true,
      value: originalLocalSetItem,
    });
    broadcastTenantContext(null);
  });

  it("includes X-Request-Timestamp, X-Request-Nonce, and X-Tenant-Context on keepalive PUT to /v1/account/preferences", () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    global.fetch = fetchSpy as typeof fetch;

    broadcastTenantContext("tenant-ctx-42");

    renderHook(() => useAdminSettingsSync());

    localStorage.setItem("theme", "dark");
    localStorage.setItem(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify({ theme: "dark" }));
    window.dispatchEvent(
      new CustomEvent("settings-changed", { detail: { changedField: "theme" } }),
    );
    window.dispatchEvent(new Event("beforeunload"));

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/v1/account/preferences");
    expect(init.method).toBe("PUT");
    expect(init.keepalive).toBe(true);
    expect(init.credentials).toBe("include");
    const parsedBody = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(parsedBody.themeMode).toBe("dark");
    expect("adminSettingsJson" in parsedBody).toBe(false);

    const headers = init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers.Authorization).toBe("Bearer jwt-keepalive-token");
    expect(headers["X-Request-Timestamp"]).toMatch(/^\d{10,}$/);
    expect(headers["X-Request-Nonce"]).toBeTruthy();
    expect(headers["X-Tenant-Context"]).toBe("tenant-ctx-42");
  });

  it("preserves all changed personal fields and fresh RowVersion during 409 conflict resolution without sending adminSettingsJson", async () => {
    vi.useFakeTimers();
    mockApiPut
      .mockRejectedValueOnce(Object.assign(new Error("409 Conflict"), { status: 409 }))
      .mockResolvedValueOnce({ rowVersion: "rv-resolved" });
    mockApiGet.mockResolvedValue({
      fontSizeScale: "large",
      interfaceDensity: "comfortable",
      sidebarCollapsedByDefault: true,
      rowVersion: "rv-server-fresh",
    });

    try {
      renderHook(() => useAdminSettingsSync());

      localStorage.setItem(
        STORAGE_KEYS.DASHBOARD_SETTINGS,
        JSON.stringify({
          fontSize: "medium",
          spacingSize: "compact",
          colorTheme: "lime",
        }),
      );
      localStorage.setItem("app-storage", JSON.stringify({ state: { sidebarOpen: false } }));
      window.dispatchEvent(
        new CustomEvent("settings-changed", {
          detail: {
            changedField: "fontSize",
            changedFields: ["fontSize", "spacingSize", "sidebarCollapsedByDefault", "colorTheme"],
            source: "user",
          },
        }),
      );

      await vi.advanceTimersByTimeAsync(2100);

      expect(mockApiPut).toHaveBeenCalledTimes(2);
      expect(mockApiPut.mock.calls[0]?.[0]).toBe("/v1/account/preferences");
      const secondPutArg = mockApiPut.mock.calls[1]?.[1] as Record<string, unknown> | undefined;
      expect(secondPutArg).toBeDefined();
      expect("adminSettingsJson" in (secondPutArg ?? {})).toBe(false);
      expect("colorTheme" in (secondPutArg ?? {})).toBe(false);
      expect(secondPutArg?.fontSizeScale).toBe("medium");
      expect(secondPutArg?.interfaceDensity).toBe("compact");
      expect(secondPutArg?.sidebarCollapsedByDefault).toBe(true);
      expect(secondPutArg?.rowVersion).toBe("rv-server-fresh");
    } finally {
      vi.useRealTimers();
    }
  });

  it("never clobbers Layer-3 tenant-default scr_pref_* keys when hydrating personal preferences", async () => {
    localStorage.setItem(STORAGE_KEYS.PREF_THEME, "light");
    localStorage.setItem(STORAGE_KEYS.PREF_LANG, "en");
    localStorage.setItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED, "false");
    mockApiGet.mockResolvedValue({
      themeMode: "dark",
      languageCode: "ar",
      sidebarCollapsedByDefault: true,
      fontSizeScale: "large",
      rowVersion: "rv-personal-1",
    });

    renderHook(() => useAdminSettingsSync());
    await vi.waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith("/v1/account/preferences");
    });

    expect(localStorage.getItem(STORAGE_KEYS.PREF_THEME)).toBe("light");
    expect(localStorage.getItem(STORAGE_KEYS.PREF_LANG)).toBe("en");
    expect(localStorage.getItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED)).toBe("false");
    // Personal owners DO hydrate from /account/preferences
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(localStorage.getItem(STORAGE_KEYS.LANGUAGE)).toBe("ar");
    expect(useAppStore.getState().sidebarOpen).toBe(false);
    const hydratedCache = JSON.parse(storageMap.get(STORAGE_KEYS.DASHBOARD_SETTINGS) ?? "{}");
    expect(hydratedCache._awaitingInitialTenantVersion).toBe(true);
    expect(hydratedCache._basedOnVersion).toBe(0);
  });

  it("stamps _basedOnVersion from existing tenant _settingsVersion when branding arrives before preferences", async () => {
    storageMap.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({ _settingsVersion: 5, _allowAdminOverride: true }),
    );
    mockApiGet.mockResolvedValueOnce({
      fontSizeScale: "large",
      rowVersion: "rv-v5",
    });

    renderHook(() => useAdminSettingsSync());
    await vi.waitFor(() => {
      const cached = JSON.parse(storageMap.get(STORAGE_KEYS.DASHBOARD_SETTINGS) ?? "{}");
      expect(cached.fontSize).toBe("large");
      expect(cached._basedOnVersion).toBe(5);
      expect(cached._awaitingInitialTenantVersion).toBeUndefined();
    });
  });

  it("retries deferred flush once on 409 conflict with fresh rowVersion and re-stages on double failure", async () => {
    broadcastTenantContext("tenant-ctx-42");
    storageMap.set(
      STORAGE_KEYS.PENDING_SETTINGS_FLUSH,
      JSON.stringify({
        __scripeDeferredFlushV1: true,
        principalId: "user-1",
        tenantId: "tenant-ctx-42",
        preferences: { highContrastEnabled: true, rowVersion: "rv-stale" },
        savedAt: Date.now(),
      }),
    );

    mockApiPut
      .mockRejectedValueOnce(Object.assign(new Error("409"), { status: 409 }))
      .mockResolvedValueOnce({ rowVersion: "rv-retried-ok" });
    mockApiGet
      .mockResolvedValueOnce({ rowVersion: "rv-fresh", highContrastEnabled: false })
      .mockResolvedValueOnce({ rowVersion: "rv-retried-ok", highContrastEnabled: true });

    renderHook(() => useAdminSettingsSync());
    await vi.waitFor(() => {
      expect(mockApiPut).toHaveBeenCalledTimes(2);
    });
    expect(mockApiPut.mock.calls[1]?.[1]).toEqual({
      highContrastEnabled: true,
      rowVersion: "rv-fresh",
    });
    expect(storageMap.get(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBeUndefined();

    // Double failure: re-stage envelope and preserve unsaved replay field against GET overwrite
    vi.clearAllMocks();
    storageMap.set(
      STORAGE_KEYS.DASHBOARD_SETTINGS,
      JSON.stringify({ highContrast: true, _basedOnVersion: 0 }),
    );
    storageMap.set(
      STORAGE_KEYS.PENDING_SETTINGS_FLUSH,
      JSON.stringify({
        __scripeDeferredFlushV1: true,
        principalId: "user-1",
        tenantId: "tenant-ctx-42",
        preferences: { highContrastEnabled: true, rowVersion: "rv-stale-2" },
        savedAt: Date.now(),
      }),
    );
    mockApiPut
      .mockRejectedValueOnce(Object.assign(new Error("409"), { status: 409 }))
      .mockRejectedValueOnce(new Error("503"));
    mockApiGet
      .mockResolvedValueOnce({ rowVersion: "rv-fresh-2", highContrastEnabled: false })
      .mockResolvedValueOnce({ rowVersion: "rv-fresh-2", highContrastEnabled: false });

    renderHook(() => useAdminSettingsSync());
    await vi.waitFor(() => {
      expect(mockApiPut).toHaveBeenCalledTimes(2);
      expect(storageMap.get(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBeDefined();
    });
    const preserved = JSON.parse(storageMap.get(STORAGE_KEYS.DASHBOARD_SETTINGS) ?? "{}");
    expect(preserved.highContrast).toBe(true);
  });

  it("tracks per-field mutation generations so edits made during an in-flight PUT are never cleared", async () => {
    vi.useFakeTimers();
    mockApiGet.mockResolvedValue({ rowVersion: "rv-0" });
    let resolveFirstPut!: (value: { rowVersion: string }) => void;
    const firstPutPromise = new Promise<{ rowVersion: string }>((resolve) => {
      resolveFirstPut = resolve;
    });
    mockApiPut.mockReturnValueOnce(firstPutPromise).mockResolvedValueOnce({ rowVersion: "rv-2" });

    try {
      renderHook(() => useAdminSettingsSync());
      await vi.advanceTimersByTimeAsync(0);
      storageMap.set(
        STORAGE_KEYS.DASHBOARD_SETTINGS,
        JSON.stringify({ highContrast: true, reducedMotion: false, fontSize: "medium" }),
      );

      // 1. highContrast PUT starts
      window.dispatchEvent(
        new CustomEvent("settings-changed", {
          detail: { changedField: "highContrast", changedFields: ["highContrast"], source: "user" },
        }),
      );
      await vi.advanceTimersByTimeAsync(2100);
      expect(mockApiPut).toHaveBeenCalledTimes(1);
      expect(mockApiPut.mock.calls[0]?.[1]).toMatchObject({ highContrastEnabled: true });

      // 2. While PUT #1 is still in-flight, user changes reducedMotion
      storageMap.set(
        STORAGE_KEYS.DASHBOARD_SETTINGS,
        JSON.stringify({ highContrast: true, reducedMotion: true, fontSize: "medium" }),
      );
      window.dispatchEvent(
        new CustomEvent("settings-changed", {
          detail: {
            changedField: "reducedMotion",
            changedFields: ["reducedMotion"],
            source: "user",
          },
        }),
      );

      // 3. PUT #1 resolves — MUST NOT clear reducedMotion tracking
      resolveFirstPut({ rowVersion: "rv-1" });
      await vi.advanceTimersByTimeAsync(0);

      // 4. Before PUT #2 debounce fires, user changes fontSize -> PUT #2 sends BOTH reducedMotion & fontSize
      storageMap.set(
        STORAGE_KEYS.DASHBOARD_SETTINGS,
        JSON.stringify({ highContrast: true, reducedMotion: true, fontSize: "large" }),
      );
      window.dispatchEvent(
        new CustomEvent("settings-changed", {
          detail: { changedField: "fontSize", changedFields: ["fontSize"], source: "user" },
        }),
      );
      await vi.advanceTimersByTimeAsync(2100);

      expect(mockApiPut).toHaveBeenCalledTimes(2);
      expect(mockApiPut.mock.calls[1]?.[1]).toMatchObject({
        reducedMotionEnabled: true,
        fontSizeScale: "large",
        rowVersion: "rv-1",
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
