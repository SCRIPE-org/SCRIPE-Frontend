import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ensureContextCacheIsolation, getContextCacheEpoch } from "@core/cache";
import { useAppStore } from "@core/store/useAppStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { HUB_EVENTS } from "@core/common/constants/signalr";

const mocks = vi.hoisted(() => {
  const withUrlCalls: Array<{ url: string; options: Record<string, unknown> }> = [];
  const createdConnections: Array<{
    url: string;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    handlers: Record<string, (arg: unknown) => void>;
    state: string;
  }> = [];

  return {
    withUrlCalls,
    createdConnections,
    tokenSubscribeCallbacks: new Set<() => void>(),
    hasToken: true,
    token: "jwt-access-token",
  };
});

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => "/venue",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    getAccessToken: () => (mocks.hasToken ? mocks.token : null),
    hasToken: () => mocks.hasToken,
    subscribe: (cb: () => void) => {
      mocks.tokenSubscribeCallbacks.add(cb);
      return () => {
        mocks.tokenSubscribeCallbacks.delete(cb);
      };
    },
  },
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    apiService: { setTenantContext: vi.fn(), get: vi.fn(), post: vi.fn() },
    authRepository: { logout: vi.fn(), getCurrentPrincipal: vi.fn() },
  }),
}));

vi.mock("@microsoft/signalr", () => {
  class FakeBuilder {
    private currentUrl = "";

    withUrl(url: string, options: Record<string, unknown>) {
      this.currentUrl = url;
      mocks.withUrlCalls.push({ url, options });
      return this;
    }
    withAutomaticReconnect() {
      return this;
    }
    configureLogging() {
      return this;
    }
    build() {
      const handlers: Record<string, (arg: unknown) => void> = {};
      const conn = {
        url: this.currentUrl,
        state: "Disconnected",
        handlers,
        start: vi.fn(async () => {
          conn.state = "Connected";
        }),
        stop: vi.fn(async () => {
          conn.state = "Disconnected";
        }),
        on: vi.fn((event: string, cb: (arg: unknown) => void) => {
          handlers[event] = cb;
        }),
        onreconnecting: vi.fn(),
        onreconnected: vi.fn(),
        onclose: vi.fn(),
      };
      mocks.createdConnections.push(conn);
      return conn;
    }
  }

  return {
    HubConnectionBuilder: FakeBuilder,
    HubConnectionState: {
      Disconnected: "Disconnected",
      Connecting: "Connecting",
      Connected: "Connected",
      Reconnecting: "Reconnecting",
    },
    LogLevel: { None: 6 },
  };
});

import { SignalRProvider } from "../signalr-provider";
import { NotificationSignalRProvider, useNotificationHub } from "../notification-provider";
import { TenantContextProvider, useTenantContext } from "../tenant-context-provider";
import { PermissionProvider } from "../permission-provider";

function createTestWrapper(
  children: React.ReactNode,
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  return (
    <QueryClientProvider client={qc}>
      <PermissionProvider>
        <TenantContextProvider>{children}</TenantContextProvider>
      </PermissionProvider>
    </QueryClientProvider>
  );
}

describe("ORG-NART-14 SignalR tenant context propagation & reconnect", () => {
  beforeEach(() => {
    mocks.withUrlCalls.length = 0;
    mocks.createdConnections.length = 0;
    mocks.hasToken = true;
    mocks.token = "jwt-access-token";
    sessionStorage.clear();
    localStorage.clear();
    useAppStore.setState({
      isAuthenticated: true,
      _hasHydrated: true,
      mustChangePassword: false,
      permissions: ["tenants.drill_down"],
      roles: [],
      user: {
        id: "user-1",
        username: "platform.user",
        isProtected: false,
        tenantId: null,
      } as never,
    });
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it.each([false, true])(
    "invalidates callbacks inside the tenant switch before cleanup (return to A: %s)",
    async (returnToA) => {
      const client = new QueryClient();
      const dispose = ensureContextCacheIsolation(client);
      let hub!: ReturnType<typeof useNotificationHub>;
      let switchTenant!: (id: string) => void;
      function Probe() {
        const { enterTenantWorld } = useTenantContext();
        switchTenant = (id) => enterTenantWorld({ id, name: id }, { redirectTo: null });
        hub = useNotificationHub();
        return null;
      }
      const a = "enc-tenant-a";
      const b = "enc-tenant-b";
      sessionStorage.setItem(
        STORAGE_KEYS.tenant_context,
        JSON.stringify({ id: a, name: a, switchMode: "drill_down" }),
      );
      const mounted = render(
        createTestWrapper(
          <SignalRProvider>
            <NotificationSignalRProvider>
              <Probe />
            </NotificationSignalRProvider>
          </SignalRProvider>,
          client,
        ),
      );
      try {
        await waitFor(() => expect(mocks.createdConnections).toHaveLength(2));
        const previous = mocks.createdConnections.slice();
        const oldNotification = previous.find((c) => c.url.includes("/notifications"))!;
        const oldTokens = mocks.withUrlCalls.map(
          (call) => call.options.accessTokenFactory as () => string,
        );
        const oldSetter = hub.setUnreadCount;
        const initialEpoch = getContextCacheEpoch();
        act(() => {
          oldNotification.handlers[HUB_EVENTS.UNREAD_COUNT_UPDATED]?.(25);
          mocks.token = "rotated";
          mocks.tokenSubscribeCallbacks.forEach((cb) => cb());
        });
        expect(getContextCacheEpoch()).toBe(initialEpoch);
        expect(hub.unreadCount).toBe(25);
        expect(oldTokens.map((get) => get())).toEqual(["rotated", "rotated"]);
        expect(mocks.createdConnections).toHaveLength(2);
        act(() => {
          switchTenant(b);
          if (returnToA) switchTenant(a);
          expect(getContextCacheEpoch()).toBeGreaterThan(initialEpoch);
          expect.soft(oldTokens.map((get) => get())).toEqual(["", ""]);
          oldNotification.handlers[HUB_EVENTS.UNREAD_COUNT_UPDATED]?.(99);
          oldNotification.handlers[HUB_EVENTS.RECEIVE_NOTIFICATION]?.({ id: "old", title: "old" });
        });
        expect(hub.unreadCount).toBe(0);
        expect(hub.latestNotification).toBeNull();
        await waitFor(() => expect(mocks.createdConnections).toHaveLength(4));
        for (const conn of previous) expect(conn.stop).toHaveBeenCalled();
        for (const call of mocks.withUrlCalls.slice(2)) {
          expect(call.options.headers).toEqual({ "X-Tenant-Context": returnToA ? a : b });
          expect((call.options.accessTokenFactory as () => string)()).toBe("rotated");
        }
        const current = mocks.createdConnections
          .slice(2)
          .find((c) => c.url.includes("/notifications"))!;
        act(() => {
          current.handlers[HUB_EVENTS.UNREAD_COUNT_UPDATED]?.(7);
          oldSetter(0);
        });
        expect(hub.unreadCount).toBe(7);
      } finally {
        mounted.unmount();
        dispose();
        client.clear();
      }
    },
  );

  it("sends X-Tenant-Context on SignalR negotiate and reconnects + clears unread state on switch", async () => {
    let switchFn: ReturnType<typeof useTenantContext>["enterTenantWorld"] | null = null;
    let exitFn: ReturnType<typeof useTenantContext>["exitTenantWorld"] | null = null;
    let latestCount = -1;

    function Probe() {
      const { enterTenantWorld, exitTenantWorld } = useTenantContext();
      const { unreadCount } = useNotificationHub();
      switchFn = enterTenantWorld;
      exitFn = exitTenantWorld;
      latestCount = unreadCount;
      return null;
    }

    sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "enc-tenant-a", name: "Tenant A", switchMode: "drill_down" }),
    );

    render(
      createTestWrapper(
        <SignalRProvider>
          <NotificationSignalRProvider>
            <Probe />
          </NotificationSignalRProvider>
        </SignalRProvider>,
      ),
    );

    await waitFor(() => {
      expect(mocks.createdConnections.length).toBe(2);
      expect(mocks.createdConnections[0].start).toHaveBeenCalledTimes(1);
      expect(mocks.createdConnections[1].start).toHaveBeenCalledTimes(1);
    });

    expect(mocks.withUrlCalls[0].options.headers).toEqual({
      "X-Tenant-Context": "enc-tenant-a",
    });
    expect(mocks.withUrlCalls[1].options.headers).toEqual({
      "X-Tenant-Context": "enc-tenant-a",
    });

    // Simulate Tenant A notification unread count arriving on Notifications Hub
    const notifConnA = mocks.createdConnections.find((c) => c.url.includes("/notifications"));
    expect(notifConnA).toBeDefined();
    act(() => {
      notifConnA?.handlers[HUB_EVENTS.UNREAD_COUNT_UPDATED]?.(7);
    });
    expect(latestCount).toBe(7);

    // Switch context to Tenant B -> old connections must stop, unread resets to 0, and new ones carry Tenant B header
    act(() => {
      switchFn?.({ id: "enc-tenant-b", name: "Tenant B" }, { redirectTo: null });
    });

    await waitFor(() => {
      expect(mocks.createdConnections.length).toBe(4);
      expect(mocks.createdConnections[2].start).toHaveBeenCalledTimes(1);
      expect(mocks.createdConnections[3].start).toHaveBeenCalledTimes(1);
    });

    expect(mocks.createdConnections[0].stop).toHaveBeenCalled();
    expect(mocks.createdConnections[1].stop).toHaveBeenCalled();
    expect(latestCount).toBe(0);
    expect(mocks.withUrlCalls[2].options.headers).toEqual({
      "X-Tenant-Context": "enc-tenant-b",
    });
    expect(mocks.withUrlCalls[3].options.headers).toEqual({
      "X-Tenant-Context": "enc-tenant-b",
    });

    // Exit back to platform -> stops Tenant B connections and reconnects without X-Tenant-Context
    act(() => {
      exitFn?.({ redirectTo: null });
    });

    await waitFor(() => {
      expect(mocks.createdConnections.length).toBe(6);
      expect(mocks.createdConnections[4].start).toHaveBeenCalledTimes(1);
      expect(mocks.createdConnections[5].start).toHaveBeenCalledTimes(1);
    });

    expect(mocks.withUrlCalls[4].options.headers).toBeUndefined();
    expect(mocks.withUrlCalls[5].options.headers).toBeUndefined();
  });
});
