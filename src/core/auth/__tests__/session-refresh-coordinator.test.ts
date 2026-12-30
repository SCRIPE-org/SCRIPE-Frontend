/**
 * Cross-tab single-flight refresh coordination, Web Locks / lease mutex fallback,
 * delayed BroadcastChannel IPC adoption, and BroadcastChannel scope isolation tests.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const originalLocksDescriptor = Object.getOwnPropertyDescriptor(navigator, "locks");
const originalStorageDescriptor = Object.getOwnPropertyDescriptor(window, "localStorage");

function restoreDescriptor(
  target: object,
  key: string,
  desc: PropertyDescriptor | undefined,
): void {
  if (desc) Object.defineProperty(target, key, desc);
  else delete (target as Record<string, unknown>)[key];
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: vi.fn(() => store.clear()),
    getItem: vi.fn((key: string) => (store.has(key) ? store.get(key)! : null)),
    key: vi.fn((index: number) => Array.from(store.keys())[index] ?? null),
    removeItem: vi.fn((key: string) => void store.delete(key)),
    setItem: vi.fn((key: string, value: string) => void store.set(key, String(value))),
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

function installSharedBroadcastChannelBus(asyncDelayMs = 0): void {
  const listeners = new Set<(event: MessageEvent) => void>();
  class FakeBroadcastChannel {
    onmessage: ((event: MessageEvent) => void) | null = null;
    private readonly bound: (event: MessageEvent) => void;
    constructor(_name: string) {
      this.bound = (event: MessageEvent) => this.onmessage?.(event);
      listeners.add(this.bound);
    }
    postMessage(data: unknown): void {
      const msg = { data } as MessageEvent;
      const dispatch = () => {
        for (const listener of listeners) {
          if (listener !== this.bound) listener(msg);
        }
      };
      if (asyncDelayMs > 0) setTimeout(dispatch, asyncDelayMs);
      else dispatch();
    }
    close(): void {
      listeners.delete(this.bound);
    }
  }
  vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel);
}

describe("SessionRefreshCoordinator & cross-tab BroadcastChannel isolation", () => {
  beforeEach(() => {
    vi.resetModules();
    sessionStorage.clear();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: createMemoryStorage(),
    });
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    restoreDescriptor(navigator, "locks", originalLocksDescriptor);
    restoreDescriptor(window, "localStorage", originalStorageDescriptor);
  });

  it("releases session generation listeners on unmount and ignores repeated login events", async () => {
    installSharedBroadcastChannelBus();
    const coord = await import("@core/auth/session-refresh-coordinator");
    const { authBroadcast } = await import("@core/common/broadcast-auth");
    const notify = vi.fn();
    const unsubscribe = coord.subscribeSessionAuthGeneration(notify);

    authBroadcast.reconcileSessionInstanceId("2.user", { invalidateActiveFlights: true });
    authBroadcast.reconcileSessionInstanceId("2.user", { invalidateActiveFlights: true });
    expect(notify).toHaveBeenCalledTimes(1);
    coord.resetSessionRefreshCoordinator();
    expect(notify).toHaveBeenCalledTimes(2);

    unsubscribe();
    coord.recordRefreshSuccess();
    expect(notify).toHaveBeenCalledTimes(2);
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

  it("serializes two independent tabs via Web Locks and adopts synchronous cross-tab token", async () => {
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
    const tabBRefresh = vi.fn(async () => ({ accessToken: "tok-b-unused", value: "b" }));
    const flightA = tabA.coordinateSessionRefresh({
      executeRefresh: tabARefresh,
      scope: { tenantId: "t1", principalUsername: "u1" },
    });
    const flightB = tabB.coordinateSessionRefresh({
      executeRefresh: tabBRefresh,
      scope: { tenantId: "t1", principalUsername: "u1" },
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

  it("waits briefly for delayed BroadcastChannel delivery after Web Locks handoff via refresh epoch", async () => {
    installSharedLockManager();
    installSharedBroadcastChannelBus(20);
    const tabA = await import("@core/auth/session-refresh-coordinator");
    tabA.resetSessionRefreshCoordinator();
    vi.resetModules();
    const tabB = await import("@core/auth/session-refresh-coordinator");
    tabB.resetSessionRefreshCoordinator();

    let releaseTabA!: (v: { accessToken: string; value: string }) => void;
    const tabARefresh = vi.fn(
      () => new Promise<{ accessToken: string; value: string }>((r) => (releaseTabA = r)),
    );
    const tabBRefresh = vi.fn(async () => ({
      accessToken: "tok-b-replay-must-not-run",
      value: "b",
    }));

    const flightA = tabA.coordinateSessionRefresh({
      executeRefresh: tabARefresh,
      scope: { tenantId: "t1", principalUsername: "u1" },
    });
    const flightB = tabB.coordinateSessionRefresh({
      executeRefresh: tabBRefresh,
      scope: { tenantId: "t1", principalUsername: "u1" },
      broadcastGraceMs: 250,
    });

    await vi.waitFor(() => expect(tabARefresh).toHaveBeenCalledTimes(1));
    releaseTabA({ accessToken: "tok-async-ipc", value: "ok" });

    const [resA, resB] = await Promise.all([flightA, flightB]);
    expect(resA.accessToken).toBe("tok-async-ipc");
    expect(resB).toEqual({ source: "adopted_cross_tab", accessToken: "tok-async-ipc" });
    expect(tabBRefresh).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("scr_auth_refresh_epoch")).not.toContain("tok-async-ipc");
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
    const holdLock = new Promise<{ accessToken: string; value: string }>(
      (r) => (releaseTabA = () => r({ accessToken: "unused", value: "x" })),
    );
    const pA = tabACoord.coordinateSessionRefresh({ executeRefresh: () => holdLock });
    const tabBRefresh = vi.fn(async () => ({ accessToken: "must-not-run", value: "y" }));
    const pB = tabBCoord.coordinateSessionRefresh({ executeRefresh: tabBRefresh });

    tabABroadcast.broadcastLogout({ tenantId: "t1" });
    releaseTabA();
    await pA;
    await expect(pB).rejects.toMatchObject({ status: 401, code: "SESSION_REVOKED" });
    expect(tabBRefresh).not.toHaveBeenCalled();
    tabACoord.resetSessionRefreshCoordinator();
    tabBCoord.resetSessionRefreshCoordinator();
  });

  it.each([
    ["user", "customer_account"],
    ["customer_account", "user"],
    ["user", null],
  ] as const)(
    "ignores a stale %s tab key when the store family is %s",
    async (keyType, principalType) => {
      installSharedBroadcastChannelBus();
      const { authBroadcast: sender } = await import("@core/common/broadcast-auth");
      vi.resetModules();
      const { authBroadcast: receiver } = await import("@core/common/broadcast-auth");
      const { useAppStore } = await import("@core/store/useAppStore");
      const { secureTokenService } = await import("@core/common/secure-token-service");
      const { setActivePrincipalKey } = await import("@core/common/active-principal");
      useAppStore.setState({
        isAuthenticated: true,
        principalType,
        mustChangePassword: false,
        user: { id: "one", tenantId: "org", username: "same" } as never,
      });
      setActivePrincipalKey(`v2:${keyType}:org:one`);
      secureTokenService.setAccessToken("current");
      const received = vi.fn();
      const unsubscribe = receiver.onTokenRefreshed(received);
      try {
        sender.broadcastTokenRefreshed(
          "stale",
          undefined,
          {
            tenantId: "org",
            principalId: "one",
            principalUsername: "same",
            principalType: keyType,
          },
          { mustChangePassword: true },
        );
        expect(secureTokenService.getAccessToken()).toBe("current");
        expect(useAppStore.getState().mustChangePassword).toBe(false);
        expect(received).not.toHaveBeenCalled();
      } finally {
        unsubscribe();
        setActivePrincipalKey(null);
        secureTokenService.clearTokens();
      }
    },
  );

  it("rejects missing and conflicting families before starting or joining a scoped refresh", async () => {
    installSharedLockManager();
    const { coordinateSessionRefresh, resetSessionRefreshCoordinator } =
      await import("@core/auth/session-refresh-coordinator");
    resetSessionRefreshCoordinator();
    const identity = { principalId: "one", tenantId: "org" };
    const executeRefresh = vi.fn(async () => ({ accessToken: "one-token", value: "ok" }));
    const request = (principalType?: string) =>
      coordinateSessionRefresh({ scope: { ...identity, principalType }, executeRefresh });
    await expect(request()).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(executeRefresh).not.toHaveBeenCalled();
    const first = request("user");
    const same = request("user");
    const other = request("customer_account");
    const untyped = request();
    await Promise.all([
      expect(other).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" }),
      expect(untyped).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" }),
      expect(first).resolves.toMatchObject({ accessToken: "one-token" }),
      expect(same).resolves.toMatchObject({ accessToken: "one-token" }),
    ]);
    expect(executeRefresh).toHaveBeenCalledTimes(1);
    resetSessionRefreshCoordinator();
  });

  it("matches compatible tenant & principalUsername even when AEAD user.id ciphertexts differ", async () => {
    installSharedBroadcastChannelBus();
    const { authBroadcast: sender } = await import("@core/common/broadcast-auth");
    vi.resetModules();
    const { authBroadcast: receiver } = await import("@core/common/broadcast-auth");
    const { useAppStore } = await import("@core/store/useAppStore");
    useAppStore.setState({
      principalType: "user",
      user: { id: "aead-id-tab-b", tenantId: "tenant-1", username: "user@scripe" } as never,
    });

    const received: string[] = [];
    const unsub = receiver.onTokenRefreshed((token) => received.push(token));
    sender.broadcastTokenRefreshed("tok-compatible", undefined, {
      principalType: "user",
      tenantId: "tenant-1",
      principalId: "aead-id-tab-a",
      principalUsername: "user@scripe",
    });
    sender.broadcastTokenRefreshed("tok-wrong-tenant", undefined, {
      principalType: "user",
      tenantId: "tenant-2",
      principalUsername: "user@scripe",
    });
    for (const principalType of ["customer_account", undefined, "unknown"]) {
      sender.broadcastTokenRefreshed("tok-wrong-family", undefined, {
        tenantId: "tenant-1",
        principalId: "aead-id-tab-a",
        principalUsername: "user@scripe",
        principalType,
      });
    }
    expect(received).toEqual(["tok-compatible"]);
    unsub();
  });

  it("does not steal another tab's live lease on reset, never retries fn() on rejection/timeout, and renews heartbeat during slow refreshes", async () => {
    Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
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
    const flightA = tabA.coordinateSessionRefresh({
      executeRefresh: tabARefresh,
      leaseTtlMs: 90,
      broadcastGraceMs: 25,
    });
    await vi.waitFor(() => expect(tabARefresh).toHaveBeenCalledTimes(1));

    // Resetting Tab B must NOT wipe Tab A's active cross-tab lease.
    tabB.resetSessionRefreshCoordinator();
    expect(window.localStorage.getItem("scr_auth_refresh_lease")).not.toBeNull();

    // Wait longer than leaseTtlMs (90ms) while Tab A is still executing: heartbeat must keep Tab B out.
    const tabBRefresh = vi.fn(async () => ({ accessToken: "must-not-execute", value: "b" }));
    await expect(
      tabB.coordinateSessionRefresh({ executeRefresh: tabBRefresh, leaseTtlMs: 110 }),
    ).rejects.toMatchObject({ isTransientAuthError: true });
    expect(tabBRefresh).not.toHaveBeenCalled();

    releaseTabA({ accessToken: "tok-slow-live-refresh", value: "ok" });
    await expect(flightA).resolves.toMatchObject({ accessToken: "tok-slow-live-refresh" });

    // Rejection from executeRefresh in storage-lease fallback must NOT invoke executeRefresh twice.
    const failingRefresh = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("429"), { status: 429 }));
    await expect(
      tabB.coordinateSessionRefresh({ executeRefresh: failingRefresh, leaseTtlMs: 100 }),
    ).rejects.toMatchObject({ status: 429 });
    expect(failingRefresh).toHaveBeenCalledTimes(1);

    tabA.resetSessionRefreshCoordinator();
    tabB.resetSessionRefreshCoordinator();
  });

  it("aborts hung Web Lock acquisition with transient failure instead of executing unlocked", async () => {
    installSharedBroadcastChannelBus();
    const request = vi.fn(
      (_name: string, options: { signal?: AbortSignal }) =>
        new Promise((_, reject) => {
          options.signal?.addEventListener("abort", () => {
            reject(options.signal?.reason ?? new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });

    const { coordinateSessionRefresh, resetSessionRefreshCoordinator } =
      await import("@core/auth/session-refresh-coordinator");
    resetSessionRefreshCoordinator();

    const executeRefresh = vi.fn(async () => ({ accessToken: "must-not-run", value: "ok" }));
    await expect(
      coordinateSessionRefresh({ executeRefresh, leaseTtlMs: 40 }),
    ).rejects.toMatchObject({ isTransientAuthError: true });
    expect(executeRefresh).not.toHaveBeenCalled();
    resetSessionRefreshCoordinator();
  });

  it("supersedes in-flight refreshes on reset or new login without writing tokens or broadcasting, and propagates sessionPolicy", async () => {
    installSharedLockManager();
    installSharedBroadcastChannelBus();
    const tabA = await import("@core/auth/session-refresh-coordinator");
    const { secureTokenService } = await import("@core/common/secure-token-service");
    const { authBroadcast } = await import("@core/common/broadcast-auth");
    tabA.resetSessionRefreshCoordinator();
    secureTokenService.clearTokens();

    let resolveSlowRefresh!: (v: { accessToken: string; value: string }) => void;
    const slowRefresh = vi.fn(
      () => new Promise<{ accessToken: string; value: string }>((r) => (resolveSlowRefresh = r)),
    );
    const broadcastSpy = vi.spyOn(authBroadcast, "broadcastTokenRefreshed");

    const staleFlight = tabA.coordinateSessionRefresh({ executeRefresh: slowRefresh });
    await vi.waitFor(() => expect(slowRefresh).toHaveBeenCalledTimes(1));

    // Simulate new login/reset superseding the in-flight refresh.
    tabA.recordRefreshSuccess();
    secureTokenService.setAccessToken("tok-fresh-login");
    resolveSlowRefresh({ accessToken: "tok-stale-old-session", value: "stale" });

    await expect(staleFlight).rejects.toMatchObject({
      status: 401,
      code: "SESSION_SUPERSEDED",
      isSupersededAuthFlight: true,
    });
    expect(secureTokenService.getAccessToken()).toBe("tok-fresh-login");
    expect(broadcastSpy).not.toHaveBeenCalled();

    // Propagates winning sessionPolicy metadata across cross-tab adoption.
    vi.resetModules();
    const tabB = await import("@core/auth/session-refresh-coordinator");
    tabB.resetSessionRefreshCoordinator();
    const { authBroadcast: tabABroadcast } = await import("@core/common/broadcast-auth");
    vi.spyOn(tabABroadcast, "broadcastTokenRefreshed");

    const resAdopted = await Promise.all([
      tabA.coordinateSessionRefresh({
        scope: { tenantId: "t1", principalUsername: "u1" },
        executeRefresh: async () => ({
          accessToken: "tok-policy-win",
          value: "ok",
          sessionPolicy: { requireMfaEnrollment: true, mustChangePassword: false },
        }),
      }),
      tabB.coordinateSessionRefresh({
        scope: { tenantId: "t1", principalUsername: "u1" },
        executeRefresh: async () => ({ accessToken: "unused", value: "unused" }),
      }),
    ]);
    expect(resAdopted[1]).toEqual({
      source: "adopted_cross_tab",
      accessToken: "tok-policy-win",
      sessionPolicy: { requireMfaEnrollment: true, mustChangePassword: false },
    });

    tabA.resetSessionRefreshCoordinator();
    tabB.resetSessionRefreshCoordinator();
  });

  it("fences rejected refreshes after replacement login, bounds hung execution with AbortSignal, and enforces scope on fallback adoption", async () => {
    installSharedLockManager();
    installSharedBroadcastChannelBus();
    const coord = await import("@core/auth/session-refresh-coordinator");
    coord.resetSessionRefreshCoordinator();

    // 1. Rejected refresh (503) after replacement login must throw SESSION_SUPERSEDED without overwriting ok state.
    let rejectStale!: (err: unknown) => void;
    const staleRejectFlight = coord.coordinateSessionRefresh({
      executeRefresh: () => new Promise((_, reject) => (rejectStale = reject)),
    });
    await vi.waitFor(() => expect(rejectStale).toBeTypeOf("function"));
    coord.recordRefreshSuccess();
    rejectStale(Object.assign(new Error("Upstream 503"), { status: 503 }));
    await expect(staleRejectFlight).rejects.toMatchObject({
      status: 401,
      code: "SESSION_SUPERSEDED",
      isSupersededAuthFlight: true,
    });
    expect(coord.getLastRefreshOutcome()?.kind).toBe("ok");

    // 2. Rejected refresh in same generation preserves the original error.
    await expect(
      coord.coordinateSessionRefresh({
        executeRefresh: async () => {
          throw Object.assign(new Error("Gateway 503"), { status: 503 });
        },
      }),
    ).rejects.toMatchObject({ status: 503, message: "Gateway 503" });

    // 3. Hung execution triggers AbortSignal and fails transiently without wedging later retries.
    let observedSignal: AbortSignal | undefined;
    await expect(
      coord.coordinateSessionRefresh({
        executionTimeoutMs: 40,
        executeRefresh: (signal) => {
          observedSignal = signal;
          return new Promise(() => {});
        },
      }),
    ).rejects.toMatchObject({ isTransientAuthError: true, code: "ECONNABORTED" });
    expect(observedSignal?.aborted).toBe(true);

    // 4. Active-token fallback enforces scope when waiting at lock acquisition (lastBroadcastToken stale/ineligible).
    installSharedLockManager();
    const { secureTokenService } = await import("@core/common/secure-token-service");
    const dateNowSpy = vi.spyOn(Date, "now");

    // Seed Tenant A's coordinated token at t=1500 so its lastBroadcastToken has receivedAt=1500.
    dateNowSpy.mockReturnValue(1_500);
    const tenantARes = await coord.coordinateSessionRefresh({
      scope: { tenantId: "tenant-a", principalUsername: "alice" },
      executeRefresh: async () => ({ accessToken: "tok-tenant-a", value: "ok" }),
    });
    expect(tenantARes.accessToken).toBe("tok-tenant-a");

    // Differing scope (Tenant B) waits at lock acquisition with tokenBeforeWait="tok-initial" and waitStartedAt=2000;
    // active token is updated to "tok-tenant-a" while locked so ONLY active-token fallback is eligible.
    let releaseLockA!: () => void;
    void navigator.locks.request(
      "scr_auth_refresh_mutex",
      () => new Promise<void>((r) => (releaseLockA = r)),
    );
    await vi.waitFor(() => expect(releaseLockA).toBeTypeOf("function"));

    secureTokenService.setAccessToken("tok-initial");
    dateNowSpy.mockReturnValue(2_000);
    const tenantBRefresh = vi.fn(async () => ({ accessToken: "tok-tenant-b", value: "ok" }));
    const tenantBFlight = coord.coordinateSessionRefresh({
      scope: { tenantId: "tenant-b", principalUsername: "bob" },
      executeRefresh: tenantBRefresh,
    });
    secureTokenService.setAccessToken("tok-tenant-a");
    dateNowSpy.mockReturnValue(2_001);
    releaseLockA();

    const tenantBRes = await tenantBFlight;
    expect(tenantBRefresh).toHaveBeenCalledTimes(1);
    expect(tenantBRes).toMatchObject({ source: "network", accessToken: "tok-tenant-b" });

    // Re-seed Tenant A at t=3000 and prove a MATCHING scope under the exact same active-token-only fallback adopts it.
    dateNowSpy.mockReturnValue(3_000);
    await coord.coordinateSessionRefresh({
      scope: { tenantId: "tenant-a", principalUsername: "alice" },
      executeRefresh: async () => ({ accessToken: "tok-tenant-a-2", value: "ok" }),
    });

    let releaseLockB!: () => void;
    void navigator.locks.request(
      "scr_auth_refresh_mutex",
      () => new Promise<void>((r) => (releaseLockB = r)),
    );
    await vi.waitFor(() => expect(releaseLockB).toBeTypeOf("function"));

    secureTokenService.setAccessToken("tok-initial");
    dateNowSpy.mockReturnValue(4_000);
    const tenantA2Refresh = vi.fn(async () => ({
      accessToken: "tok-tenant-a-unused",
      value: "ok",
    }));
    const tenantA2Flight = coord.coordinateSessionRefresh({
      scope: { tenantId: "tenant-a", principalUsername: "alice" },
      executeRefresh: tenantA2Refresh,
    });
    secureTokenService.setAccessToken("tok-tenant-a-2");
    dateNowSpy.mockReturnValue(4_001);
    releaseLockB();

    const tenantA2Res = await tenantA2Flight;
    expect(tenantA2Refresh).not.toHaveBeenCalled();
    expect(tenantA2Res).toMatchObject({
      source: "adopted_cross_tab",
      accessToken: "tok-tenant-a-2",
    });
    dateNowSpy.mockRestore();

    // 5. Same-ms incoming sibling LOGOUT advances sessionGeneration without poisoning subsequent refresh calls,
    //    sessionInstanceId mismatches ignore foreign login policies, and reset preserves active local leases until finally.
    const genBeforeLogout = coord.getSessionAuthGeneration();
    const { authBroadcast } = await import("@core/common/broadcast-auth");
    (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
      type: "LOGOUT",
      scope: { tenantId: "tenant-b" },
    });
    expect(coord.getSessionAuthGeneration()).toBeGreaterThan(genBeforeLogout);

    // Differing sessionInstanceId does not pollute receiver with another login instance's policy.
    const { useAppStore } = await import("@core/store/useAppStore");
    useAppStore.setState({ isAuthenticated: true, requireMfaEnrollment: false });
    authBroadcast.setSessionInstanceId("sess-2");
    (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
      type: "TOKEN_REFRESHED",
      accessToken: "tok-old-instance",
      scope: { sessionInstanceId: "sess-1" },
      sessionPolicy: { requireMfaEnrollment: true },
    });
    expect(useAppStore.getState().requireMfaEnrollment).toBe(false);
    authBroadcast.setSessionInstanceId(null);

    Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
    let releaseLocal!: (v: { accessToken: string; value: string }) => void;
    const activeLocalFlight = coord.coordinateSessionRefresh({
      leaseTtlMs: 250,
      executeRefresh: () =>
        new Promise<{ accessToken: string; value: string }>((r) => (releaseLocal = r)),
    });
    await vi.waitFor(() => expect(releaseLocal).toBeTypeOf("function"));
    coord.resetSessionRefreshCoordinator();
    // Active local lease stays locked until finally releases it.
    expect(window.localStorage.getItem("scr_auth_refresh_lease")).not.toBeNull();
    releaseLocal({ accessToken: "tok-superseded", value: "ok" });
    await expect(activeLocalFlight).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(window.localStorage.getItem("scr_auth_refresh_lease")).toBeNull();

    coord.resetSessionRefreshCoordinator();

    // 6. Late-resolving timed-out execution must NOT commit or overwrite a newer flight's token.
    installSharedLockManager();
    coord.resetSessionRefreshCoordinator();
    let resolveTimedOutExec!: (v: { accessToken: string; value: string }) => void;
    const timedOutBroadcastSpy = vi.spyOn(authBroadcast, "broadcastTokenRefreshed");
    const timedOutFlight = coord.coordinateSessionRefresh({
      executionTimeoutMs: 25,
      executeRefresh: () =>
        new Promise<{ accessToken: string; value: string }>((r) => (resolveTimedOutExec = r)),
    });
    await expect(timedOutFlight).rejects.toMatchObject({
      isTransientAuthError: true,
      code: "ECONNABORTED",
    });

    const replacementRes = await coord.coordinateSessionRefresh({
      executeRefresh: async () => ({ accessToken: "tok-newer-valid", value: "ok" }),
    });
    expect(replacementRes.accessToken).toBe("tok-newer-valid");
    const callsAfterReplacement = timedOutBroadcastSpy.mock.calls.length;

    resolveTimedOutExec({ accessToken: "tok-late-expired", value: "stale" });
    await new Promise((r) => setTimeout(r, 15));
    expect(secureTokenService.getAccessToken()).toBe("tok-newer-valid");
    expect(timedOutBroadcastSpy.mock.calls.length).toBe(callsAfterReplacement);
    timedOutBroadcastSpy.mockRestore();

    // 7. Same-principal LOGIN_SUCCESS reconciles sessionInstanceId while superseded instance stays blocked,
    //    and separate monotonic rotateSessionInstanceId logins accept newer same-account LOGOUT.
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      requireMfaEnrollment: false,
      user: { id: "u-1", tenantId: "t-1", username: "alice" } as never,
    });
    authBroadcast.setSessionInstanceId("sess-alpha");
    const handleMsg = (
      authBroadcast as unknown as { handleMessage: (e: unknown) => void }
    ).handleMessage.bind(authBroadcast);
    handleMsg({
      type: "LOGIN_SUCCESS",
      scope: {
        origin: window.location.origin,
        tenantId: "t-1",
        principalId: "u-1",
        principalType: "user",
        principalUsername: "alice",
        sessionInstanceId: "sess-beta",
      },
    });
    expect(authBroadcast.getSessionInstanceId()).toBe("sess-beta");

    // Replacement session TOKEN_REFRESHED is accepted...
    handleMsg({
      type: "TOKEN_REFRESHED",
      accessToken: "tok-beta-refresh",
      scope: {
        origin: window.location.origin,
        tenantId: "t-1",
        principalId: "u-1",
        principalType: "user",
        sessionInstanceId: "sess-beta",
      },
    });
    expect(secureTokenService.getAccessToken()).toBe("tok-beta-refresh");

    // ...while old superseded instance remains rejected.
    handleMsg({
      type: "TOKEN_REFRESHED",
      accessToken: "tok-alpha-stale",
      scope: {
        origin: window.location.origin,
        tenantId: "t-1",
        principalId: "u-1",
        principalType: "user",
        sessionInstanceId: "sess-alpha",
      },
    });
    expect(secureTokenService.getAccessToken()).toBe("tok-beta-refresh");

    // Monotonic logins: newer tab's app-scoped LOGOUT clears older same-account sibling tab.
    const inst1 = authBroadcast.rotateSessionInstanceId();
    const inst2 = authBroadcast.rotateSessionInstanceId();
    authBroadcast.setSessionInstanceId(inst1);
    const logoutObserved = vi.fn();
    const unsubLogout = authBroadcast.onLogout(logoutObserved);
    handleMsg({
      type: "LOGOUT",
      scope: {
        origin: window.location.origin,
        tenantId: "t-1",
        principalId: "u-1",
        principalType: "user",
        sessionInstanceId: inst2,
        logoutScope: "app",
      },
    });
    expect(logoutObserved).toHaveBeenCalledTimes(1);
    unsubLogout();

    // Concurrent equal-sequence instances converge deterministically on higher lexical ID ("5.beta" > "5.alpha").
    authBroadcast.setSessionInstanceId("5.alpha");
    expect(authBroadcast.reconcileSessionInstanceId("5.beta")).toBe(true);
    expect(authBroadcast.getSessionInstanceId()).toBe("5.beta");
    expect(authBroadcast.reconcileSessionInstanceId("5.alpha")).toBe(false);
    expect(authBroadcast.getSessionInstanceId()).toBe("5.beta");

    // Reconciling a different login instance invalidates an in-flight old refresh as SESSION_SUPERSEDED,
    // whereas same-instance TOKEN_REFRESHED preserves active refreshes.
    let resolveInFlightOld!: (v: { accessToken: string; value: string }) => void;
    const oldInFlight = coord.coordinateSessionRefresh({
      scope: {
        tenantId: "t-1",
        principalType: "user",
        principalId: "u-1",
        sessionInstanceId: "5.beta",
      },
      executeRefresh: () =>
        new Promise<{ accessToken: string; value: string }>((r) => (resolveInFlightOld = r)),
    });
    await vi.waitFor(() => expect(resolveInFlightOld).toBeTypeOf("function"));

    // Same-instance TOKEN_REFRESHED must NOT invalidate current flight.
    handleMsg({
      type: "TOKEN_REFRESHED",
      accessToken: "tok-same-inst",
      scope: {
        origin: window.location.origin,
        tenantId: "t-1",
        principalId: "u-1",
        principalType: "user",
        sessionInstanceId: "5.beta",
      },
    });
    // Newer LOGIN_SUCCESS instance ("6.gamma") MUST invalidate the in-flight "5.beta" refresh.
    handleMsg({
      type: "LOGIN_SUCCESS",
      scope: {
        origin: window.location.origin,
        tenantId: "t-1",
        principalId: "u-1",
        principalType: "user",
        principalUsername: "alice",
        sessionInstanceId: "6.gamma",
      },
    });
    resolveInFlightOld({ accessToken: "tok-old-5beta", value: "stale" });
    await expect(oldInFlight).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });

    // Initial origin hydration (null -> originId) adopts without incrementing sessionLoginGeneration,
    // never overwrites an existing active instance ("5.b"), and explicit replacement ("6.d") advances sessionLoginGeneration.
    authBroadcast.setSessionInstanceId(null);
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "alice" } as never,
    });
    window.localStorage.setItem("scr_auth_session_instance", "5.b");
    window.localStorage.setItem(
      "app-storage",
      JSON.stringify({
        version: 2,
        state: { isAuthenticated: true, user: { id: "u-1", tenantId: "t-1" } },
      }),
    );
    const loginGenBeforeHydration = coord.getSessionLoginGeneration();
    // A v2 hint without an explicit account family cannot bind the tab to a session.
    authBroadcast.syncInstanceIdFromOriginIfCompatible();
    expect(authBroadcast.getSessionInstanceId()).toBeNull();
    window.localStorage.setItem(
      "app-storage",
      JSON.stringify({
        version: 2,
        state: {
          isAuthenticated: true,
          principalType: "user",
          user: { id: "u-1", tenantId: "t-1" },
        },
      }),
    );
    authBroadcast.syncInstanceIdFromOriginIfCompatible();
    expect(authBroadcast.getSessionInstanceId()).toBe("5.b");
    expect(coord.getSessionLoginGeneration()).toBe(loginGenBeforeHydration);

    window.localStorage.setItem("scr_auth_session_instance", "6.d");
    authBroadcast.syncInstanceIdFromOriginIfCompatible();
    expect(authBroadcast.getSessionInstanceId()).toBe("5.b");
    expect(coord.getSessionLoginGeneration()).toBe(loginGenBeforeHydration);

    expect(authBroadcast.reconcileSessionInstanceId("6.d", { invalidateActiveFlights: true })).toBe(
      true,
    );
    expect(authBroadcast.getSessionInstanceId()).toBe("6.d");
    expect(coord.getSessionLoginGeneration()).toBe(loginGenBeforeHydration + 1);

    // 8. Origin instance replacement BEFORE dispatch aborts without hitting executeRefresh,
    //    returned JWT sub mismatch aborts without committing/broadcasting,
    //    and coordinator reset during execution/timeout fences stale outcomes.
    coord.resetSessionRefreshCoordinator();
    authBroadcast.setSessionInstanceId("1.old");
    window.localStorage.setItem("scr_auth_session_instance", "2.new");
    const preDispatchSpy = vi.fn(async () => ({ accessToken: "tok-must-not-run", value: "ok" }));
    await expect(
      coord.coordinateSessionRefresh({
        scope: {
          tenantId: "t-1",
          principalType: "user",
          principalId: "u-1",
          sessionInstanceId: "1.old",
        },
        executeRefresh: preDispatchSpy,
      }),
    ).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(preDispatchSpy).not.toHaveBeenCalled();

    const toB64Url = (obj: Record<string, unknown>): string =>
      btoa(JSON.stringify(obj)).replace(/=+$/u, "").replace(/\+/gu, "-").replace(/\//gu, "_");
    const tokU1 = [toB64Url({ alg: "HS256" }), toB64Url({ sub: "u-1" }), "sigA"].join(".");
    const tokOther = [toB64Url({ alg: "HS256" }), toB64Url({ sub: "u-other" }), "sigB"].join(".");
    authBroadcast.setSessionInstanceId("2.new");
    secureTokenService.setAccessToken(tokU1);
    const broadcastMismatchSpy = vi.spyOn(authBroadcast, "broadcastTokenRefreshed");
    await expect(
      coord.coordinateSessionRefresh({
        scope: {
          tenantId: "t-1",
          principalType: "user",
          principalId: "u-1",
          sessionInstanceId: "2.new",
        },
        executeRefresh: async () => ({
          accessToken: tokOther,
          value: "ok",
        }),
      }),
    ).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(secureTokenService.getAccessToken()).toBe(tokU1);
    expect(broadcastMismatchSpy).not.toHaveBeenCalled();
    broadcastMismatchSpy.mockRestore();

    // Bootstrap (tokenBeforeWait === null) still detects same-space scope sub mismatch,
    // while allowing raw-UUID JWT claims alongside AES-GCM encrypted UserResponse scope ids.
    secureTokenService.clearTokens();
    const bootstrapMismatchBroadcast = vi.spyOn(authBroadcast, "broadcastTokenRefreshed");
    await expect(
      coord.coordinateSessionRefresh({
        scope: {
          tenantId: "t-1",
          principalType: "user",
          principalId: "u-1",
          sessionInstanceId: "2.new",
        },
        executeRefresh: async () => ({
          accessToken: tokOther,
          value: "ok",
        }),
      }),
    ).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(secureTokenService.getAccessToken()).toBeNull();
    expect(bootstrapMismatchBroadcast).not.toHaveBeenCalled();
    bootstrapMismatchBroadcast.mockRestore();

    const { clearActivePrincipalKey, setActivePrincipalKey } =
      await import("@core/common/active-principal");
    window.localStorage.setItem(
      "app-storage",
      JSON.stringify({
        version: 2,
        state: {
          isAuthenticated: true,
          principalType: "user",
          user: { id: "enc_user_ciphertext_01", tenantId: "enc_tenant_ciphertext_01" },
        },
      }),
    );
    setActivePrincipalKey("v2:user:enc_tenant_ciphertext_01:enc_user_ciphertext_01");
    const untypedRefresh = vi.fn(async () => ({ accessToken: "unexpected", value: "ok" }));
    await expect(
      coord.coordinateSessionRefresh({
        scope: {
          tenantId: "enc_tenant_ciphertext_01",
          principalId: "enc_user_ciphertext_01",
        },
        executeRefresh: untypedRefresh,
      }),
    ).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(untypedRefresh).not.toHaveBeenCalled();
    const encryptedUserScopeToken = [
      toB64Url({ alg: "HS256" }),
      toB64Url({
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier":
          "11111111-1111-1111-1111-111111111111",
        tenantId: "22222222-2222-2222-2222-222222222222",
      }),
      "sigEnc",
    ].join(".");
    const postClearNowSpy = vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    try {
      await expect(
        coord.coordinateSessionRefresh({
          scope: {
            principalType: "user",
            tenantId: "enc_tenant_ciphertext_01",
            principalId: "enc_user_ciphertext_01",
            sessionInstanceId: "2.new",
          },
          executeRefresh: async () => ({
            accessToken: encryptedUserScopeToken,
            value: "ok",
          }),
        }),
      ).resolves.toMatchObject({ source: "network", accessToken: encryptedUserScopeToken });
      expect(secureTokenService.getAccessToken()).toBe(encryptedUserScopeToken);
      secureTokenService.clearTokens();
      // Clearing local tokens immediately in the same millisecond must never re-adopt the wiped self-token.
      const postClearRefresh = vi.fn(async () => ({
        accessToken: "tok-fresh-after-clear",
        value: "ok",
      }));
      const postClearRes = await coord.coordinateSessionRefresh({
        scope: {
          principalType: "user",
          tenantId: "enc_tenant_ciphertext_01",
          principalId: "enc_user_ciphertext_01",
          sessionInstanceId: "2.new",
        },
        executeRefresh: postClearRefresh,
      });
      expect(postClearRefresh).toHaveBeenCalledTimes(1);
      expect(postClearRes).toMatchObject({
        source: "network",
        accessToken: "tok-fresh-after-clear",
      });
    } finally {
      postClearNowSpy.mockRestore();
    }
    secureTokenService.clearTokens();
    clearActivePrincipalKey();
    window.localStorage.removeItem("app-storage");
    authBroadcast.setSessionInstanceId(null);
    coord.resetSessionRefreshCoordinator();

    let rejectStaleTimeout!: (err: unknown) => void;
    const staleTimeoutFlight = coord.coordinateSessionRefresh({
      executeRefresh: () => new Promise((_, reject) => (rejectStaleTimeout = reject)),
    });
    await vi.waitFor(() => expect(rejectStaleTimeout).toBeTypeOf("function"));
    coord.resetSessionRefreshCoordinator();
    rejectStaleTimeout(
      Object.assign(new Error("Timed out"), { isTransientAuthError: true, code: "ECONNABORTED" }),
    );
    await expect(staleTimeoutFlight).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });

    // 8a. Sibling LOGOUT followed by a replacement login before settlement MUST surface SESSION_SUPERSEDED
    //     rather than SESSION_REVOKED, both during executeRefresh and during broadcast-grace waiting.
    window.localStorage.removeItem("scr_auth_session_instance");
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "u-1", tenantId: "t-1", username: "alice" } as never,
    });
    coord.resetSessionRefreshCoordinator();
    let rejectLogoutLoginFlight!: (err: unknown) => void;
    const execLogoutLoginFlight = coord.coordinateSessionRefresh({
      executeRefresh: () =>
        new Promise((_, reject) => {
          rejectLogoutLoginFlight = reject;
        }),
    });
    await vi.waitFor(() => expect(rejectLogoutLoginFlight).toBeTypeOf("function"));
    const genBeforeExecLogout = coord.getSessionAuthGeneration();
    (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
      type: "LOGOUT",
      scope: { origin: window.location.origin, tenantId: "t-1" },
    });
    expect(coord.getSessionAuthGeneration()).toBe(genBeforeExecLogout + 1);
    coord.recordRefreshSuccess();
    rejectLogoutLoginFlight(new Error("Stale execution aborted"));
    await expect(execLogoutLoginFlight).rejects.toMatchObject({
      code: "SESSION_SUPERSEDED",
      isSupersededAuthFlight: true,
    });

    coord.resetSessionRefreshCoordinator();
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "u-1", tenantId: "t-1", username: "alice" } as never,
    });
    window.localStorage.setItem(
      "scr_auth_refresh_epoch",
      JSON.stringify({ ts: Date.now() + 1_000, owner: "sibling-tab" }),
    );
    const waitLogoutLoginFlight = coord.coordinateSessionRefresh({
      broadcastGraceMs: 2_000,
      scope: { tenantId: "t-1" },
      executeRefresh: async () => ({ accessToken: "tok-unused", value: "unused" }),
    });
    await new Promise((r) => setTimeout(r, 10));
    const genBeforeWaitLogout = coord.getSessionAuthGeneration();
    (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
      type: "LOGOUT",
      scope: { origin: window.location.origin, tenantId: "t-1" },
    });
    expect(coord.getSessionAuthGeneration()).toBe(genBeforeWaitLogout + 1);
    coord.recordRefreshSuccess();
    await expect(waitLogoutLoginFlight).rejects.toMatchObject({
      code: "SESSION_SUPERSEDED",
      isSupersededAuthFlight: true,
    });
    window.localStorage.removeItem("scr_auth_refresh_epoch");

    // 8b. Resetting coordinator immediately as waitForPendingCrossTabBroadcast resolves adopted rejects with SESSION_SUPERSEDED.
    coord.resetSessionRefreshCoordinator();
    useAppStore.setState({
      isAuthenticated: true,
      principalType: "user",
      user: { id: "u-1", tenantId: "t-1", username: "alice" } as never,
    });
    window.localStorage.setItem(
      "scr_auth_refresh_epoch",
      JSON.stringify({ ts: Date.now() + 1_000, owner: "sibling-tab" }),
    );
    const raceResetFlight = coord.coordinateSessionRefresh({
      broadcastGraceMs: 2_000,
      scope: { tenantId: "t-1", principalType: "user" },
      executeRefresh: async () => ({ accessToken: "tok-unused", value: "unused" }),
    });
    await new Promise((r) => setTimeout(r, 10));
    const unsubRaceReset = authBroadcast.onTokenRefreshed(() => {
      coord.resetSessionRefreshCoordinator();
    });
    try {
      (authBroadcast as unknown as { handleMessage: (e: unknown) => void }).handleMessage({
        type: "TOKEN_REFRESHED",
        accessToken: "tok-reset-race",
        scope: { origin: window.location.origin, tenantId: "t-1", principalType: "user" },
      });
      await expect(raceResetFlight).rejects.toMatchObject({
        code: "SESSION_SUPERSEDED",
        isSupersededAuthFlight: true,
      });
    } finally {
      unsubRaceReset();
      window.localStorage.removeItem("scr_auth_refresh_epoch");
    }

    // 8c. Resetting coordinator while lock acquisition times out surfaces SESSION_SUPERSEDED instead of TransientSessionRefreshError.
    coord.resetSessionRefreshCoordinator();
    Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
    window.localStorage.setItem(
      "scr_auth_refresh_lease",
      JSON.stringify({ owner: "other-tab-holder", expiresAt: Date.now() + 5_000 }),
    );
    try {
      const lockTimeoutResetFlight = coord.coordinateSessionRefresh({
        leaseTtlMs: 40,
        executeRefresh: async () => ({ accessToken: "tok-never", value: "never" }),
      });
      coord.resetSessionRefreshCoordinator();
      await expect(lockTimeoutResetFlight).rejects.toMatchObject({
        code: "SESSION_SUPERSEDED",
        isSupersededAuthFlight: true,
      });
    } finally {
      window.localStorage.removeItem("scr_auth_refresh_lease");
    }

    authBroadcast.setSessionInstanceId(null);
    coord.resetSessionRefreshCoordinator();
  });
});
