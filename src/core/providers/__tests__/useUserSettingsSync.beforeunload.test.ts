import { act, cleanup, renderHook } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { runContextTransitionCleanupCallbacks } from "@core/common/session-cleanup-registry";
import { broadcastTenantContext } from "@core/services/api-factory";

const mockGetAccessToken = vi.hoisted(() => vi.fn());

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => true,
    getAccessToken: mockGetAccessToken,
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

import { useUserSettingsSync } from "../useUserSettingsSync";

describe("useUserSettingsSync beforeunload keepalive headers (BUG-03)", () => {
  const originalFetch = global.fetch;
  const originalLocalGetItem = window.localStorage.getItem;
  const originalLocalSetItem = window.localStorage.setItem;
  const storageMap = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAccessToken.mockReturnValue("jwt-keepalive-token");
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
      principalType: "user",
      mustChangePassword: false,
      requireMfaEnrollment: false,
      isAuthTransitioning: false,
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

    renderHook(() => useUserSettingsSync());

    localStorage.setItem(STORAGE_KEYS.THEME, "dark");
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
    expect("userSettingsJson" in parsedBody).toBe(false);

    const headers = init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers.Authorization).toBe("Bearer jwt-keepalive-token");
    expect(headers["X-Request-Timestamp"]).toMatch(/^\d{10,}$/);
    expect(headers["X-Request-Nonce"]).toBeTruthy();
    expect(headers["X-Tenant-Context"]).toBe("tenant-ctx-42");
  });

  it.each([
    ["impersonation", () => sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true")],
    ["tenant switch", () => broadcastTenantContext("tenant-other")],
    [
      "principal switch",
      () =>
        useAppStore.getState().setUser({ id: "user-other", tenantId: "tenant-ctx-42" } as never),
    ],
  ])(
    "drops a pending edit before keepalive and debounce on %s",
    async (_boundary, switchContext) => {
      vi.useFakeTimers();
      const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
      global.fetch = fetchSpy as typeof fetch;
      broadcastTenantContext("tenant-ctx-42");

      try {
        renderHook(() => useUserSettingsSync());
        await act(() => vi.advanceTimersByTimeAsync(0));
        storageMap.set(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify({ highContrast: true }));
        window.dispatchEvent(
          new CustomEvent("settings-changed", { detail: { changedField: "highContrast" } }),
        );

        act(() => {
          switchContext();
          window.dispatchEvent(new Event("beforeunload"));
        });
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(storageMap.has(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBe(false);
        await act(() => vi.advanceTimersByTimeAsync(2100));
        expect(mockApiPut).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it("stages a pending edit for the same principal and tenant when the token expires", () => {
    broadcastTenantContext("tenant-ctx-42");
    renderHook(() => useUserSettingsSync());
    storageMap.set(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify({ highContrast: true }));
    window.dispatchEvent(
      new CustomEvent("settings-changed", { detail: { changedField: "highContrast" } }),
    );
    mockGetAccessToken.mockReturnValueOnce(null);
    window.dispatchEvent(new Event("beforeunload"));

    expect(JSON.parse(storageMap.get(STORAGE_KEYS.PENDING_SETTINGS_FLUSH) ?? "{}")).toMatchObject({
      principalId: "user-1",
      tenantId: "tenant-ctx-42",
      preferences: { highContrastEnabled: true },
    });
  });

  it("does not retry a pending 409 after the active tenant changes", async () => {
    vi.useFakeTimers();
    let resolveRetryLookup!: (value: { rowVersion: string }) => void;
    mockApiGet.mockResolvedValueOnce({ rowVersion: "rv-original" }).mockImplementationOnce(
      () =>
        new Promise<{ rowVersion: string }>((resolve) => {
          resolveRetryLookup = resolve;
        }),
    );
    mockApiPut.mockRejectedValueOnce(Object.assign(new Error("409"), { status: 409 }));
    broadcastTenantContext("tenant-ctx-42");

    try {
      renderHook(() => useUserSettingsSync());
      await act(() => vi.advanceTimersByTimeAsync(0));
      storageMap.set(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify({ highContrast: true }));
      window.dispatchEvent(
        new CustomEvent("settings-changed", { detail: { changedField: "highContrast" } }),
      );
      await act(() => vi.advanceTimersByTimeAsync(2100));
      expect(mockApiPut).toHaveBeenCalledTimes(1);

      broadcastTenantContext("tenant-other");
      resolveRetryLookup({ rowVersion: "rv-stale" });
      await act(() => vi.advanceTimersByTimeAsync(0));

      expect(mockApiPut).toHaveBeenCalledTimes(1);
      expect(storageMap.has(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("aborts a deferred write when the principal changes and never re-stages it for the new principal", async () => {
    broadcastTenantContext("tenant-ctx-42");
    storageMap.set(
      STORAGE_KEYS.PENDING_SETTINGS_FLUSH,
      JSON.stringify({
        __scripeDeferredFlushV2: true,
        principalType: "user",
        principalId: "user-1",
        tenantId: "tenant-ctx-42",
        preferences: { highContrastEnabled: true, rowVersion: "rv-pending" },
        savedAt: Date.now(),
      }),
    );
    let rejectPendingPut!: (error: Error) => void;
    mockApiPut.mockImplementationOnce(
      () =>
        new Promise<never>((_resolve, reject) => {
          rejectPendingPut = reject;
        }),
    );

    renderHook(() => useUserSettingsSync());
    await vi.waitFor(() => expect(mockApiPut).toHaveBeenCalledTimes(1));
    const signal = mockApiPut.mock.calls[0]?.[2] as AbortSignal;
    expect(signal.aborted).toBe(false);

    await act(async () => {
      useAppStore.getState().setUser({ id: "user-other", tenantId: "tenant-ctx-42" } as never);
      rejectPendingPut(new Error("request interrupted"));
    });

    expect(signal.aborted).toBe(true);
    expect(mockApiPut).toHaveBeenCalledTimes(1);
    expect(storageMap.has(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBe(false);
  });

  it("aborts a deferred write when the principal family changes with the same ID and tenant", async () => {
    broadcastTenantContext("tenant-ctx-42");
    storageMap.set(
      STORAGE_KEYS.PENDING_SETTINGS_FLUSH,
      JSON.stringify({
        __scripeDeferredFlushV2: true,
        principalType: "user",
        principalId: "user-1",
        tenantId: "tenant-ctx-42",
        preferences: { highContrastEnabled: true, rowVersion: "rv-pending" },
        savedAt: Date.now(),
      }),
    );
    let rejectPendingPut!: (error: Error) => void;
    mockApiPut.mockImplementationOnce(
      () =>
        new Promise<never>((_resolve, reject) => {
          rejectPendingPut = reject;
        }),
    );

    renderHook(() => useUserSettingsSync());
    await vi.waitFor(() => expect(mockApiPut).toHaveBeenCalledTimes(1));
    const signal = mockApiPut.mock.calls[0]?.[2] as AbortSignal;

    await act(async () => {
      useAppStore.setState({
        principalType: "customer_account",
        user: { id: "user-1", username: "u1", tenantId: "tenant-ctx-42" } as never,
      });
      rejectPendingPut(new Error("request interrupted"));
    });

    expect(signal.aborted).toBe(true);
    expect(mockApiPut).toHaveBeenCalledTimes(1);
    expect(storageMap.has(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBe(false);
  });

  it("loads impersonated preferences without replaying a deferred edit", async () => {
    sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true");
    const envelope = JSON.stringify({
      __scripeDeferredFlushV2: true,
      principalType: "user",
      principalId: "user-1",
      tenantId: "tenant-ctx-42",
      preferences: { highContrastEnabled: true, rowVersion: "rv-pending" },
      savedAt: Date.now(),
    });
    storageMap.set(STORAGE_KEYS.PENDING_SETTINGS_FLUSH, envelope);

    const { result } = renderHook(() => useUserSettingsSync());
    await vi.waitFor(() => expect(result.current.isSettingsReady).toBe(true));

    expect(mockApiGet).toHaveBeenCalledWith(
      "/v1/account/preferences",
      undefined,
      expect.any(AbortSignal),
    );
    expect(mockApiPut).not.toHaveBeenCalled();
    expect(storageMap.get(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBe(envelope);
  });

  it("does not load or save account preferences under a customer account principal", async () => {
    vi.useFakeTimers();
    useAppStore.setState({ principalType: "customer_account" });
    try {
      const { result } = renderHook(() => useUserSettingsSync());

      await act(() => vi.advanceTimersByTimeAsync(2100));
      storageMap.set(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify({ highContrast: true }));
      window.dispatchEvent(
        new CustomEvent("settings-changed", {
          detail: { changedField: "highContrast", source: "user" },
        }),
      );
      await act(() => vi.advanceTimersByTimeAsync(2100));

      expect(mockApiGet).not.toHaveBeenCalled();
      expect(mockApiPut).not.toHaveBeenCalled();
      expect(result.current.isSettingsReady).toBe(true);
      expect(result.current.isTransitioning).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps settings pending for an authenticated session with no principal family", async () => {
    vi.useFakeTimers();
    useAppStore.setState({ principalType: null });
    try {
      const { result } = renderHook(() => useUserSettingsSync());

      await act(() => vi.advanceTimersByTimeAsync(2100));

      expect(mockApiGet).not.toHaveBeenCalled();
      expect(mockApiPut).not.toHaveBeenCalled();
      expect(result.current.isSettingsReady).toBe(false);
      expect(result.current.isTransitioning).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("restarts initial hydration after context cleanup even when principal and tenant stay the same", async () => {
    mockApiGet.mockImplementationOnce(() => new Promise<never>(() => {}));
    const { result } = renderHook(() => useUserSettingsSync());
    await vi.waitFor(() => expect(mockApiGet).toHaveBeenCalledTimes(1));
    const firstSignal = mockApiGet.mock.calls[0]?.[2] as AbortSignal;
    expect(result.current.isSettingsReady).toBe(false);

    act(() => runContextTransitionCleanupCallbacks({ sweepPreferences: false }));

    await vi.waitFor(() => expect(result.current.isSettingsReady).toBe(true));
    expect(firstSignal.aborted).toBe(true);
    expect(mockApiGet).toHaveBeenCalledTimes(2);
  });

  it("preserves all changed personal fields and fresh RowVersion during 409 conflict resolution without sending userSettingsJson", async () => {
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
      renderHook(() => useUserSettingsSync());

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
      expect("userSettingsJson" in (secondPutArg ?? {})).toBe(false);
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

    renderHook(() => useUserSettingsSync());
    await vi.waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(
        "/v1/account/preferences",
        undefined,
        expect.any(AbortSignal),
      );
    });

    expect(localStorage.getItem(STORAGE_KEYS.PREF_THEME)).toBe("light");
    expect(localStorage.getItem(STORAGE_KEYS.PREF_LANG)).toBe("en");
    expect(localStorage.getItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED)).toBe("false");
    // Personal owners DO hydrate from /account/preferences
    expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe("dark");
    expect(localStorage.getItem(STORAGE_KEYS.LANGUAGE)).toBe("ar");
    expect(useAppStore.getState().sidebarOpen).toBe(false);
    const hydratedCache = JSON.parse(storageMap.get(STORAGE_KEYS.DASHBOARD_SETTINGS) ?? "{}");
    expect(hydratedCache._awaitingInitialTenantVersion).toBe(true);
    expect(hydratedCache._basedOnVersion).toBe(0);
  });

  it("stamps _basedOnVersion from existing tenant _settingsVersion when branding arrives before preferences", async () => {
    storageMap.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({ _settingsVersion: 5, _allowUserOverride: true }),
    );
    mockApiGet.mockResolvedValueOnce({
      fontSizeScale: "large",
      rowVersion: "rv-v5",
    });

    renderHook(() => useUserSettingsSync());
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
        __scripeDeferredFlushV2: true,
        principalType: "user",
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

    renderHook(() => useUserSettingsSync());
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
        __scripeDeferredFlushV2: true,
        principalType: "user",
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

    renderHook(() => useUserSettingsSync());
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
      renderHook(() => useUserSettingsSync());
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

  it("omits home tenantCode when staging under a child drill-down context and discards it back in home", async () => {
    vi.useFakeTimers();
    const { broadcastTenantContext } = await import("@core/services/api-factory");
    const { stageDeferredUserSettingsFlush, consumeDeferredUserSettingsFlush } = await import(
      "../user-settings-deferred-flush"
    );

    try {
      // Principal belongs to HOME, actively drilled down into CHILD
      useAppStore.setState({
        isAuthenticated: true,
        principalType: "user",
        user: {
          id: "enc-home-user-1",
          username: "seif",
          tenantId: "enc-home-tenant-1",
          tenantCode: "HOME",
        } as unknown as ReturnType<typeof useAppStore.getState>["user"],
        tenantCode: "HOME",
      });
      broadcastTenantContext("enc-child-tenant-9");

      expect(stageDeferredUserSettingsFlush({ themeMode: "light" })).toBe(true);
      const rawChildEnvelope = JSON.parse(
        storageMap.get(STORAGE_KEYS.PENDING_SETTINGS_FLUSH) ?? "{}",
      );
      expect(rawChildEnvelope.tenantId).toBe("enc-child-tenant-9");
      expect(rawChildEnvelope.tenantCode).toBeUndefined();

      // Returning to HOME (no drill-down context) must discard the CHILD envelope
      broadcastTenantContext(null);
      useAppStore.setState({
        user: {
          id: "enc-home-user-rotated",
          username: "seif",
          tenantId: "enc-home-tenant-rotated",
          tenantCode: "HOME",
        } as unknown as ReturnType<typeof useAppStore.getState>["user"],
        tenantCode: "HOME",
      });
      expect(consumeDeferredUserSettingsFlush()).toBeNull();

      // Same-tenant AES-GCM ciphertext rotation still matches via tenantCode
      expect(stageDeferredUserSettingsFlush({ themeMode: "light" })).toBe(true);
      const rawHomeEnvelope = JSON.parse(
        storageMap.get(STORAGE_KEYS.PENDING_SETTINGS_FLUSH) ?? "{}",
      );
      expect(rawHomeEnvelope.tenantCode).toBe("HOME");
      useAppStore.setState({
        user: {
          id: "enc-home-user-rotated-2",
          username: "seif",
          tenantId: "enc-home-tenant-rotated-2",
          tenantCode: "HOME",
        } as unknown as ReturnType<typeof useAppStore.getState>["user"],
        tenantCode: "HOME",
      });
      expect(consumeDeferredUserSettingsFlush()).toEqual({ themeMode: "light" });
    } finally {
      broadcastTenantContext(null);
      vi.useRealTimers();
    }
  });
});
