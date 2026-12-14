/**
 * Integration tests verifying AuthRepository + ApiService shared single-flight
 * refresh coordination, non-destructive transient 429/5xx handling, and terminal 401 purge.
 */
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosInstance } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TransientSessionRefreshError } from "@core/auth/auth-failure-classifier";
import {
  isLastRefreshFailureTransient,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";
import { authBroadcast } from "@core/common/broadcast-auth";
import { secureTokenService } from "@core/common/secure-token-service";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { ApiService } from "@core/services/api.service";
import { useAppStore } from "@core/store/useAppStore";
import { AuthRepository } from "../AuthRepository";
import { LoginResponseModel } from "../../models/AuthModel";
import type { IAuthService } from "../../../domain/interfaces/IAuthService";

const VALID_ROTATED_JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1LTEiLCJleHAiOjQxMDI0NDQ4MDB9.sig";
const VALID_INITIAL_JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1LTEiLCJleHAiOjE5MDAwMDAwMDB9.old";

const originalStorageDescriptor = Object.getOwnPropertyDescriptor(window, "localStorage");

function installMemoryLocalStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      get length() {
        return store.size;
      },
      clear: vi.fn(() => store.clear()),
      getItem: vi.fn((key: string) => (store.has(key) ? store.get(key)! : null)),
      key: vi.fn((index: number) => Array.from(store.keys())[index] ?? null),
      removeItem: vi.fn((key: string) => {
        store.delete(key);
      }),
      setItem: vi.fn((key: string, value: string) => {
        store.set(key, String(value));
      }),
    },
  });
  return store;
}

function makeAuthService(refreshMock: ReturnType<typeof vi.fn>): IAuthService {
  return { refreshToken: refreshMock } as unknown as IAuthService;
}

function make401Adapter(fn: (attempt: number, headers: unknown) => Promise<unknown>): AxiosAdapter {
  let calls = 0;
  return async (config) => {
    calls += 1;
    return fn(calls, config.headers) as never;
  };
}

describe("AuthRepository & ApiService refresh coordination", () => {
  let storageMap: Map<string, string>;

  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    storageMap = installMemoryLocalStorage();
    resetSessionRefreshCoordinator();
    secureTokenService.clearTokens();
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);

    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    storageMap.set(
      STORAGE_KEYS.NAV_STORE,
      JSON.stringify({ state: { activeWorkspaceKey: "crm" } }),
    );
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "u-1", tenantId: "t-1", username: "admin" } as never,
    });
  });

  afterEach(() => {
    resetSessionRefreshCoordinator();
    secureTokenService.clearTokens();
    vi.restoreAllMocks();
    if (originalStorageDescriptor) {
      Object.defineProperty(window, "localStorage", originalStorageDescriptor);
    }
  });

  it("coalesces concurrent RouteGuard AuthRepository + ApiService 401 refresh calls into one network flight", async () => {
    let resolveService!: (model: LoginResponseModel) => void;
    const serviceRefresh = vi.fn(
      () => new Promise<LoginResponseModel>((resolve) => (resolveService = resolve)),
    );
    const repo = new AuthRepository(makeAuthService(serviceRefresh));
    const api = new ApiService("/api");
    const logoutSpy = vi.fn();

    api.setLogoutHandler(logoutSpy);
    api.setRefreshHandler(async () => {
      const res = await repo.refreshToken();
      if (res.kind === "ok") return secureTokenService.getAccessToken();
      repo.clearTokens();
      return null;
    });

    const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
    instance.defaults.adapter = make401Adapter(async (attempt) => {
      if (attempt === 1) {
        const cfg = { url: "/v1/leads", headers: new AxiosHeaders() };
        throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config: cfg as never,
          data: { message: "Expired access token" },
        });
      }
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config: {} };
    });

    const pGuard = repo.refreshToken();
    const pApi = api.get<{ ok: boolean }>("/v1/leads");

    await vi.waitFor(() => expect(serviceRefresh).toHaveBeenCalledTimes(1));
    resolveService(LoginResponseModel.fromJson({ success: true, accessToken: VALID_ROTATED_JWT }));

    const [guardResult, apiResult] = await Promise.all([pGuard, pApi]);
    expect(guardResult.kind).toBe("ok");
    expect(apiResult).toEqual({ ok: true });
    expect(serviceRefresh).toHaveBeenCalledTimes(1);
    expect(logoutSpy).not.toHaveBeenCalled();
  });

  it("preserves localStorage and avoids logout on transient 429/503/network refresh errors even after DI clearTokens()", async () => {
    for (const rawError of [
      Object.assign(new Error("Rate limited"), {
        status: 429,
        response: { status: 429, headers: { "retry-after": "5" } },
      }),
      Object.assign(new Error("Upstream busy"), { status: 503 }),
      Object.assign(new Error("Network offline"), { code: "ERR_NETWORK" }),
    ]) {
      resetSessionRefreshCoordinator();
      storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
      storageMap.set(
        STORAGE_KEYS.NAV_STORE,
        JSON.stringify({ state: { activeWorkspaceKey: "crm" } }),
      );
      secureTokenService.setAccessToken(VALID_INITIAL_JWT);

      const serviceRefresh = vi.fn().mockRejectedValue(rawError);
      const broadcastLogoutSpy = vi.spyOn(authBroadcast, "broadcastLogout");
      const repo = new AuthRepository(makeAuthService(serviceRefresh));

      const refreshResult = await repo.refreshToken();
      expect(refreshResult.kind).toBe("err");
      if (refreshResult.kind === "err") {
        expect(refreshResult.error).toBeInstanceOf(TransientSessionRefreshError);
      }
      expect(isLastRefreshFailureTransient()).toBe(true);
      expect(broadcastLogoutSpy).not.toHaveBeenCalled();
      expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
      expect(storageMap.has(STORAGE_KEYS.NAV_STORE)).toBe(true);

      // Model untouchable di.ts:94 catch-path calling repo.clearTokens()
      repo.clearTokens();
      expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
      expect(storageMap.has(STORAGE_KEYS.NAV_STORE)).toBe(true);

      const api = new ApiService("/api");
      const logoutSpy = vi.fn();
      api.setLogoutHandler(logoutSpy);
      api.setRefreshHandler(async () => {
        const res = await repo.refreshToken();
        if (res.kind === "ok") return secureTokenService.getAccessToken();
        repo.clearTokens();
        return null;
      });

      const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
      instance.defaults.adapter = make401Adapter(async () => {
        const cfg = { url: "/v1/ping", headers: new AxiosHeaders() };
        throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: new AxiosHeaders(),
          config: cfg as never,
          data: {},
        });
      });

      await expect(api.get("/v1/ping")).rejects.toThrow();
      expect(logoutSpy).not.toHaveBeenCalled();
      expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
    }
  });

  it("purges storage and invokes ApiService logoutHandler on authoritative 401 refresh revocation", async () => {
    const revokedError = Object.assign(new Error("Refresh token revoked"), {
      status: 401,
      code: "SESSION_REVOKED",
    });
    const repo = new AuthRepository(makeAuthService(vi.fn().mockRejectedValue(revokedError)));
    const api = new ApiService("/api");
    const logoutSpy = vi.fn();

    api.setLogoutHandler(logoutSpy);
    api.setRefreshHandler(async () => {
      const res = await repo.refreshToken();
      if (res.kind === "ok") return secureTokenService.getAccessToken();
      repo.clearTokens();
      return null;
    });

    const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
    instance.defaults.adapter = make401Adapter(async () => {
      const cfg = { url: "/v1/ping", headers: new AxiosHeaders() };
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: cfg as never,
        data: {},
      });
    });

    await expect(api.get("/v1/ping")).rejects.toThrow();
    expect(isLastRefreshFailureTransient()).toBe(false);
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(false);
    expect(storageMap.has(STORAGE_KEYS.NAV_STORE)).toBe(false);
  });
});
