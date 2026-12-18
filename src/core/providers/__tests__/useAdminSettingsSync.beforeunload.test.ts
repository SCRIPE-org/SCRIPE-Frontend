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
  mockApiGet: vi.fn().mockResolvedValue({ adminSettingsJson: null }),
  mockApiPut: vi.fn().mockResolvedValue(undefined),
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

  it("includes X-Request-Timestamp, X-Request-Nonce, and X-Tenant-Context on keepalive PUT", () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    global.fetch = fetchSpy as typeof fetch;

    broadcastTenantContext("tenant-ctx-42");

    renderHook(() => useAdminSettingsSync());

    localStorage.setItem(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify({ theme: "dark" }));
    window.dispatchEvent(
      new CustomEvent("settings-changed", { detail: { changedField: "theme" } }),
    );
    window.dispatchEvent(new Event("beforeunload"));

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("PUT");
    expect(init.keepalive).toBe(true);
    expect(init.credentials).toBe("include");

    const headers = init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers.Authorization).toBe("Bearer jwt-keepalive-token");
    expect(headers["X-Request-Timestamp"]).toMatch(/^\d{10,}$/);
    expect(headers["X-Request-Nonce"]).toBeTruthy();
    expect(headers["X-Tenant-Context"]).toBe("tenant-ctx-42");
  });

  it("preserves all changedFields from reset/import events during 409 conflict resolution", async () => {
    vi.useFakeTimers();
    mockApiPut
      .mockRejectedValueOnce(Object.assign(new Error("409 Conflict"), { status: 409 }))
      .mockResolvedValueOnce(undefined);
    mockApiGet.mockResolvedValue({
      adminSettingsJson: JSON.stringify({
        colorTheme: "rose",
        fontSize: "large",
        sidebarMode: "rail",
      }),
    });

    try {
      renderHook(() => useAdminSettingsSync());

      localStorage.setItem(
        STORAGE_KEYS.DASHBOARD_SETTINGS,
        JSON.stringify({ colorTheme: "lime", fontSize: "medium", sidebarMode: "rail" }),
      );
      window.dispatchEvent(
        new CustomEvent("settings-changed", {
          detail: {
            changedField: "colorTheme",
            changedFields: ["colorTheme", "fontSize"],
            source: "user",
          },
        }),
      );

      await vi.advanceTimersByTimeAsync(2100);

      expect(mockApiPut).toHaveBeenCalledTimes(2);
      const secondPutArg = mockApiPut.mock.calls[1]?.[1] as
        | { adminSettingsJson?: string }
        | undefined;
      expect(secondPutArg?.adminSettingsJson).toBeDefined();
      const mergedBody = JSON.parse(secondPutArg?.adminSettingsJson ?? "{}") as Record<
        string,
        unknown
      >;
      expect(mergedBody.colorTheme).toBe("lime");
      expect(mergedBody.fontSize).toBe("medium");
      expect(mergedBody.sidebarMode).toBe("rail");
    } finally {
      vi.useRealTimers();
    }
  });
});
