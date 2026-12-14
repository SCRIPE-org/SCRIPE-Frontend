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
