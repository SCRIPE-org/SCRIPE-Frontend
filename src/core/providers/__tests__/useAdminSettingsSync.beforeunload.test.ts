import { renderHook } from "@testing-library/react";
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
    sessionStorage.clear();
    broadcastTenantContext(null);
    useAppStore.setState({
      isAuthenticated: true,
      mustChangePassword: false,
      _hasHydrated: true,
    });
  });

  afterEach(() => {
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
  });
});
