/**
 * Integration tests verifying AuthRepository + ApiService shared single-flight
 * refresh coordination, non-destructive transient 429/5xx handling, and terminal 401 purge.
 */
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosInstance } from "axios";
import { createJSONStorage } from "zustand/middleware";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  commitSessionPolicyToRestoredStore,
  TransientSessionRefreshError,
} from "@core/auth/auth-failure-classifier";
import {
  clearLoginMountPreserveSiblingSession,
  getLastRefreshOutcome,
  getRecordedTokenSessionPolicy,
  hasPendingAdoptedPolicyVerification,
  isLastRefreshFailureTransient,
  isSupersededAuthFlightError,
  markAdoptedTokenPendingPolicyVerification,
  markLoginMountPreserveSiblingSession,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";
import { authBroadcast } from "@core/common/broadcast-auth";
import { secureTokenService } from "@core/common/secure-token-service";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { ApiService } from "@core/services/api.service";
import { useAppStore } from "@core/store/useAppStore";
import { AuthRepository } from "../AuthRepository";
import { AuthService } from "../../services/AuthService";
import { LoginResponseModel } from "../../models/AuthModel";
import type { IAuthService } from "../../../domain/interfaces/IAuthService";

const makeSyntheticTestJwt = (payloadB64: string, signatureTag: string): string =>
  ["eyJhbGciOiJIUzI1NiJ9", payloadB64, signatureTag].join(".");

const VALID_ROTATED_JWT = makeSyntheticTestJwt("eyJzdWIiOiJ1LTEiLCJleHAiOjQxMDI0NDQ4MDB9", "sig");
const VALID_INITIAL_JWT = makeSyntheticTestJwt("eyJzdWIiOiJ1LTEiLCJleHAiOjE5MDAwMDAwMDB9", "old");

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
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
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

  it("refreshes a customer session without adopting inline user grants", async () => {
    const serviceRefresh = vi.fn().mockResolvedValue(
      LoginResponseModel.fromJson({
        success: true,
        accessToken: VALID_ROTATED_JWT,
        userProfile: { id: "u-1", username: "user", permissions: ["roles.view"] } as never,
      }),
    );
    const repo = new AuthRepository(makeAuthService(serviceRefresh));
    useAppStore.setState({ principalType: "customer_account" });
    try {
      const result = await repo.refreshToken();
      expect(serviceRefresh).toHaveBeenCalledWith(expect.anything(), "customer_account");
      expect(result.kind).toBe("ok");
      if (result.kind === "ok") {
        expect(result.value.isSuccessful).toBe(true);
        expect(result.value.userProfile).toBeNull();
      }
    } finally {
      useAppStore.setState({ principalType: null });
    }
  });

  it("keeps policy-less customer adoption blocked without querying the user profile", async () => {
    const getCurrentPrincipal = vi.fn();
    const repo = new AuthRepository({
      refreshToken: vi.fn(),
      getCurrentPrincipal,
    } as unknown as IAuthService);
    useAppStore.setState({ principalType: "customer_account" });
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "other-tab", expiresAt: Date.now() + 5000 }),
    );
    try {
      const refresh = repo.refreshToken();
      setTimeout(() => {
        storageMap.delete("scr_auth_refresh_lease");
        (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
          type: "TOKEN_REFRESHED",
          accessToken: VALID_ROTATED_JWT,
          scope: { tenantId: "t-1", principalUsername: "user", principalType: "customer_account" },
        });
      }, 10);
      const result = await refresh;
      expect(result.kind).toBe("err");
      if (result.kind === "err") {
        expect(result.error).toBeInstanceOf(TransientSessionRefreshError);
      }
      expect(hasPendingAdoptedPolicyVerification(VALID_ROTATED_JWT)).toBe(true);
      expect(getCurrentPrincipal).not.toHaveBeenCalled();
    } finally {
      useAppStore.setState({ principalType: null });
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
    let attempts = 0;
    instance.defaults.adapter = async (config) => {
      if (++attempts === 1) {
        throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config,
          data: { message: "Expired access token" },
        });
      }
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
    };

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

      // Model untouchable di.ts:94 catch-path calling repo.clearTokens(): preserves storage AND token
      repo.clearTokens();
      expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
      expect(storageMap.has(STORAGE_KEYS.NAV_STORE)).toBe(true);
      expect(secureTokenService.getAccessToken()).toBe(VALID_INITIAL_JWT);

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

      const errPromise = api.get("/v1/ping");
      await expect(errPromise).rejects.toMatchObject({
        isTransientAuthError: true,
        status: (rawError as { status?: number }).status,
        ...(rawError && "status" in rawError && rawError.status === 429
          ? { retryAfterMs: 5000 }
          : {}),
      });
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

  it("adopts winning refresh sessionPolicy on cross-tab sync and never replays stale 401 with a replacement login token", async () => {
    const { recordRefreshSuccess } = await import("@core/auth/session-refresh-coordinator");
    const { BRAND } = await import("@core/config/branding");
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: false,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });

    // Simulate a sibling tab holding the lease while completing refresh and broadcasting sessionPolicy.
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "sibling-tab-1", expiresAt: Date.now() + 5_000 }),
    );
    const serviceRefreshSpy = vi.fn();
    const repo = new AuthRepository(makeAuthService(serviceRefreshSpy));
    const refreshPromise = repo.refreshToken();

    const siblingChannel =
      typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(BRAND.authChannel) : null;
    const unsubObserved = authBroadcast.onTokenRefreshed(() => {
      unsubObserved();
      siblingChannel?.close();
      storageMap.delete("scr_auth_refresh_lease");
    });

    setTimeout(() => {
      const eventPayload = {
        type: "TOKEN_REFRESHED" as const,
        accessToken: VALID_ROTATED_JWT,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
        sessionPolicy: {
          requireMfaEnrollment: true,
          mustChangePassword: true,
          defaultRedirectPath: "/hub",
        },
      };
      if (siblingChannel) {
        siblingChannel.postMessage(eventPayload);
      } else {
        (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage(
          eventPayload,
        );
      }
    }, 10);

    const adoptedRes = await refreshPromise;
    expect(serviceRefreshSpy).not.toHaveBeenCalled();
    expect(adoptedRes.kind).toBe("ok");
    if (adoptedRes.kind === "ok") {
      expect(adoptedRes.value.requireMfaEnrollment).toBe(true);
      expect(adoptedRes.value.mustChangePassword).toBe(true);
    }

    // Replacement login while an older request's 401 refresh is pending must neither replay under new token nor log out.
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const api = new ApiService("/api");
    const logoutSpy = vi.fn();
    let resolveSlowRefresh!: () => void;
    api.setLogoutHandler(logoutSpy);
    api.setRefreshHandler(
      () =>
        new Promise<string | null>((resolve) => {
          resolveSlowRefresh = () => resolve(null);
        }),
    );

    const requestHeadersSeen: string[] = [];
    const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
    instance.defaults.adapter = make401Adapter(async (_attempt, headers) => {
      requestHeadersSeen.push(String((headers as Record<string, unknown>)?.Authorization ?? ""));
      const cfg = { url: "/v1/old-session-call", headers: new AxiosHeaders() };
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: cfg as never,
        data: {},
      });
    });

    const staleCall = api.get("/v1/old-session-call");
    await vi.waitFor(() => expect(requestHeadersSeen).toHaveLength(1));

    // Replacement login increments session generation and installs a new bearer token.
    recordRefreshSuccess();
    secureTokenService.setAccessToken(
      makeSyntheticTestJwt("eyJzdWIiOiJ1LTIiLCJleHAiOjQxMDI0NDQ4MDB9", "new"),
    );
    resolveSlowRefresh();

    await expect(staleCall).rejects.toThrow();
    expect(requestHeadersSeen).toHaveLength(1);
    expect(logoutSpy).not.toHaveBeenCalled();
    expect(secureTokenService.getAccessToken()).toContain(".new");
  });

  it("preserves replacement login on SESSION_SUPERSEDED adapter clearTokens(), applies idle broadcast policy, blocks stale retries, and fences delayed logout", async () => {
    const {
      getLastCoordinatedRefreshToken,
      getSessionAuthGeneration,
      recordRefreshSuccess,
      resetSessionRefreshCoordinator,
    } = await import("@core/auth/session-refresh-coordinator");
    const { clearAllLocalStorage } =
      await import("@modules/auth/core/data/utils/auth-storage-cleanup");

    // 1. Adapter clearTokens() after SESSION_SUPERSEDED suppresses one-shot wipe while allowing subsequent explicit clearTokens().
    let resolveSlowOldRefresh!: (m: LoginResponseModel) => void;
    let forwardedSignal: AbortSignal | undefined;
    const oldRepo = new AuthRepository(
      makeAuthService(
        vi.fn((signal?: AbortSignal) => {
          forwardedSignal = signal;
          return new Promise<LoginResponseModel>((resolve) => (resolveSlowOldRefresh = resolve));
        }),
      ),
    );
    const oldRefreshPromise = oldRepo.refreshToken();
    const oldRefreshPromiseB = oldRepo.refreshToken();
    await vi.waitFor(() => expect(resolveSlowOldRefresh).toBeTypeOf("function"));
    expect(forwardedSignal).toBeInstanceOf(AbortSignal);

    recordRefreshSuccess();
    const freshToken = makeSyntheticTestJwt("eyJzdWIiOiJ1LTIiLCJleHAiOjQxMDI0NDQ4MDB9", "fresh");
    secureTokenService.setAccessToken(freshToken);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));

    resolveSlowOldRefresh(
      LoginResponseModel.fromJson({ success: true, accessToken: VALID_INITIAL_JWT }),
    );
    const [oldRes, oldResB] = await Promise.all([oldRefreshPromise, oldRefreshPromiseB]);
    expect(oldRes.kind).toBe("err");
    expect(oldResB.kind).toBe("err");
    // Simulate di.ts and module-bridges.ts adapters BOTH calling clearTokens() on Result.err
    oldRepo.clearTokens();
    oldRepo.clearTokens();
    expect(secureTokenService.getAccessToken()).toBe(freshToken);
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);

    // Explicit clearTokens() after joined adapter calls consumes nothing further and performs normal cleanup.
    oldRepo.clearTokens();
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(false);
    expect(secureTokenService.getAccessToken()).toBeNull();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);

    // clearAllLocalStorage() sweeps coordinator token-adoption caches via cleanup registry without breaking active 401 logout sequences.
    const cacheRepo = new AuthRepository(
      makeAuthService(
        vi.fn(async () =>
          LoginResponseModel.fromJson({ success: true, accessToken: VALID_ROTATED_JWT }),
        ),
      ),
    );
    const cacheRefreshRes = await cacheRepo.refreshToken();
    expect(cacheRefreshRes.kind).toBe("ok");
    expect(getLastCoordinatedRefreshToken()).toBe(VALID_ROTATED_JWT);

    const genBeforeClearStorage = getSessionAuthGeneration();
    clearAllLocalStorage();
    expect(getSessionAuthGeneration()).toBe(genBeforeClearStorage);
    expect(getLastCoordinatedRefreshToken()).toBeNull();
    secureTokenService.setAccessToken(freshToken);

    // 2. Idle receiver tab applies sessionPolicy synchronously before firing onTokenRefreshed callbacks.
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: false,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-2", tenantId: "t-1", username: "bob" } as never,
    });
    let policySeenInCallback = false;
    const unsubIdle = authBroadcast.onTokenRefreshed(() => {
      policySeenInCallback = useAppStore.getState().requireMfaEnrollment;
    });
    (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
      type: "TOKEN_REFRESHED",
      accessToken: VALID_ROTATED_JWT,
      scope: { tenantId: "t-1", principalUsername: "bob", principalType: "user" },
      sessionPolicy: { requireMfaEnrollment: true, mustChangePassword: true },
    });
    expect(policySeenInCallback).toBe(true);
    expect(useAppStore.getState().mustChangePassword).toBe(true);
    unsubIdle();

    // 3. ApiService postWithRetry aborts retries without re-dispatching if session changes during backoff.
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const api = new ApiService("/api");
    api.setRefreshHandler(async () => {
      throw new TransientSessionRefreshError("Gateway 503", { status: 503 });
    });
    const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
    let dispatchCount = 0;
    instance.defaults.adapter = async (cfg) => {
      dispatchCount += 1;
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: cfg as never,
        data: {},
      });
    };
    const retryCall = api.postWithRetry("/v1/bookings", { ok: true }, undefined, {
      idempotencyKey: "booking-intent-1",
    });
    await vi.waitFor(() => expect(dispatchCount).toBe(1));
    recordRefreshSuccess();
    secureTokenService.setAccessToken(freshToken);
    await expect(retryCall).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(dispatchCount).toBe(1);

    // 4. Delayed AuthRepository.logout settling after timeout+new login must NOT wipe successor credentials.
    let resolveDelayedLogout!: () => void;
    const logoutSpy = vi.fn(() => new Promise<void>((resolve) => (resolveDelayedLogout = resolve)));
    const logoutRepo = new AuthRepository({
      refreshToken: vi.fn(),
      logout: logoutSpy,
    } as unknown as IAuthService);
    const logoutFlight = logoutRepo.logout("app");
    await vi.waitFor(() => expect(logoutSpy).toHaveBeenCalledTimes(1));

    // Simulate timeout cleanup + replacement login bumping generation and installing fresh session.
    resetSessionRefreshCoordinator();
    recordRefreshSuccess();
    secureTokenService.setAccessToken(freshToken);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));

    resolveDelayedLogout();
    await logoutFlight;
    expect(secureTokenService.getAccessToken()).toBe(freshToken);
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);

    // 5. Custom-domain relay bounds header/body streaming, parses HTTP-date Retry-After,
    //    serializes login establish behind pending logout without canceling logout, and keeps revoke-other-sessions independent.
    const { postCustomDomainSessionRelay } =
      await import("@core/services/custom-domain-relay-client");
    const callOrder: string[] = [];
    let resolveLogoutFetch!: (res: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      const signal = init?.signal;
      if (url === "/api/auth/session/logout") {
        callOrder.push("logout:start");
        return new Promise<Response>((resolve, reject) => {
          resolveLogoutFetch = (res) => {
            callOrder.push("logout:settled");
            resolve(res);
          };
          signal?.addEventListener("abort", () => {
            reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
          });
        });
      }
      if (url === "/api/auth/session/establish") {
        const parsedBody = init?.body ? (JSON.parse(String(init.body)) as { mode?: string }) : {};
        callOrder.push(`establish:${parsedBody.mode ?? "unknown"}`);
        if (parsedBody.mode === "user-login-pending-2fa") {
          return Promise.resolve(
            new Response(
              JSON.stringify({ requires2FA: true, twoFactorPendingToken: "mfa-pending" }),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ accessToken: freshToken }), { status: 200 }),
        );
      }
      if (url === "/api/auth/session/refresh" && init?.body === '{"mode":"stream-hang"}') {
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: new Headers(),
          text: () =>
            new Promise<string>((_resolve, reject) => {
              signal?.addEventListener("abort", () => {
                reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
              });
            }),
        } as unknown as Response);
      }
      if (url === "/api/auth/session/refresh" && init?.body === '{"mode":"http-date-429"}') {
        const futureDate = new Date(Date.now() + 8_000).toUTCString();
        return Promise.resolve(
          new Response(JSON.stringify({ message: "Slow down" }), {
            status: 429,
            headers: { "Retry-After": futureDate },
          }),
        );
      }
      return new Promise((_resolve, reject) => {
        signal?.addEventListener("abort", () => {
          reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
        });
      });
    });

    await expect(
      postCustomDomainSessionRelay("/api/auth/session/refresh", {}, { timeoutMs: 25 }),
    ).rejects.toMatchObject({ isTransientAuthError: true, code: "ECONNABORTED" });
    await expect(
      postCustomDomainSessionRelay(
        "/api/auth/session/refresh",
        { mode: "stream-hang" },
        { timeoutMs: 25 },
      ),
    ).rejects.toMatchObject({ isTransientAuthError: true, code: "ECONNABORTED" });
    await expect(
      postCustomDomainSessionRelay("/api/auth/session/refresh", { mode: "http-date-429" }),
    ).rejects.toMatchObject({ status: 429, retryAfterMs: expect.any(Number) });

    let logoutSignal: AbortSignal | undefined;
    const pendingLogoutRelay = postCustomDomainSessionRelay(
      "/api/auth/session/logout",
      { logoutScope: "app" },
      { timeoutMs: 5_000 },
    );
    await vi.waitFor(() => {
      const logoutCall = fetchSpy.mock.calls.find(([u]) => u === "/api/auth/session/logout");
      logoutSignal = logoutCall?.[1]?.signal ?? undefined;
      expect(logoutSignal).toBeDefined();
    });
    // Authenticated profile mode runs independently without waiting on or aborting pending logout.
    await postCustomDomainSessionRelay("/api/auth/session/establish", {
      mode: "revoke-other-sessions",
    });
    expect(logoutSignal?.aborted).toBe(false);
    expect(callOrder).toEqual(["logout:start", "establish:revoke-other-sessions"]);

    // Login establish serializes cleanly until pending logout settles (zero cookie clobbering, zero aborted revocation).
    let establishCompleted = false;
    const establishFlight = postCustomDomainSessionRelay("/api/auth/session/establish", {
      mode: "user-login",
    }).then(() => {
      establishCompleted = true;
    });
    await new Promise((r) => setTimeout(r, 15));
    expect(establishCompleted).toBe(false);
    expect(logoutSignal?.aborted).toBe(false);

    resolveLogoutFetch(new Response(JSON.stringify({ success: true }), { status: 200 }));
    await pendingLogoutRelay;
    await establishFlight;
    expect(logoutSignal?.aborted).toBe(false);
    expect(callOrder).toEqual([
      "logout:start",
      "establish:revoke-other-sessions",
      "logout:settled",
      "establish:user-login",
    ]);
    fetchSpy.mockRestore();

    // 6. Terminal refresh clearing activePrincipalKey to null must still run handleUnauthorized,
    //    axiosPublic applies 15s refresh timeout when Axios defaults timeout=0, and getWithRetry honors Retry-After.
    resetSessionRefreshCoordinator();
    const { setActivePrincipalKey } = await import("@core/common/active-principal");
    setActivePrincipalKey("v2:user:t-1:u-1");
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const termApi = new ApiService("/api");
    const termLogoutSpy = vi.fn();
    termApi.setLogoutHandler(termLogoutSpy);
    const termRepo = new AuthRepository(
      makeAuthService(
        vi.fn(async () =>
          LoginResponseModel.fromJson({
            success: false,
            accessToken: "",
          }),
        ),
      ),
    );
    termApi.setRefreshHandler(async () => {
      const res = await termRepo.refreshToken();
      if (res.kind === "err") {
        termRepo.clearTokens();
        return null;
      }
      return res.value.accessToken;
    });
    const termInst = (termApi as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
    termInst.defaults.adapter = async (cfg) => {
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: cfg as never,
        data: {},
      });
    };
    await expect(termApi.get("/v1/secure-item")).rejects.toBeDefined();
    expect(termLogoutSpy).toHaveBeenCalledTimes(1);

    const publicInst = (termApi as unknown as { axiosPublic: AxiosInstance }).axiosPublic;
    let seenDefaultTimeout: number | undefined;
    let seenOverrideTimeout: number | undefined;
    publicInst.defaults.adapter = async (cfg) => {
      if (cfg.headers?.["X-Test"] === "override") {
        seenOverrideTimeout = cfg.timeout;
      } else {
        seenDefaultTimeout = cfg.timeout;
      }
      return { status: 200, statusText: "OK", headers: {}, config: cfg, data: {} } as never;
    };
    await publicInst.post("/auth/user/refresh", {}, { timeout: 0 });
    await publicInst.post(
      "/auth/user/refresh",
      {},
      { timeout: 4_321, headers: { "X-Test": "override" } },
    );
    expect(seenDefaultTimeout).toBe(15_000);
    expect(seenOverrideTimeout).toBe(4_321);

    // getWithRetry honors preserved retryAfterMs (e.g. 5000ms) after 401 -> 503 refresh error.
    resetSessionRefreshCoordinator();
    setActivePrincipalKey("v2:user:t-1:u-1");
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const retryAfterApi = new ApiService("/api");
    let refreshAttempt = 0;
    retryAfterApi.setRefreshHandler(async () => {
      refreshAttempt += 1;
      if (refreshAttempt === 1) {
        throw new TransientSessionRefreshError("Rate limited", {
          status: 503,
          retryAfterMs: 5_000,
        });
      }
      secureTokenService.setAccessToken(VALID_ROTATED_JWT);
      return VALID_ROTATED_JWT;
    });
    const retryAfterInst = (retryAfterApi as unknown as { axiosInstance: AxiosInstance })
      .axiosInstance;
    let retryReqAttempt = 0;
    retryAfterInst.defaults.adapter = async (cfg) => {
      retryReqAttempt += 1;
      if (retryReqAttempt === 1) {
        throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config: cfg as never,
          data: {},
        });
      }
      return {
        status: 200,
        statusText: "OK",
        headers: {},
        config: cfg,
        data: { ok: true },
      } as never;
    };
    vi.useFakeTimers();
    try {
      const retryAfterPromise = retryAfterApi.getWithRetry<{ ok: boolean }>("/v1/leads");
      let settledEarly = false;
      void retryAfterPromise.then(() => {
        settledEarly = true;
      });
      await vi.advanceTimersByTimeAsync(2_000);
      expect(settledEarly).toBe(false);
      await vi.advanceTimersByTimeAsync(3_100);
      await expect(retryAfterPromise).resolves.toEqual({ ok: true });
      expect(retryReqAttempt).toBe(2);
    } finally {
      vi.useRealTimers();
    }

    // 7. AuthRepository.clearSessionOnLoginMount invalidates older in-flight API requests so null-principal does not admit stale 401 refresh.
    resetSessionRefreshCoordinator();
    setActivePrincipalKey("v2:user:t-1:u-1");
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const staleMountApi = new ApiService("/api");
    const staleMountRefresh = vi.fn(async () => VALID_ROTATED_JWT);
    staleMountApi.setRefreshHandler(staleMountRefresh);
    const staleMountInst = (staleMountApi as unknown as { axiosInstance: AxiosInstance })
      .axiosInstance;
    let trigger401Response!: () => void;
    staleMountInst.defaults.adapter = (cfg) =>
      new Promise((_resolve, reject) => {
        trigger401Response = () =>
          reject(
            new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
              status: 401,
              statusText: "Unauthorized",
              headers: {},
              config: cfg as never,
              data: {},
            }),
          );
      });
    const staleCall = staleMountApi.get("/v1/stale-before-login-mount");
    await vi.waitFor(() => expect(trigger401Response).toBeTypeOf("function"));

    const mountRepo = new AuthRepository(makeAuthService(vi.fn()));
    mountRepo.clearSessionOnLoginMount();
    trigger401Response();
    await expect(staleCall).rejects.toBeDefined();
    expect(staleMountRefresh).not.toHaveBeenCalled();

    // 8. Pre-existing foreign sibling origin instance before logout() must NOT skip local cleanup even on network failure,
    //    while a new successor instance written DURING logout() still fences cleanup.
    resetSessionRefreshCoordinator();
    storageMap.set("scr_auth_session_instance", "8.foreign");
    storageMap.set(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({
        version: 2,
        state: { isAuthenticated: true, user: { id: "u-other", tenantId: "t-1" } },
      }),
    );
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const foreignLogoutBroadcast = vi.spyOn(authBroadcast, "broadcastLogout");
    const failingLogoutRepo = new AuthRepository({
      refreshToken: vi.fn(),
      logout: vi.fn().mockRejectedValue(new Error("Network down")),
    } as unknown as IAuthService);
    await failingLogoutRepo.logout("app");
    expect(secureTokenService.getAccessToken()).toBeNull();
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(false);
    expect(storageMap.get("scr_auth_session_instance")).toBe("8.foreign");
    expect(foreignLogoutBroadcast).toHaveBeenCalledTimes(1);

    // Conversely, if another tab signs in with a brand-new origin instance DURING logout(), local cleanup stays fenced.
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({
        version: 2,
        state: { isAuthenticated: true, user: { id: "u-other", tenantId: "t-1" } },
      }),
    );
    let resolveInFlightLogout!: () => void;
    const midFlightRepo = new AuthRepository({
      refreshToken: vi.fn(),
      logout: vi.fn(() => new Promise<void>((r) => (resolveInFlightLogout = r))),
    } as unknown as IAuthService);
    const midFlightPromise = midFlightRepo.logout("app");
    await vi.waitFor(() => expect(resolveInFlightLogout).toBeTypeOf("function"));
    storageMap.set("scr_auth_session_instance", "9.successor");
    resolveInFlightLogout();
    await midFlightPromise;
    expect(secureTokenService.getAccessToken()).toBe(VALID_INITIAL_JWT);
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
    foreignLogoutBroadcast.mockRestore();

    // 9. When the initiating tab already knows its non-null sessionInstanceId ("1.old") and origin storage
    //    already holds a newer sibling session ("2.new"), app logout refuses to dispatch upstream /logout.
    resetSessionRefreshCoordinator();
    authBroadcast.setSessionInstanceId("1.old");
    storageMap.set("scr_auth_session_instance", "2.new");
    storageMap.set(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({
        version: 2,
        state: { isAuthenticated: true, user: { id: "u-1", tenantId: "t-1" } },
      }),
    );
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const supersededServiceLogout = vi.fn();
    const supersededRepo = new AuthRepository({
      refreshToken: vi.fn(),
      logout: supersededServiceLogout,
    } as unknown as IAuthService);
    await supersededRepo.logout("app");
    expect(supersededServiceLogout).not.toHaveBeenCalled();
    expect(secureTokenService.getAccessToken()).toBe(VALID_INITIAL_JWT);
    expect(storageMap.get("scr_auth_session_instance")).toBe("2.new");
    authBroadcast.setSessionInstanceId(null);

    // 10. Successor-session 401 while an older generation refresh is still pending gets its own refresh flight
    //     rather than queueing onto the old session's failedQueue and being dropped when the old flight finishes.
    resetSessionRefreshCoordinator();
    setActivePrincipalKey("v2:user:t-1:u-1");
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const queuedOverlapApi = new ApiService("/api");
    let resolveG1Refresh!: (token: string | null) => void;
    let resolveG2Refresh!: (token: string | null) => void;
    let refreshCall = 0;
    queuedOverlapApi.setRefreshHandler(async () => {
      refreshCall += 1;
      if (refreshCall === 1) {
        return new Promise<string | null>((r) => (resolveG1Refresh = r));
      }
      return new Promise<string | null>((r) => (resolveG2Refresh = r));
    });
    const overlapInst = (queuedOverlapApi as unknown as { axiosInstance: AxiosInstance })
      .axiosInstance;
    overlapInst.defaults.adapter = async (cfg) => {
      if (
        cfg.url === "/v1/g2-item" &&
        cfg.headers?.Authorization === `Bearer ${VALID_ROTATED_JWT}`
      ) {
        return {
          status: 200,
          statusText: "OK",
          headers: {},
          config: cfg,
          data: { ok: "g2-recovered" },
        } as never;
      }
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: cfg as never,
        data: {},
      });
    };

    const g1Request = queuedOverlapApi.get("/v1/g1-stale");
    await vi.waitFor(() => expect(resolveG1Refresh).toBeTypeOf("function"));

    // Replacement session G2 arrives and fires two concurrent G2 requests while G1 refresh is still pending.
    recordRefreshSuccess();
    setActivePrincipalKey("v2:user:t-1:u-2");
    secureTokenService.setAccessToken(freshToken);
    const g2RequestA = queuedOverlapApi.get<{ ok: string }>("/v1/g2-item");
    const g2RequestB = queuedOverlapApi.get<{ ok: string }>("/v1/g2-item");
    await vi.waitFor(() => expect(resolveG2Refresh).toBeTypeOf("function"));

    // G1 settling MUST reject only G1 without dropping or clearing G2's active flight/queue.
    resolveG1Refresh("tok-old-g1");
    await expect(g1Request).rejects.toBeDefined();

    secureTokenService.setAccessToken(VALID_ROTATED_JWT);
    resolveG2Refresh(VALID_ROTATED_JWT);
    await expect(Promise.all([g2RequestA, g2RequestB])).resolves.toEqual([
      { ok: "g2-recovered" },
      { ok: "g2-recovered" },
    ]);
    expect(refreshCall).toBe(2);

    // 11. Explicit clearTokens() after transient refresh failure wipes when skipAdapterCleanupMarker is set,
    //     or once the macrotask turn expires without an adapter cleanup call (no stranded marker).
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    const transientErr = Object.assign(new Error("Gateway 503"), { status: 503 });
    const transientRepo = new AuthRepository(
      makeAuthService(vi.fn().mockRejectedValue(transientErr)),
    );
    const tRes = await transientRepo.refreshToken();
    expect(tRes.kind).toBe("err");
    expect(isLastRefreshFailureTransient()).toBe(true);
    // Immediate microtask adapter cleanup suppresses wipe:
    transientRepo.clearTokens();
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
    expect(secureTokenService.getAccessToken()).toBe(VALID_INITIAL_JWT);
    // Subsequent explicit cleanup succeeds even while last outcome was transient:
    transientRepo.clearTokens();
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(false);
    expect(secureTokenService.getAccessToken()).toBeNull();

    // Caller passing skipAdapterCleanupMarker: true (e.g. RouteGuard) never leaves a marker, so explicit clearTokens wipes immediately.
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    const directRes = await transientRepo.refreshToken({ skipAdapterCleanupMarker: true });
    expect(directRes.kind).toBe("err");
    transientRepo.clearTokens();
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(false);
    expect(secureTokenService.getAccessToken()).toBeNull();

    // Zero-arg caller that never invokes synchronous clearTokens() auto-expires its marker on the next macrotask turn.
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    const unconsumedRes = await transientRepo.refreshToken();
    expect(unconsumedRes.kind).toBe("err");
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    transientRepo.clearTokens();
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(false);
    expect(secureTokenService.getAccessToken()).toBeNull();

    // Immediate 0-arg transient failure followed synchronously by explicit clearTokens({ force: true }) wipes immediately.
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    const immediateForceRes = await transientRepo.refreshToken();
    expect(immediateForceRes.kind).toBe("err");
    transientRepo.clearTokens({ force: true });
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(false);
    expect(secureTokenService.getAccessToken()).toBeNull();

    // 12. Legacy base-revision TOKEN_REFRESHED omitting sessionPolicy fetches authoritative policy via getCurrentPrincipal().
    resetSessionRefreshCoordinator();
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: true,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
    );
    const getPrincipalMock = vi.fn().mockResolvedValue({
      id: "u-1",
      username: "user",
      isTwoFactorEnabled: true,
      mustChangePassword: true,
    });
    const legacyPolicyRepo = new AuthRepository({
      refreshToken: vi.fn(),
      getCurrentPrincipal: getPrincipalMock,
    } as unknown as IAuthService);
    const legacyRefreshPromise = legacyPolicyRepo.refreshToken();
    setTimeout(() => {
      storageMap.delete("scr_auth_refresh_lease");
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: VALID_ROTATED_JWT,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
    }, 10);
    const legacyAdopted = await legacyRefreshPromise;
    expect(getPrincipalMock).toHaveBeenCalledTimes(1);
    expect(legacyAdopted.kind).toBe("ok");
    if (legacyAdopted.kind === "ok") {
      expect(legacyAdopted.value.mustChangePassword).toBe(true);
      expect(legacyAdopted.value.requireMfaEnrollment).toBe(false);
    }
    expect(useAppStore.getState().mustChangePassword).toBe(true);
    expect(useAppStore.getState().requireMfaEnrollment).toBe(false);

    // 13. Real ApiService + AuthService + AuthRepository does not self-deadlock when policy-less
    //     cross-tab adoption's getCurrentPrincipal() returns 401 while activeRefresh is in flight.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: false,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const deadlockFreeApi = new ApiService("/api");
    const deadlockAuthService = new AuthService(deadlockFreeApi);
    const deadlockAuthRepo = new AuthRepository(deadlockAuthService);
    const deadlockLogoutSpy = vi.fn();
    deadlockFreeApi.setLogoutHandler(deadlockLogoutSpy);
    const apiInternals = deadlockFreeApi as unknown as {
      axiosInstance: AxiosInstance;
      axiosPublic: AxiosInstance;
    };
    let seenPrincipalAuthHeader: unknown = null;
    let protectedCallCount = 0;
    apiInternals.axiosInstance.defaults.adapter = async (cfg) => {
      protectedCallCount += 1;
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: cfg as never,
        data: {},
      });
    };
    apiInternals.axiosPublic.defaults.adapter = async (cfg) => {
      seenPrincipalAuthHeader =
        (cfg.headers as { get?: (k: string) => unknown; Authorization?: unknown })?.get?.(
          "Authorization",
        ) ?? (cfg.headers as { Authorization?: unknown })?.Authorization;
      throw new AxiosError("Principal Unauthorized", "ERR_BAD_REQUEST", cfg as never, undefined, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: cfg as never,
        data: {},
      });
    };
    deadlockFreeApi.setRefreshHandler(async () => {
      const res = await deadlockAuthRepo.refreshToken();
      if (res.kind === "ok") return res.value.accessToken;
      deadlockAuthRepo.clearTokens();
      return null;
    });
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
    );
    setTimeout(() => {
      storageMap.delete("scr_auth_refresh_lease");
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: VALID_ROTATED_JWT,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
    }, 10);
    await expect(deadlockFreeApi.get("/v1/crm/leads")).rejects.toThrow();
    expect(seenPrincipalAuthHeader).toBe(`Bearer ${VALID_ROTATED_JWT}`);
    expect(protectedCallCount).toBe(1);
    expect(deadlockLogoutSpy).toHaveBeenCalledTimes(1);
    expect(secureTokenService.getAccessToken()).toBeNull();

    // 14. Superseded generation while awaiting policy-less getCurrentPrincipal() neither
    //     overwrites replacement session flags nor records failure outcomes on resolve or reject.
    for (const mode of ["resolve", "reject"] as const) {
      resetSessionRefreshCoordinator();
      storageMap.clear();
      useAppStore.setState({
        isAuthenticated: true,
        requireMfaEnrollment: false,
        mustChangePassword: false,
        principalType: "user",
        user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
      });
      secureTokenService.setAccessToken(VALID_INITIAL_JWT);
      let resolvePolicy!: (val: unknown) => void;
      let rejectPolicy!: (err: unknown) => void;
      const gatedPrincipalMock = vi.fn(
        () =>
          new Promise((resolve, reject) => {
            resolvePolicy = resolve;
            rejectPolicy = reject;
          }),
      );
      const fencedRepo = new AuthRepository({
        refreshToken: vi.fn(),
        getCurrentPrincipal: gatedPrincipalMock,
      } as unknown as IAuthService);
      storageMap.set(
        "scr_auth_refresh_lease",
        JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
      );
      const fencedPromise = fencedRepo.refreshToken();
      setTimeout(() => {
        storageMap.delete("scr_auth_refresh_lease");
        (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
          type: "TOKEN_REFRESHED",
          accessToken: VALID_ROTATED_JWT,
          scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
        });
      }, 10);
      await vi.waitFor(() => expect(gatedPrincipalMock).toHaveBeenCalledTimes(1));
      // Simulate replacement login / logout superseding active generation while fetch is in flight.
      resetSessionRefreshCoordinator();
      if (mode === "resolve") {
        resolvePolicy({
          id: "u-1",
          username: "user",
          mustChangePassword: true,
          isTwoFactorEnabled: false,
        });
      } else {
        rejectPolicy(Object.assign(new Error("Service unavailable"), { status: 503 }));
      }
      const fencedOutcome = await fencedPromise;
      expect(fencedOutcome.kind).toBe("err");
      if (fencedOutcome.kind === "err") {
        expect(isSupersededAuthFlightError(fencedOutcome.error)).toBe(true);
      }
      expect(useAppStore.getState().mustChangePassword).toBe(false);
      expect(useAppStore.getState().requireMfaEnrollment).toBe(false);
      expect(getLastRefreshOutcome()).toBeNull();
    }

    // 15. Double-serialized string principal payloads are JSON-parsed cleanly when reading policy flags.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: true,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    const stringProfileRepo = new AuthRepository({
      refreshToken: vi.fn(),
      getCurrentPrincipal: vi.fn().mockResolvedValue(
        JSON.stringify({
          id: "u-1",
          username: "user",
          isTwoFactorEnabled: true,
          mustChangePassword: true,
        }),
      ),
    } as unknown as IAuthService);
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
    );
    const stringPolicyPromise = stringProfileRepo.refreshToken();
    setTimeout(() => {
      storageMap.delete("scr_auth_refresh_lease");
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: VALID_ROTATED_JWT,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
    }, 10);
    const stringPolicyRes = await stringPolicyPromise;
    expect(stringPolicyRes.kind).toBe("ok");
    if (stringPolicyRes.kind === "ok") {
      expect(stringPolicyRes.value.mustChangePassword).toBe(true);
      expect(stringPolicyRes.value.requireMfaEnrollment).toBe(false);
    }
    expect(useAppStore.getState().mustChangePassword).toBe(true);
    expect(useAppStore.getState().requireMfaEnrollment).toBe(false);

    // 16. Stalled policy-less getCurrentPrincipal() aborts after 15_000ms as TransientSessionRefreshError
    //     preserving credentials, and AuthService applies a 15_000ms timeout + signal on axiosPublic.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: false,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    let capturedPolicySignal: AbortSignal | undefined;
    const hungPrincipalMock = vi.fn((opts?: { signal?: AbortSignal }) => {
      capturedPolicySignal = opts?.signal;
      return new Promise(() => {});
    });
    const hungPolicyRepo = new AuthRepository({
      refreshToken: vi.fn(),
      getCurrentPrincipal: hungPrincipalMock,
    } as unknown as IAuthService);
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
    );
    vi.useFakeTimers();
    try {
      const hungPromise = hungPolicyRepo.refreshToken();
      setTimeout(() => {
        storageMap.delete("scr_auth_refresh_lease");
        (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
          type: "TOKEN_REFRESHED",
          accessToken: VALID_ROTATED_JWT,
          scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
        });
      }, 10);
      await vi.advanceTimersByTimeAsync(150);
      expect(hungPrincipalMock).toHaveBeenCalledTimes(1);
      expect(capturedPolicySignal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(15_050);
      const hungOutcome = await hungPromise;
      expect(capturedPolicySignal?.aborted).toBe(true);
      expect(hungOutcome.kind).toBe("err");
      if (hungOutcome.kind === "err") {
        expect(hungOutcome.error).toBeInstanceOf(TransientSessionRefreshError);
      }
      expect(isLastRefreshFailureTransient()).toBe(true);
      expect(secureTokenService.getAccessToken()).toBe(VALID_ROTATED_JWT);
      expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
    } finally {
      vi.useRealTimers();
    }

    const boundedApi = new ApiService("/api");
    const boundedAuthService = new AuthService(boundedApi);
    const boundedPublicInst = (boundedApi as unknown as { axiosPublic: AxiosInstance }).axiosPublic;
    let seenPrincipalTimeout: number | undefined;
    let seenPrincipalSignal = false;
    boundedPublicInst.defaults.adapter = async (cfg) => {
      seenPrincipalTimeout = cfg.timeout;
      seenPrincipalSignal = Boolean(cfg.signal);
      return {
        status: 200,
        statusText: "OK",
        headers: {},
        config: cfg,
        data: { id: "u-1", mustChangePassword: false },
      } as never;
    };
    const directPrincipal = await boundedAuthService.getCurrentPrincipal({
      skipAuthRefresh: true,
      accessToken: VALID_ROTATED_JWT,
    });
    expect(directPrincipal).toEqual({ id: "u-1", mustChangePassword: false });
    expect(seenPrincipalTimeout).toBe(15_000);
    expect(seenPrincipalSignal).toBe(true);

    // 17. Legacy policy-less adoption fails closed when neither JWT mfa_enroll nor /me prove
    //     requireMfaEnrollment (isTwoFactorEnabled=false), preserving credentials without admitting stale false;
    //     explicit requireMfaEnrollment: true from /me succeeds and enforces MFA enrollment.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: false,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    const unknownMfaServiceRefresh = vi.fn().mockResolvedValue(
      LoginResponseModel.fromJson({
        success: true,
        accessToken: VALID_ROTATED_JWT,
        mustChangePassword: true,
        requireMfaEnrollment: false,
      }),
    );
    const unknownMfaRepo = new AuthRepository({
      refreshToken: unknownMfaServiceRefresh,
      getCurrentPrincipal: vi.fn().mockResolvedValue({
        id: "u-1",
        username: "user",
        isTwoFactorEnabled: false,
        mustChangePassword: true,
      }),
    } as unknown as IAuthService);
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
    );
    const unknownMfaPromise = unknownMfaRepo.refreshToken({ skipAdapterCleanupMarker: true });
    setTimeout(() => {
      storageMap.delete("scr_auth_refresh_lease");
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: VALID_ROTATED_JWT,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
    }, 10);
    const unknownMfaRes = await unknownMfaPromise;
    expect(unknownMfaRes.kind).toBe("err");
    if (unknownMfaRes.kind === "err") {
      expect(unknownMfaRes.error).toBeInstanceOf(TransientSessionRefreshError);
    }
    expect(isLastRefreshFailureTransient()).toBe(true);
    // Known mustChangePassword=true from /me commits monotonically while policy gate remains armed.
    expect(useAppStore.getState().mustChangePassword).toBe(true);
    expect(hasPendingAdoptedPolicyVerification(VALID_ROTATED_JWT)).toBe(true);
    expect(secureTokenService.getAccessToken()).toBe(VALID_ROTATED_JWT);
    expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);

    // Authoritative network refresh on retry clears the pending policy verification gate.
    const verifiedRetryRes = await unknownMfaRepo.refreshToken({ skipAdapterCleanupMarker: true });
    expect(verifiedRetryRes.kind).toBe("ok");
    expect(unknownMfaServiceRefresh).toHaveBeenCalledTimes(1);
    expect(hasPendingAdoptedPolicyVerification(VALID_ROTATED_JWT)).toBe(false);

    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(STORAGE_KEYS.APP_STORE, JSON.stringify({ state: { isAuthenticated: true } }));
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: false,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    const explicitMfaRepo = new AuthRepository({
      refreshToken: vi.fn(),
      getCurrentPrincipal: vi.fn().mockResolvedValue({
        id: "u-1",
        username: "user",
        isTwoFactorEnabled: false,
        mustChangePassword: true,
        requireMfaEnrollment: true,
      }),
    } as unknown as IAuthService);
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
    );
    const explicitMfaPromise = explicitMfaRepo.refreshToken({ skipAdapterCleanupMarker: true });
    setTimeout(() => {
      storageMap.delete("scr_auth_refresh_lease");
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: VALID_ROTATED_JWT,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
    }, 10);
    const explicitMfaRes = await explicitMfaPromise;
    expect(explicitMfaRes.kind).toBe("ok");
    if (explicitMfaRes.kind === "ok") {
      expect(explicitMfaRes.value.requireMfaEnrollment).toBe(true);
      expect(explicitMfaRes.value.mustChangePassword).toBe(true);
    }
    expect(useAppStore.getState().requireMfaEnrollment).toBe(true);
    expect(useAppStore.getState().mustChangePassword).toBe(true);

    // 18. Network refresh applies authoritative policy onto useAppStore BEFORE clearing pending policy gate
    //     (so AuthRefreshProvider/DI callers never discard requireMfaEnrollment), and clearing token A never clears newer token B.
    resetSessionRefreshCoordinator();
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    markAdoptedTokenPendingPolicyVerification(VALID_INITIAL_JWT);
    useAppStore.setState({
      isAuthenticated: true,
      requireMfaEnrollment: false,
      mustChangePassword: false,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    const networkPolicyRepo = new AuthRepository(
      makeAuthService(
        vi.fn().mockResolvedValue(
          LoginResponseModel.fromJson({
            success: true,
            accessToken: VALID_ROTATED_JWT,
            requireMfaEnrollment: true,
            mustChangePassword: true,
            defaultRedirectPath: "/account/security",
          }),
        ),
      ),
    );
    const networkRes = await networkPolicyRepo.refreshToken({ skipAdapterCleanupMarker: true });
    expect(networkRes.kind).toBe("ok");
    expect(useAppStore.getState().requireMfaEnrollment).toBe(true);
    expect(useAppStore.getState().mustChangePassword).toBe(true);
    expect(hasPendingAdoptedPolicyVerification(VALID_ROTATED_JWT)).toBe(false);
    expect(hasPendingAdoptedPolicyVerification(VALID_INITIAL_JWT)).toBe(false);

    // Token-bound clearing preserves a newer token B's pending marker when verification for token A completes.
    resetSessionRefreshCoordinator();
    const tokenA = makeSyntheticTestJwt("eyJzdWIiOiJ1LTEiLCJleHAiOjQxMDI0NDQ4MTF9", "sigA");
    const tokenB = makeSyntheticTestJwt("eyJzdWIiOiJ1LTEiLCJleHAiOjQxMDI0NDQ4MjJ9", "sigB");
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    storageMap.set(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
    );
    let resolvePrincipalA!: (val: unknown) => void;
    const racingRepo = new AuthRepository({
      refreshToken: vi.fn(),
      getCurrentPrincipal: vi.fn(
        () =>
          new Promise((resolve) => {
            resolvePrincipalA = resolve;
          }),
      ),
    } as unknown as IAuthService);
    const racingPromiseA = racingRepo.refreshToken({ skipAdapterCleanupMarker: true });
    setTimeout(() => {
      storageMap.delete("scr_auth_refresh_lease");
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: tokenA,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
    }, 10);
    await vi.waitFor(() => expect(resolvePrincipalA).toBeTypeOf("function"));
    // Newer sibling broadcast installs tokenB with no sessionPolicy while tokenA's /me check is still in flight.
    secureTokenService.setAccessToken(tokenB);
    markAdoptedTokenPendingPolicyVerification(tokenB);
    resolvePrincipalA({
      id: "u-1",
      username: "user",
      isTwoFactorEnabled: true,
      mustChangePassword: false,
    });
    await racingPromiseA;
    expect(hasPendingAdoptedPolicyVerification(tokenB)).toBe(true);

    // 19. Unauthenticated tab refreshes & broadcasts NEVER flush `{ user: null, isAuthenticated: false }`
    //     over a live sibling's `app-storage` (bound directly through `useAppStore.persist` storage),
    //     while caching the policy snapshot in memory by token.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    const originalPersistStorage = useAppStore.persist.getOptions().storage;
    const siblingPersistedApp = JSON.stringify({
      state: {
        isAuthenticated: true,
        user: { id: "u-sibling", tenantId: "t-1", username: "sibling" },
      },
    });
    const boundStorageMap = new Map<string, string>();
    let boundAppStorageWrites = 0;
    const boundDisposableStorage: Storage = {
      get length() {
        return boundStorageMap.size;
      },
      clear: () => boundStorageMap.clear(),
      getItem: (key: string) => (boundStorageMap.has(key) ? boundStorageMap.get(key)! : null),
      key: (idx: number) => Array.from(boundStorageMap.keys())[idx] ?? null,
      removeItem: (key: string) => {
        boundStorageMap.delete(key);
      },
      setItem: (key: string, value: string) => {
        if (key === STORAGE_KEYS.APP_STORE) boundAppStorageWrites += 1;
        boundStorageMap.set(key, String(value));
      },
    };
    useAppStore.persist.setOptions({ storage: createJSONStorage(() => boundDisposableStorage) });
    try {
      // Set unauthenticated in-memory state FIRST, then seed sibling's persisted record in bound storage.
      useAppStore.setState({
        isAuthenticated: false,
        principalType: null,
        user: null,
        mustChangePassword: false,
        requireMfaEnrollment: false,
        subscriptionStatus: null,
      });
      boundStorageMap.set(STORAGE_KEYS.APP_STORE, siblingPersistedApp);
      boundAppStorageWrites = 0;
      storageMap.set(STORAGE_KEYS.APP_STORE, siblingPersistedApp);
      secureTokenService.setAccessToken(VALID_INITIAL_JWT);
      const unauthNetworkRepo = new AuthRepository(
        makeAuthService(
          vi.fn().mockResolvedValue(
            LoginResponseModel.fromJson({
              success: true,
              accessToken: VALID_ROTATED_JWT,
              requireMfaEnrollment: true,
              mustChangePassword: true,
              subscriptionStatus: "GracePeriod",
              defaultRedirectPath: "/account/security",
            }),
          ),
        ),
      );
      const unauthNetworkRes = await unauthNetworkRepo.refreshToken({
        skipAdapterCleanupMarker: true,
      });
      expect(unauthNetworkRes.kind).toBe("ok");
      expect(boundAppStorageWrites).toBe(0);
      expect(boundStorageMap.get(STORAGE_KEYS.APP_STORE)).toBe(siblingPersistedApp);
      expect(useAppStore.getState().mustChangePassword).toBe(false);
      expect(useAppStore.getState().requireMfaEnrollment).toBe(false);
      expect(getRecordedTokenSessionPolicy(VALID_ROTATED_JWT)).toMatchObject({
        requireMfaEnrollment: true,
        mustChangePassword: true,
        subscriptionStatus: "GracePeriod",
        defaultRedirectPath: "/account/security",
      });

      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: tokenB,
        sessionPolicy: { requireMfaEnrollment: true, mustChangePassword: true },
        scope: { tenantId: "t-1" },
      });
      expect(boundAppStorageWrites).toBe(0);
      expect(boundStorageMap.get(STORAGE_KEYS.APP_STORE)).toBe(siblingPersistedApp);
      expect(getRecordedTokenSessionPolicy(tokenB)).toMatchObject({
        requireMfaEnrollment: true,
        mustChangePassword: true,
      });
    } finally {
      useAppStore.persist.setOptions({ storage: originalPersistStorage });
    }

    // 20. Storage `QuotaExceededError` reaching `useAppStore.persist` on `app-storage` commits the
    //     complete policy to in-memory store and returns `Result.ok` without revoking the accepted
    //     session; if a setter fails before mutating memory, recovery stays open without revocation.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    storageMap.set(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({
        state: {
          isAuthenticated: true,
          user: { id: "u-1", tenantId: "t-1", username: "user" },
        },
      }),
    );
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
      mustChangePassword: false,
      requireMfaEnrollment: false,
      subscriptionStatus: null,
      defaultRedirectPath: "/overview",
    });
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    markAdoptedTokenPendingPolicyVerification(VALID_INITIAL_JWT);
    let quotaWriteAttempts = 0;
    const quotaFailingStorage: Storage = {
      get length() {
        return storageMap.size;
      },
      clear: () => {},
      getItem: (key: string) => (storageMap.has(key) ? storageMap.get(key)! : null),
      key: (idx: number) => Array.from(storageMap.keys())[idx] ?? null,
      removeItem: () => {},
      setItem: (key: string) => {
        if (key === STORAGE_KEYS.APP_STORE) quotaWriteAttempts += 1;
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      },
    };
    useAppStore.persist.setOptions({ storage: createJSONStorage(() => quotaFailingStorage) });
    try {
      const quotaNetworkRepo = new AuthRepository(
        makeAuthService(
          vi.fn().mockResolvedValue(
            LoginResponseModel.fromJson({
              success: true,
              accessToken: VALID_ROTATED_JWT,
              requireMfaEnrollment: true,
              mustChangePassword: true,
              subscriptionStatus: "GracePeriod",
              defaultRedirectPath: "/account/security",
            }),
          ),
        ),
      );
      const quotaRes = await quotaNetworkRepo.refreshToken();
      expect(quotaWriteAttempts).toBeGreaterThan(0);
      expect(quotaRes.kind).toBe("ok");
      expect(useAppStore.getState().subscriptionStatus).toBe("GracePeriod");
      expect(useAppStore.getState().mustChangePassword).toBe(true);
      expect(useAppStore.getState().requireMfaEnrollment).toBe(true);
      expect(useAppStore.getState().defaultRedirectPath).toBe("/account/security");
      expect(secureTokenService.getAccessToken()).toBe(VALID_ROTATED_JWT);
      expect(hasPendingAdoptedPolicyVerification(VALID_ROTATED_JWT)).toBe(false);
    } finally {
      useAppStore.persist.setOptions({ storage: originalPersistStorage });
    }

    // If a store setter throws before mutating memory, commitSessionPolicyToRestoredStore detects it
    // and AuthRepository falls back to transient recovery without revoking the token or storage.
    const failingTarget = {
      isAuthenticated: true,
      user: { id: "u-1" },
      mustChangePassword: false,
      requireMfaEnrollment: false,
      setMustChangePassword: () => {
        throw new Error("Memory mutation aborted");
      },
      setRequireMfaEnrollment: () => {
        throw new Error("Memory mutation aborted");
      },
    };
    const abortedCommit = commitSessionPolicyToRestoredStore(() => failingTarget, {
      mustChangePassword: true,
      requireMfaEnrollment: true,
    });
    expect(abortedCommit.memoryCommitted).toBe(false);
    expect(abortedCommit.storagePersistenceError).toBeInstanceOf(Error);

    vi.restoreAllMocks();
    storageMap = installMemoryLocalStorage();
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);

    // 21. Same-session token fence blocks BOTH late `200` flag overwrites AND late `401` DI
    //     `clearTokens()` eviction when sibling token B superseded token A in the same instance.
    for (const rejectWith401 of [true, false]) {
      resetSessionRefreshCoordinator();
      storageMap.clear();
      storageMap.set(
        STORAGE_KEYS.APP_STORE,
        JSON.stringify({
          state: {
            isAuthenticated: true,
            user: { id: "u-1", tenantId: "t-1", username: "user" },
          },
        }),
      );
      useAppStore.setState({
        isAuthenticated: true,
        principalType: "user",
        user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
        mustChangePassword: false,
        requireMfaEnrollment: false,
      });
      secureTokenService.setAccessToken(VALID_INITIAL_JWT);
      storageMap.set(
        "scr_auth_refresh_lease",
        JSON.stringify({ owner: "legacy-tab", expiresAt: Date.now() + 5_000 }),
      );
      let resolvePrincipalRace!: (val: unknown) => void;
      let rejectPrincipalRace!: (err: unknown) => void;
      const fencedRepo = new AuthRepository({
        refreshToken: vi.fn(),
        getCurrentPrincipal: vi.fn(
          () =>
            new Promise((resolve, reject) => {
              resolvePrincipalRace = resolve;
              rejectPrincipalRace = reject;
            }),
        ),
      } as unknown as IAuthService);
      const racePromise = fencedRepo.refreshToken();
      setTimeout(() => {
        storageMap.delete("scr_auth_refresh_lease");
        (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
          type: "TOKEN_REFRESHED",
          accessToken: tokenA,
          scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
        });
      }, 10);
      await vi.waitFor(() => expect(resolvePrincipalRace).toBeTypeOf("function"));

      // Same-session sibling broadcast installs policy-bearing tokenB before A's /me settles.
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: tokenB,
        sessionPolicy: { requireMfaEnrollment: true, mustChangePassword: true },
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
      expect(useAppStore.getState().requireMfaEnrollment).toBe(true);
      expect(useAppStore.getState().mustChangePassword).toBe(true);

      if (rejectWith401) {
        rejectPrincipalRace(Object.assign(new Error("Token A revoked"), { status: 401 }));
      } else {
        resolvePrincipalRace({
          id: "u-1",
          username: "user",
          isTwoFactorEnabled: true,
          mustChangePassword: false,
          requireMfaEnrollment: false,
        });
      }
      const raceResult = await racePromise;
      expect(raceResult.kind).toBe("err");
      if (raceResult.kind === "err") {
        expect(isSupersededAuthFlightError(raceResult.error)).toBe(true);
      }
      // Model DI/adapter `clearTokens()` after failed refreshToken() returning Result.err:
      fencedRepo.clearTokens();
      expect(secureTokenService.getAccessToken()).toBe(tokenB);
      expect(useAppStore.getState().requireMfaEnrollment).toBe(true);
      expect(useAppStore.getState().mustChangePassword).toBe(true);
      expect(storageMap.has(STORAGE_KEYS.APP_STORE)).toBe(true);
    }

    // 22. Broadcast handler propagates `{ policyCommitFailed: true }` when a store setter throws
    //     before mutating memory, keeping `pendingPolicyVerificationToken` armed instead of clearing it.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
      mustChangePassword: false,
      requireMfaEnrollment: false,
    });
    // Ensure coordinator broadcast listener is registered by priming a single refresh cycle first.
    const primeRepo = new AuthRepository(
      makeAuthService(
        vi.fn().mockResolvedValue(
          LoginResponseModel.fromJson({
            success: true,
            accessToken: VALID_INITIAL_JWT,
            requireMfaEnrollment: false,
            mustChangePassword: false,
          }),
        ),
      ),
    );
    await primeRepo.refreshToken({ skipAdapterCleanupMarker: true });

    let receivedPolicyArg: unknown = "unset";
    let receivedMetaArg: { policyCommitFailed?: boolean } | undefined;
    const unsubProbe = authBroadcast.onTokenRefreshed((_tok, policy, _scope, meta) => {
      receivedPolicyArg = policy;
      receivedMetaArg = meta;
    });
    const setterSpy = vi
      .spyOn(useAppStore.getState(), "setRequireMfaEnrollment")
      .mockImplementation(() => {
        throw new Error("Simulated pre-mutation store failure");
      });
    try {
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: tokenB,
        sessionPolicy: { requireMfaEnrollment: true, mustChangePassword: true },
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
      expect(receivedPolicyArg).toBeUndefined();
      expect(receivedMetaArg).toEqual({ policyCommitFailed: true });
      expect(hasPendingAdoptedPolicyVerification(tokenB)).toBe(true);
      expect(getRecordedTokenSessionPolicy(tokenB)).toBeNull();
    } finally {
      setterSpy.mockRestore();
      unsubProbe();
    }

    // 23. ApiService MUST NOT replay queued requests with a rotated token whose policy is pending
    //     (e.g., MFA setter threw before mutating memory); preserves token and rejects transiently.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    storageMap.set(
      STORAGE_KEYS.APP_STORE,
      JSON.stringify({
        state: {
          isAuthenticated: true,
          user: { id: "u-1", tenantId: "t-1", username: "user" },
        },
      }),
    );
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
      mustChangePassword: false,
      requireMfaEnrollment: false,
    });
    secureTokenService.setAccessToken(VALID_INITIAL_JWT);
    const pendingPolicyRepo = new AuthRepository(
      makeAuthService(
        vi.fn().mockResolvedValue(
          LoginResponseModel.fromJson({
            success: true,
            accessToken: VALID_ROTATED_JWT,
            requireMfaEnrollment: true,
            mustChangePassword: false,
          }),
        ),
      ),
    );
    const mfaAbortSpy = vi
      .spyOn(useAppStore.getState(), "setRequireMfaEnrollment")
      .mockImplementation(() => {
        throw new Error("Simulated pre-mutation MFA setter abort");
      });
    try {
      const api = new ApiService("/api");
      const logoutSpy = vi.fn();
      api.setLogoutHandler(logoutSpy);
      api.setRefreshHandler(async () => {
        const res = await pendingPolicyRepo.refreshToken();
        if (res.kind === "ok") return secureTokenService.getAccessToken();
        pendingPolicyRepo.clearTokens();
        return null;
      });
      let adapterAttempts = 0;
      let rejectHeldPendingFastPath!: (err: unknown) => void;
      let heldPendingConfig: Record<string, unknown> | null = null;
      const seenPendingHeaders: string[] = [];
      const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
      instance.defaults.adapter = async (config) => {
        adapterAttempts += 1;
        seenPendingHeaders.push(String(config.headers?.Authorization ?? ""));
        if (config.url === "/v1/pending-fast-path") {
          heldPendingConfig = config as unknown as Record<string, unknown>;
          return new Promise((_resolve, reject) => {
            rejectHeldPendingFastPath = reject;
          });
        }
        throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: new AxiosHeaders(),
          config: config as never,
          data: {},
        });
      };

      // Dispatch a request carrying VALID_INITIAL_JWT and hold it at the adapter before token rotation.
      const heldPendingReq = api.get("/v1/pending-fast-path");
      await vi.waitFor(() => expect(rejectHeldPendingFastPath).toBeTypeOf("function"));

      await expect(api.get("/v1/protected-resource")).rejects.toMatchObject({
        isTransientAuthError: true,
      });
      expect(adapterAttempts).toBe(2);
      expect(logoutSpy).not.toHaveBeenCalled();
      expect(secureTokenService.getAccessToken()).toBe(VALID_ROTATED_JWT);
      expect(hasPendingAdoptedPolicyVerification(VALID_ROTATED_JWT)).toBe(true);

      // Now reject the held VALID_INITIAL_JWT request with its real config while VALID_ROTATED_JWT
      // is pending policy: the immediate fast-path MUST NOT replay with VALID_ROTATED_JWT.
      rejectHeldPendingFastPath(
        new AxiosError("Unauthorized", "ERR_BAD_REQUEST", heldPendingConfig as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: new AxiosHeaders(),
          config: heldPendingConfig as never,
          data: {},
        }),
      );
      await expect(heldPendingReq).rejects.toMatchObject({
        isTransientAuthError: true,
      });
      expect(adapterAttempts).toBe(2);
      expect(seenPendingHeaders).toEqual([
        `Bearer ${VALID_INITIAL_JWT}`,
        `Bearer ${VALID_INITIAL_JWT}`,
      ]);
      expect(logoutSpy).not.toHaveBeenCalled();
    } finally {
      mfaAbortSpy.mockRestore();
    }

    // 24. Verified sibling broadcast arriving while our refresh is in flight MUST still replay
    //     both the flight owner and queued 401 requests even when the in-flight refresh subsequently
    //     fails transiently (`503`), setting `lastOutcome = transient` after `lastOutcome = ok`,
    //     AND a held stale-token request replays immediately on Branch 1 without refreshing again.
    for (const throwFromRefreshHandler of [false, true]) {
      resetSessionRefreshCoordinator();
      storageMap.clear();
      storageMap.set(
        STORAGE_KEYS.APP_STORE,
        JSON.stringify({
          state: {
            isAuthenticated: true,
            user: { id: "u-1", tenantId: "t-1", username: "user" },
          },
        }),
      );
      useAppStore.setState({
        isAuthenticated: true,
        principalType: "user",
        user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
        mustChangePassword: false,
        requireMfaEnrollment: false,
      });
      secureTokenService.setAccessToken(VALID_INITIAL_JWT);

      let rejectInFlightRefresh!: (err: unknown) => void;
      let refreshHandlerCalls = 0;
      const inFlightRefreshRepo = new AuthRepository(
        makeAuthService(
          vi.fn(
            () =>
              new Promise((_resolve, reject) => {
                rejectInFlightRefresh = reject;
              }),
          ),
        ),
      );
      const api = new ApiService("/api");
      const logoutSpy = vi.fn();
      api.setLogoutHandler(logoutSpy);
      api.setRefreshHandler(async () => {
        refreshHandlerCalls += 1;
        const res = await inFlightRefreshRepo.refreshToken();
        if (res.kind === "ok") return secureTokenService.getAccessToken();
        inFlightRefreshRepo.clearTokens();
        if (throwFromRefreshHandler) {
          throw res.error;
        }
        return null;
      });

      const seenRequests: Array<{ url: string; auth: string }> = [];
      let rejectHeldFastPath!: (err: unknown) => void;
      let heldFastPathConfig: Record<string, unknown> | null = null;
      let heldFastPathDispatched = false;
      const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
      instance.defaults.adapter = async (config) => {
        const authHeader = String(config.headers?.Authorization ?? "");
        const url = String(config.url ?? "");
        seenRequests.push({ url, auth: authHeader });
        if (url === "/v1/fast-path-held" && !heldFastPathDispatched) {
          heldFastPathDispatched = true;
          heldFastPathConfig = config as unknown as Record<string, unknown>;
          return new Promise((_resolve, reject) => {
            rejectHeldFastPath = reject;
          });
        }
        if (authHeader === `Bearer ${tokenB}`) {
          return {
            data: { ok: true, url },
            status: 200,
            statusText: "OK",
            headers: new AxiosHeaders(),
            config,
          };
        }
        throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: new AxiosHeaders(),
          config: config as never,
          data: {},
        });
      };

      // Hold a request dispatched with VALID_INITIAL_JWT so we can prove the Branch 1 fast-path
      // genuinely replays a stale-bearer 401 with verified tokenB without invoking refreshHandler.
      const heldFastPathPromise = api.get("/v1/fast-path-held");
      await vi.waitFor(() => expect(rejectHeldFastPath).toBeTypeOf("function"));

      const reqPromise = api.get("/v1/protected-resource");
      await vi.waitFor(() => expect(rejectInFlightRefresh).toBeTypeOf("function"));

      // Queue a second 401 onto the active refresh flight before settling.
      const queuedReqPromise = api.get("/v1/protected-resource-2");
      await vi.waitFor(() =>
        expect(seenRequests.some((r) => r.url === "/v1/protected-resource-2")).toBe(true),
      );
      expect(refreshHandlerCalls).toBe(1);

      // Sibling broadcasts verified tokenB (commits policy, sets lastOutcome = ok) before our
      // in-flight refresh rejects with 503 (overwriting lastOutcome = transient).
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: tokenB,
        sessionPolicy: { requireMfaEnrollment: false, mustChangePassword: false },
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
      rejectInFlightRefresh(Object.assign(new Error("Upstream 503"), { status: 503 }));

      const [response1, response2] = await Promise.all([reqPromise, queuedReqPromise]);
      expect(response1).toEqual({ ok: true, url: "/v1/protected-resource" });
      expect(response2).toEqual({ ok: true, url: "/v1/protected-resource-2" });
      expect(isLastRefreshFailureTransient()).toBe(true);
      expect(hasPendingAdoptedPolicyVerification(tokenB)).toBe(false);
      expect(refreshHandlerCalls).toBe(1);
      expect(logoutSpy).not.toHaveBeenCalled();

      // Now reject the held VALID_INITIAL_JWT request with its real config: Branch 1 fast-path
      // replays ONCE with verified tokenB without calling refreshHandler again.
      rejectHeldFastPath(
        new AxiosError("Unauthorized", "ERR_BAD_REQUEST", heldFastPathConfig as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: new AxiosHeaders(),
          config: heldFastPathConfig as never,
          data: {},
        }),
      );
      const fastPathResponse = await heldFastPathPromise;
      expect(fastPathResponse).toEqual({ ok: true, url: "/v1/fast-path-held" });
      expect(refreshHandlerCalls).toBe(1);
      expect(seenRequests.filter((r) => r.url === "/v1/fast-path-held").map((r) => r.auth)).toEqual(
        [`Bearer ${VALID_INITIAL_JWT}`, `Bearer ${tokenB}`],
      );
    }

    // 25. Policy-less sibling broadcast arriving while ApiService owns an in-flight refresh
    //     (with `pendingWakeups.size === 0` and idle RouteGuard) MUST still arm the pending-policy
    //     gate and NEVER replay either the owner or queued 401 requests on `null` or rejection fallbacks.
    for (const throwFromRefreshHandler of [false, true]) {
      resetSessionRefreshCoordinator();
      storageMap.clear();
      storageMap.set(
        STORAGE_KEYS.APP_STORE,
        JSON.stringify({
          state: {
            isAuthenticated: true,
            user: { id: "u-1", tenantId: "t-1", username: "user" },
          },
        }),
      );
      useAppStore.setState({
        isAuthenticated: true,
        principalType: "user",
        user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
        mustChangePassword: false,
        requireMfaEnrollment: false,
      });
      secureTokenService.setAccessToken(VALID_INITIAL_JWT);

      let rejectPolicyLessFlight!: (err: unknown) => void;
      let policyLessRefreshCalls = 0;
      const policyLessRepo = new AuthRepository(
        makeAuthService(
          vi.fn(
            () =>
              new Promise((_resolve, reject) => {
                rejectPolicyLessFlight = reject;
              }),
          ),
        ),
      );
      const api = new ApiService("/api");
      const logoutSpy = vi.fn();
      api.setLogoutHandler(logoutSpy);
      api.setRefreshHandler(async () => {
        policyLessRefreshCalls += 1;
        const res = await policyLessRepo.refreshToken();
        if (res.kind === "ok") return secureTokenService.getAccessToken();
        policyLessRepo.clearTokens();
        if (throwFromRefreshHandler) {
          throw res.error;
        }
        return null;
      });

      const seenRequests: Array<{ url: string; auth: string }> = [];
      const instance = (api as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
      instance.defaults.adapter = async (config) => {
        seenRequests.push({
          url: String(config.url ?? ""),
          auth: String(config.headers?.Authorization ?? ""),
        });
        throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config as never, undefined, {
          status: 401,
          statusText: "Unauthorized",
          headers: new AxiosHeaders(),
          config: config as never,
          data: {},
        });
      };

      const reqPromise = api.get("/v1/protected-resource");
      await vi.waitFor(() => expect(rejectPolicyLessFlight).toBeTypeOf("function"));

      // Queue a second 401 onto the same blocked refresh flight.
      const queuedReqPromise = api.get("/v1/protected-resource-2");
      await vi.waitFor(() =>
        expect(seenRequests.some((r) => r.url === "/v1/protected-resource-2")).toBe(true),
      );
      expect(policyLessRefreshCalls).toBe(1);

      // Policy-less legacy sibling broadcast arrives while executeRefresh is in flight (pendingWakeups empty).
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: tokenB,
        scope: { tenantId: "t-1", principalUsername: "user", principalType: "user" },
      });
      expect(hasPendingAdoptedPolicyVerification(tokenB)).toBe(true);
      rejectPolicyLessFlight(Object.assign(new Error("Upstream 503"), { status: 503 }));

      await expect(reqPromise).rejects.toMatchObject({ isTransientAuthError: true });
      await expect(queuedReqPromise).rejects.toMatchObject({ isTransientAuthError: true });
      expect(seenRequests).toEqual([
        { url: "/v1/protected-resource", auth: `Bearer ${VALID_INITIAL_JWT}` },
        { url: "/v1/protected-resource-2", auth: `Bearer ${VALID_INITIAL_JWT}` },
      ]);
      expect(hasPendingAdoptedPolicyVerification(tokenB)).toBe(true);
      expect(secureTokenService.getAccessToken()).toBe(tokenB);
      expect(logoutSpy).not.toHaveBeenCalled();
    }

    // 26. Real AuthRepository.clearSessionOnLoginMount() MUST preserve shared
    //     localStorage["scr_auth_session_instance"] and ["app-storage"] whenever RouteGuard armed
    //     markLoginMountPreserveSiblingSession() OR a sibling owns a newer origin instance,
    //     while still clearing an owned single-tab session normally.
    resetSessionRefreshCoordinator();
    storageMap.clear();
    const siblingPersistedPayload = JSON.stringify({
      state: {
        isAuthenticated: true,
        user: { id: "u-1", tenantId: "t-1", username: "user" },
      },
    });
    storageMap.set("scr_auth_session_instance", "inst-sibling-live");
    storageMap.set(STORAGE_KEYS.APP_STORE, siblingPersistedPayload);
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "user" } as never,
    });
    authBroadcast.setSessionInstanceId(null);

    let loginMountAppStoreWrites = 0;
    const origPersistStorage = useAppStore.persist.getOptions().storage;
    const trackingStorage: Storage = {
      get length() {
        return storageMap.size;
      },
      clear: () => storageMap.clear(),
      key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
      getItem: (key: string) => storageMap.get(key) ?? null,
      removeItem: (key: string) => {
        storageMap.delete(key);
      },
      setItem: (key: string, val: string) => {
        if (key === STORAGE_KEYS.APP_STORE) loginMountAppStoreWrites += 1;
        storageMap.set(key, val);
      },
    };
    useAppStore.persist.setOptions({ storage: createJSONStorage(() => trackingStorage) });
    try {
      const loginMountRepo = new AuthRepository(makeAuthService(vi.fn()));

      // Case A: RouteGuard armed markLoginMountPreserveSiblingSession() on /login release
      // (including React StrictMode double-mount calling clearSessionOnLoginMount twice).
      markLoginMountPreserveSiblingSession();
      loginMountRepo.clearSessionOnLoginMount();
      loginMountRepo.clearSessionOnLoginMount();
      expect(loginMountAppStoreWrites).toBe(0);
      expect(storageMap.get("scr_auth_session_instance")).toBe("inst-sibling-live");
      expect(storageMap.get(STORAGE_KEYS.APP_STORE)).toBe(siblingPersistedPayload);
      expect(useAppStore.getState().isAuthenticated).toBe(true);
      clearLoginMountPreserveSiblingSession();

      // Case B: Active tab held an older instance while sibling rotated origin to inst-sibling-live.
      authBroadcast.setSessionInstanceId("inst-older-tab");
      storageMap.set("scr_auth_session_instance", "inst-sibling-live");
      loginMountRepo.clearSessionOnLoginMount();
      expect(loginMountAppStoreWrites).toBe(0);
      expect(storageMap.get("scr_auth_session_instance")).toBe("inst-sibling-live");
      expect(storageMap.get(STORAGE_KEYS.APP_STORE)).toBe(siblingPersistedPayload);

      // Case C: Single-tab owned session still clears normally on /login mount.
      authBroadcast.setSessionInstanceId("inst-owned-tab");
      storageMap.set("scr_auth_session_instance", "inst-owned-tab");
      loginMountRepo.clearSessionOnLoginMount();
      expect(storageMap.has("scr_auth_session_instance")).toBe(false);
      expect(useAppStore.getState().isAuthenticated).toBe(false);
    } finally {
      useAppStore.persist.setOptions({ storage: origPersistStorage });
    }
  });
});
