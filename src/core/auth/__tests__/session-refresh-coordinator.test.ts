/**
 * Cross-tab single-flight refresh coordination, Web Locks / lease mutex fallback,
 * transient vs terminal auth classification, and BroadcastChannel scope isolation tests.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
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
  } as unknown as Storage;
}

function installSharedLockManager(): { request: ReturnType<typeof vi.fn> } {
  let queue: Promise<void> = Promise.resolve();
  const request = vi.fn(
    async (_name: string, _options: unknown, callback?: () => Promise<unknown>) => {
      const fn = typeof _options === "function" ? (_options as () => Promise<unknown>) : callback!;
      const run = queue.then(() => fn());
      queue = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
  );
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });
  return { request };
}

function installSharedBroadcastChannelBus(): void {
  const listeners = new Set<(event: MessageEvent) => void>();
  class FakeBroadcastChannel {
    onmessage: ((event: MessageEvent) => void) | null = null;
    private readonly bound: (event: MessageEvent) => void;
    constructor(_name: string) {
      this.bound = (event: MessageEvent) => {
        this.onmessage?.(event);
      };
      listeners.add(this.bound);
    }
    postMessage(data: unknown): void {
      const msg = { data } as MessageEvent;
      for (const listener of listeners) {
        if (listener !== this.bound) listener(msg);
      }
    }
    close(): void {
      listeners.delete(this.bound);
    }
  }
  vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel);
}

describe("auth-failure-classifier", () => {
  afterEach(() => vi.restoreAllMocks());

  it("classifies 429 w/ Retry-After, 5xx, network, and offline errors as transient", async () => {
    const { classifyAuthSessionFailure, parseRetryAfterMs, toTransientAuthRefreshError } =
      await import("@core/auth/auth-failure-classifier");

    expect(
      classifyAuthSessionFailure({
        status: 429,
        response: { status: 429, headers: { "retry-after": "7" } },
      }),
    ).toMatchObject({ kind: "transient", reason: "rate_limited", status: 429, retryAfterMs: 7000 });
    expect(parseRetryAfterMs({ details: { retryAfterSeconds: 999 } })).toBe(120_000);

    for (const status of [408, 500, 502, 503, 504, 522]) {
      expect(classifyAuthSessionFailure({ status })).toMatchObject({
        kind: "transient",
        reason: "server_error",
        status,
      });
    }
    expect(classifyAuthSessionFailure({ code: "ERR_NETWORK" })).toMatchObject({
      kind: "transient",
      reason: "network",
      code: "ERR_NETWORK",
    });
    expect(classifyAuthSessionFailure(new TypeError("Failed to fetch"))).toMatchObject({
      kind: "transient",
      reason: "network",
    });

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(classifyAuthSessionFailure(new Error("Socket closed"))).toMatchObject({
      kind: "transient",
      reason: "offline",
      isOffline: true,
    });

    const wrapped = toTransientAuthRefreshError({ status: 429, retryAfterMs: 3500 });
    expect(wrapped.isTransientAuthError).toBe(true);
    expect(wrapped.status).toBe(429);
    expect(wrapped.retryAfterMs).toBe(3500);
  });

  it("classifies 401, 403, and revocation codes as terminal_revoked", async () => {
    const { classifyAuthSessionFailure } = await import("@core/auth/auth-failure-classifier");
    expect(classifyAuthSessionFailure({ status: 401 })).toMatchObject({
      kind: "terminal_revoked",
      reason: "unauthorized",
      status: 401,
    });
    expect(classifyAuthSessionFailure({ status: 403 })).toMatchObject({
      kind: "terminal_revoked",
      reason: "revoked",
      status: 403,
    });
    for (const code of ["AUTH_INVALID_REFRESH_TOKEN", "SESSION_REVOKED", "REFRESH_TOKEN_REUSED"]) {
      expect(classifyAuthSessionFailure({ code })).toMatchObject({
        kind: "terminal_revoked",
        reason: "revoked",
        code,
      });
    }
  });
});

describe("SessionRefreshCoordinator & cross-tab BroadcastChannel isolation", () => {
  beforeEach(() => {
    vi.resetModules();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: createMemoryStorage(),
    });
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("deduplicates concurrent in-tab triggers onto a single network refresh", async () => {
    installSharedLockManager();
    installSharedBroadcastChannelBus();
    const { coordinateSessionRefresh, resetSessionRefreshCoordinator } =
      await import("@core/auth/session-refresh-coordinator");
    resetSessionRefreshCoordinator();

    let resolveFlight!: (val: { accessToken: string; value: string }) => void;
    const executeRefresh = vi.fn(
      () => new Promise<{ accessToken: string; value: string }>((r) => (resolveFlight = r)),
    );

    const p1 = coordinateSessionRefresh({ executeRefresh });
    const p2 = coordinateSessionRefresh({ executeRefresh });
    await vi.waitFor(() => expect(executeRefresh).toHaveBeenCalledTimes(1));

    resolveFlight({ accessToken: "tok-single-flight", value: "ok" });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ source: "network", accessToken: "tok-single-flight", value: "ok" });
    expect(r2).toEqual(r1);
    resetSessionRefreshCoordinator();
  });

  it("serializes two independent tabs via Web Locks and adopts cross-tab token with 1 network call", async () => {
    const { request } = installSharedLockManager();
    installSharedBroadcastChannelBus();

    const tabA = await import("@core/auth/session-refresh-coordinator");
    tabA.resetSessionRefreshCoordinator();
    vi.resetModules();
    const tabB = await import("@core/auth/session-refresh-coordinator");
    tabB.resetSessionRefreshCoordinator();

    let releaseTabA!: (v: { accessToken: string; value: string }) => void;
    const tabARefresh = vi.fn(
      () => new Promise<{ accessToken: string; value: string }>((r) => (releaseTabA = r)),
    );
    const tabBRefresh = vi.fn(async () => ({ accessToken: "tok-b-should-not-run", value: "b" }));

    const flightA = tabA.coordinateSessionRefresh({
      executeRefresh: tabARefresh,
      scope: { tenantId: "tenant-1", principalUsername: "coach@scripe" },
    });
    const flightB = tabB.coordinateSessionRefresh({
      executeRefresh: tabBRefresh,
      scope: { tenantId: "tenant-1", principalUsername: "coach@scripe" },
    });

    await vi.waitFor(() => expect(tabARefresh).toHaveBeenCalledTimes(1));
    releaseTabA({ accessToken: "tok-rotated-tab-a", value: "done" });

    const [resA, resB] = await Promise.all([flightA, flightB]);
    expect(request).toHaveBeenCalledTimes(2);
    expect(resA).toEqual({ source: "network", accessToken: "tok-rotated-tab-a", value: "done" });
    expect(resB).toEqual({ source: "adopted_cross_tab", accessToken: "tok-rotated-tab-a" });
    expect(tabBRefresh).not.toHaveBeenCalled();

    tabA.resetSessionRefreshCoordinator();
    tabB.resetSessionRefreshCoordinator();
  });

  it("falls back to localStorage lease mutex when navigator.locks is absent and reclaims expired leases", async () => {
    Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
    installSharedBroadcastChannelBus();

    const { coordinateSessionRefresh, resetSessionRefreshCoordinator } =
      await import("@core/auth/session-refresh-coordinator");
    resetSessionRefreshCoordinator();
    window.localStorage.setItem(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "crashed-tab", expiresAt: Date.now() - 100 }),
    );

    const executeRefresh = vi.fn(async () => ({ accessToken: "tok-lease-recovered", value: "ok" }));
    const res = await coordinateSessionRefresh({ executeRefresh, leaseTtlMs: 250 });

    expect(res).toEqual({ source: "network", accessToken: "tok-lease-recovered", value: "ok" });
    expect(executeRefresh).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem("scr_auth_refresh_lease")).toBeNull();
    resetSessionRefreshCoordinator();
  });

  it("aborts queued lock holder as SESSION_REVOKED when sibling tab broadcasts LOGOUT", async () => {
    installSharedLockManager();
    installSharedBroadcastChannelBus();

    const tabACoord = await import("@core/auth/session-refresh-coordinator");
    const { authBroadcast: tabABroadcast } = await import("@core/common/broadcast-auth");
    tabACoord.resetSessionRefreshCoordinator();

    vi.resetModules();
    const tabBCoord = await import("@core/auth/session-refresh-coordinator");
    tabBCoord.resetSessionRefreshCoordinator();

    let releaseTabA!: () => void;
    const holdLock = new Promise<{ accessToken: string; value: string }>((r) => {
      releaseTabA = () => r({ accessToken: "unused", value: "x" });
    });

    const pA = tabACoord.coordinateSessionRefresh({ executeRefresh: () => holdLock });
    const tabBRefresh = vi.fn(async () => ({ accessToken: "must-not-run", value: "y" }));
    const pB = tabBCoord.coordinateSessionRefresh({ executeRefresh: tabBRefresh });

    tabABroadcast.broadcastLogout({ tenantId: "tenant-1" });
    releaseTabA();

    await pA;
    await expect(pB).rejects.toMatchObject({ status: 401, code: "SESSION_REVOKED" });
    expect(tabBRefresh).not.toHaveBeenCalled();

    tabACoord.resetSessionRefreshCoordinator();
    tabBCoord.resetSessionRefreshCoordinator();
  });

  it("matches compatible tenant & principalUsername even when AEAD user.id ciphertexts differ", async () => {
    installSharedBroadcastChannelBus();
    const { authBroadcast: sender } = await import("@core/common/broadcast-auth");
    vi.resetModules();
    const { authBroadcast: receiver } = await import("@core/common/broadcast-auth");
    const { useAppStore } = await import("@core/store/useAppStore");
    useAppStore.setState({
      user: { id: "aead-id-tab-b", tenantId: "tenant-1", username: "admin@scripe" } as never,
    });

    const received: string[] = [];
    const unsub = receiver.onTokenRefreshed((token) => received.push(token));
    sender.broadcastTokenRefreshed("tok-compatible", undefined, {
      tenantId: "tenant-1",
      principalId: "aead-id-tab-a",
      principalUsername: "admin@scripe",
    });
    sender.broadcastTokenRefreshed("tok-wrong-tenant", undefined, {
      tenantId: "tenant-2",
      principalUsername: "admin@scripe",
    });

    expect(received).toEqual(["tok-compatible"]);
    unsub();
  });
});
