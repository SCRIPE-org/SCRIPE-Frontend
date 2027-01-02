import { AxiosError, AxiosHeaders, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  recordRefreshFailure,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";
import { classifyAuthSessionFailure } from "@core/auth/auth-failure-classifier";
import { secureTokenService } from "@core/common/secure-token-service";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { SessionReplay } from "@core/services/api/session-replay";
import {
  registerTenantContextBroadcaster,
  resetTenantContextBusForTests,
  subscribeTenantContextRejected,
} from "@core/services/tenant-context-reset";
import { useAppStore } from "@core/store/useAppStore";
import { refreshAuthSession } from "../refreshAuthSession";
import { RefreshCleanupMarkers } from "../RefreshCleanupMarkers";
import type { IAuthService } from "../../../domain/interfaces/IAuthService";

describe("tenant_context_rejected recovery in refreshAuthSession and SessionReplay", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.mocked(window.localStorage.getItem).mockImplementation((key) => store.get(key) ?? null);
    vi.mocked(window.localStorage.setItem).mockImplementation((key, value) => {
      store.set(key, String(value));
    });
    vi.mocked(window.localStorage.removeItem).mockImplementation((key) => {
      store.delete(key);
    });
    vi.mocked(window.localStorage.clear).mockImplementation(() => {
      store.clear();
    });
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetSessionRefreshCoordinator();
    resetTenantContextBusForTests();
    secureTokenService.clearTokens();
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: null, username: "admin" } as never,
    });
    window.localStorage.setItem(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({ state: { isAuthenticated: true } }),
    );
    window.sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "tenant-stale", name: "Stale" }),
    );
  });

  afterEach(() => {
    resetSessionRefreshCoordinator();
    resetTenantContextBusForTests();
    secureTokenService.clearTokens();
    vi.mocked(window.localStorage.getItem).mockReset();
    vi.mocked(window.localStorage.setItem).mockReset();
    vi.mocked(window.localStorage.removeItem).mockReset();
    vi.mocked(window.localStorage.clear).mockReset();
  });

  it("refreshAuthSession notifies tenant context reset without clearing localStorage on TENANT_CONTEXT_FORBIDDEN", async () => {
    const broadcaster = vi.fn();
    const rejectedListener = vi.fn();
    registerTenantContextBroadcaster(broadcaster);
    subscribeTenantContextRejected(rejectedListener);

    const err = Object.assign(new Error("Tenant context forbidden"), {
      status: 403,
      code: "TENANT_CONTEXT_FORBIDDEN",
    });
    const service = {
      refreshToken: vi.fn().mockRejectedValue(err),
    } as unknown as IAuthService;
    const markers = new RefreshCleanupMarkers();

    const result = await refreshAuthSession(service, markers);

    expect(result.kind).toBe("err");
    expect(broadcaster).toHaveBeenCalledWith(null);
    expect(rejectedListener).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.APP_STORE)).not.toBeNull();
  });

  it("SessionReplay resets tenant context and skips onUnauthorized when refresh fails with tenant_context_rejected", async () => {
    const broadcaster = vi.fn();
    const rejectedListener = vi.fn();
    registerTenantContextBroadcaster(broadcaster);
    subscribeTenantContextRejected(rejectedListener);

    const replay = new SessionReplay();
    const onUnauthorized = vi.fn();
    const client = vi.fn() as unknown as AxiosInstance;
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    const initial401 = new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config);

    // Case 1: refresh returns null after recording tenant_context_rejected
    const contextErr = Object.assign(new Error("Out of scope"), {
      status: 403,
      code: "TENANT_CONTEXT_OUT_OF_SCOPE",
    });
    recordRefreshFailure(classifyAuthSessionFailure(contextErr), contextErr);
    await expect(
      replay.retry(initial401, config, client, async () => null, onUnauthorized),
    ).rejects.toThrow("Out of scope");
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(broadcaster).toHaveBeenCalledWith(null);
    expect(rejectedListener).toHaveBeenCalledTimes(1);

    // Case 2: refresh rejects directly with TENANT_CONTEXT_AUTH_METHOD_FORBIDDEN
    resetSessionRefreshCoordinator();
    window.sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "tenant-stale-2", name: "Stale 2" }),
    );
    const threwErr = Object.assign(new Error("Auth method forbidden"), {
      status: 403,
      code: "TENANT_CONTEXT_AUTH_METHOD_FORBIDDEN",
    });
    await expect(
      replay.retry(
        initial401,
        { headers: new AxiosHeaders() } as InternalAxiosRequestConfig,
        client,
        async () => {
          throw threwErr;
        },
        onUnauthorized,
      ),
    ).rejects.toThrow("Auth method forbidden");
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(rejectedListener).toHaveBeenCalledTimes(2);
    expect(window.sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
  });
});
