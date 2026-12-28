import React from "react";
import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  NotificationSignalRProvider,
  useNotificationHub,
} from "@core/providers/notification-provider";
import { SignalRProvider, useSignalRContext } from "@core/providers/signalr-provider";
import { useAppStore } from "@core/store/useAppStore";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";

interface MockConn {
  url: string;
  accessTokenFactory: () => string;
  state: number;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  on: ReturnType<typeof vi.fn>;
  onreconnecting: ReturnType<typeof vi.fn>;
  onreconnected: ReturnType<typeof vi.fn>;
  onclose: ReturnType<typeof vi.fn>;
  emit: (event: string, payload: unknown) => void;
}

const signalRState = vi.hoisted(() => ({
  connections: [] as MockConn[],
  pathname: "/hub",
  token: "jwt-token-alpha" as string | null,
  tokenListeners: new Set<() => void>(),
  impersonationListeners: new Set<(type: "start" | "stop") => void>(),
  tenantId: "tenant-alpha" as string | null,
}));

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => signalRState.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@microsoft/signalr", () => {
  const HubConnectionState = { Disconnected: 0, Connecting: 1, Connected: 2, Reconnecting: 4 };
  class MockHubConnectionBuilder {
    private url = "";
    private accessTokenFactory = () => "";
    withUrl(url: string, options: { accessTokenFactory: () => string }) {
      this.accessTokenFactory = options.accessTokenFactory;
      this.url = url;
      return this;
    }
    withAutomaticReconnect() {
      return this;
    }
    configureLogging() {
      return this;
    }
    build() {
      const handlers = new Map<string, (payload: unknown) => void>();
      const conn: MockConn = {
        url: this.url,
        accessTokenFactory: this.accessTokenFactory,
        state: HubConnectionState.Disconnected,
        start: vi.fn(async () => {
          conn.state = HubConnectionState.Connected;
        }),
        stop: vi.fn(async () => {
          conn.state = HubConnectionState.Disconnected;
        }),
        on: vi.fn((event: string, cb: (payload: unknown) => void) => handlers.set(event, cb)),
        onreconnecting: vi.fn(),
        onreconnected: vi.fn(),
        onclose: vi.fn(),
        emit: (event: string, payload: unknown) => handlers.get(event)?.(payload),
      };
      signalRState.connections.push(conn);
      return conn;
    }
  }
  return {
    HubConnectionBuilder: MockHubConnectionBuilder,
    HubConnectionState,
    LogLevel: { None: 0 },
  };
});

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    getAccessToken: () => signalRState.token,
    hasToken: () => Boolean(signalRState.token),
    clearTokens: vi.fn(() => {
      signalRState.token = null;
    }),
    subscribe: (cb: () => void) => {
      signalRState.tokenListeners.add(cb);
      return () => signalRState.tokenListeners.delete(cb);
    },
  },
}));

vi.mock("@core/common/broadcast-auth", () => ({
  authBroadcast: {
    onImpersonation: (cb: (type: "start" | "stop") => void) => {
      signalRState.impersonationListeners.add(cb);
      return () => signalRState.impersonationListeners.delete(cb);
    },
  },
}));

vi.mock("@core/hooks/use-active-tenant-scope", () => ({
  useActiveTenantIdSafe: () => signalRState.tenantId,
}));

const mkUser = (id: string, username: string) =>
  new SessionPrincipal({
    principalType: "user",
    id,
    username,
    firstName: username,
    lastName: "User",
    phoneNumber: "+1000000000",
    userTypeName: "User",
    tenantId: "tenant-alpha",
  });

describe("SEC-FE-05 SignalR & NotificationHub actor, authorization, MFA & preview isolation", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    signalRState.connections.length = 0;
    signalRState.pathname = "/hub";
    signalRState.token = "jwt-token-alpha";
    signalRState.tenantId = "tenant-alpha";
    signalRState.impersonationListeners.clear();

    useAppStore.setState({
      user: mkUser("u-1", "alice"),
      isAuthenticated: true,
      mustChangePassword: false,
      requireMfaEnrollment: false,
      permissions: ["System.Audit.Read", "CRM.Deals.Export"],
      roles: [
        {
          roleId: "r-user",
          roleName: "Tenant User",
          roleCode: "TENANT_USER",
          inheritedPermissions: [],
        },
      ],
      restrictedFields: {},
      _hasHydrated: true,
    });
  });

  it("holds both hubs disconnected until a rejected workspace principal is replaced", async () => {
    const mounted = render(
      <SignalRProvider>
        <NotificationSignalRProvider>
          <div />
        </NotificationSignalRProvider>
      </SignalRProvider>,
    );
    try {
      await waitFor(() => expect(signalRState.connections).toHaveLength(2));
      const original = [...signalRState.connections];
      act(() => useAppStore.getState().invalidateWorkspacePrincipal());
      await act(async () => {
        for (const listener of signalRState.tokenListeners) listener();
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      expect(signalRState.connections).toHaveLength(2);
      for (const hub of original) {
        expect(hub.stop).toHaveBeenCalled();
        expect(hub.accessTokenFactory()).toBe("");
      }
      act(() => useAppStore.setState({ user: mkUser("home", "alice") }));
      await waitFor(() => expect(signalRState.connections).toHaveLength(4));
    } finally {
      mounted.unmount();
    }
  });

  it.each([
    ["user", "customer_account"],
    ["customer_account", "user"],
  ] as const)(
    "isolates the same ID from %s to %s across both hubs and discards late frames",
    async (from, to) => {
      useAppStore.setState({ principalType: from });
      const frames: unknown[] = [];
      function Probe() {
        const family = useAppStore((s) => s.principalType);
        const hub = useNotificationHub();
        const audit = useSignalRContext();
        if (family === to)
          frames.push([
            hub.unreadCount,
            hub.latestNotification?.id,
            hub.connection,
            audit.connection,
          ]);
        return null;
      }
      const mounted = render(
        <SignalRProvider>
          <NotificationSignalRProvider>
            <Probe />
          </NotificationSignalRProvider>
        </SignalRProvider>,
      );
      try {
        const pair = () => signalRState.connections.filter((c) => c.state === 2);
        await waitFor(() => expect(pair()).toHaveLength(2));
        const previous = pair();
        const oldNotifications = previous.find((c) => c.url.includes("/hubs/notifications"))!;
        act(() => {
          oldNotifications.emit("UnreadCountUpdated", 25);
          oldNotifications.emit("ReceiveNotification", { id: "before", title: "before" });
          useAppStore.setState({ user: mkUser("refreshed-ciphertext", "alice") });
        });
        expect(pair()).toEqual(previous);
        act(() => {
          useAppStore.setState({ principalType: to });
          // The store changes before React tears down the previous hubs.
          for (const conn of previous) expect(conn.accessTokenFactory()).toBe("");
        });
        expect(frames.length).toBeGreaterThan(0);
        for (const frame of frames) expect(frame).toEqual([0, undefined, null, null]);
        for (const conn of previous) expect(conn.stop).toHaveBeenCalled();
        await waitFor(() => expect(pair()).toHaveLength(2));
        for (const conn of pair()) expect(conn.accessTokenFactory()).toBe(signalRState.token);
        const current = pair().find((c) => c.url.includes("/hubs/notifications"))!;
        act(() => {
          current.emit("UnreadCountUpdated", 7);
          current.emit("ReceiveNotification", { id: "active", title: "active" });
        });
        act(() => {
          oldNotifications.emit("UnreadCountUpdated", 99);
          oldNotifications.emit("ReceiveNotification", { id: "retired", title: "retired" });
        });
        expect(frames.at(-1)).toEqual([
          7,
          "active",
          current,
          pair().find((c) => c.url.includes("/hubs/audit")),
        ]);
      } finally {
        mounted.unmount();
      }
    },
  );

  it.each(["permission", "role", "restricted field"])(
    "expires both hubs and captured updates on a %s downgrade",
    async (change) => {
      useAppStore.setState({ principalType: "user" });
      const frames: unknown[] = [];
      let capture = false;
      let hub!: ReturnType<typeof useNotificationHub>;
      function Probe() {
        useAppStore((s) => s.permissions);
        useAppStore((s) => s.roles);
        useAppStore((s) => s.restrictedFields);
        hub = useNotificationHub();
        const audit = useSignalRContext();
        if (capture)
          frames.push([
            hub.unreadCount,
            hub.latestNotification?.id,
            hub.connection,
            audit.connection,
          ]);
        return null;
      }
      const mounted = render(
        <SignalRProvider>
          <NotificationSignalRProvider>
            <Probe />
          </NotificationSignalRProvider>
        </SignalRProvider>,
      );
      try {
        const connected = () => signalRState.connections.filter((c) => c.state === 2);
        await waitFor(() => expect(connected()).toHaveLength(2));
        const old = connected();
        const notifications = old.find((c) => c.url.includes("/hubs/notifications"))!;
        act(() => {
          notifications.emit("UnreadCountUpdated", 25);
          notifications.emit("ReceiveNotification", { id: "before", title: "before" });
        });
        const savedSetter = hub.setUnreadCount;
        signalRState.token = "refreshed";
        act(() =>
          useAppStore.setState((s) => ({
            permissions: [...s.permissions].reverse(),
            roles: [...s.roles],
          })),
        );
        expect(connected()).toEqual(old);
        for (const conn of old) expect(conn.accessTokenFactory()).toBe("refreshed");
        expect(hub.unreadCount).toBe(25);

        let oldTokens: string[] = [];
        capture = true;
        act(() => {
          if (change === "permission") useAppStore.setState({ permissions: ["System.Audit.Read"] });
          if (change === "role") useAppStore.setState({ roles: [] });
          if (change === "restricted field")
            useAppStore.setState({ restrictedFields: { contacts: ["phoneNumber"] } });
          oldTokens = old.map((c) => c.accessTokenFactory());
        });
        capture = false;
        expect.soft(oldTokens).toEqual(["", ""]);
        expect.soft(frames[0]).toEqual([0, undefined, null, null]);
        await waitFor(() => expect(connected()).toHaveLength(2));
        for (const conn of old) expect(conn.stop).toHaveBeenCalled();
        const active = connected().find((c) => c.url.includes("/hubs/notifications"))!;
        act(() => active.emit("UnreadCountUpdated", 7));
        act(() => {
          notifications.emit("UnreadCountUpdated", 99);
          notifications.emit("ReceiveNotification", { id: "stale", title: "stale" });
          savedSetter(0);
        });
        expect(hub.latestNotification).toBeNull();
        expect(hub.unreadCount).toBe(7);
        act(() => hub.setUnreadCount((count) => count - 1));
        expect(hub.unreadCount).toBe(6);
      } finally {
        mounted.unmount();
      }
    },
  );

  it("tears down SignalR & NotificationHub on actor swap, permission downgrade, MFA gate, and skips preview routes", async () => {
    let hubReadout = { unreadCount: -1, latestNotification: null as unknown };
    function Probe() {
      const ctx = useNotificationHub();
      hubReadout = { unreadCount: ctx.unreadCount, latestNotification: ctx.latestNotification };
      return null;
    }

    const { rerender, unmount } = render(
      <SignalRProvider>
        <NotificationSignalRProvider>
          <Probe />
        </NotificationSignalRProvider>
      </SignalRProvider>,
    );

    await waitFor(() => {
      expect(
        signalRState.connections.find((c) => c.url.includes("/hubs/notifications"))?.state,
      ).toBe(2);
      expect(signalRState.connections.find((c) => c.url.includes("/hubs/audit"))?.state).toBe(2);
    });
    const initialNotif = signalRState.connections.find((c) =>
      c.url.includes("/hubs/notifications"),
    )!;
    const initialAudit = signalRState.connections.find((c) => c.url.includes("/hubs/audit"))!;

    act(() => {
      initialNotif.emit("UnreadCountUpdated", 7);
      initialNotif.emit("ReceiveNotification", {
        id: "n-1",
        title: "Tenant A Secret",
        body: "Sensitive",
        type: "info",
        category: "crm",
        actionUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
      });
    });
    expect(hubReadout.unreadCount).toBe(7);
    expect(hubReadout.latestNotification).not.toBeNull();

    // 1. Permission-only transition (MFA unchanged) stops both old hubs and connects replacements
    const countBeforePermChange = signalRState.connections.length;
    act(() => {
      useAppStore.setState({ permissions: ["CRM.Deals.Read"] });
    });
    rerender(
      <SignalRProvider>
        <NotificationSignalRProvider>
          <Probe />
        </NotificationSignalRProvider>
      </SignalRProvider>,
    );
    await waitFor(() => {
      expect(initialAudit.stop).toHaveBeenCalled();
      expect(initialNotif.stop).toHaveBeenCalled();
      expect(hubReadout.unreadCount).toBe(0);
      expect(hubReadout.latestNotification).toBeNull();
      const postPermConnections = signalRState.connections.slice(countBeforePermChange);
      expect(postPermConnections.find((c) => c.url.includes("/hubs/notifications"))?.state).toBe(2);
      expect(postPermConnections.find((c) => c.url.includes("/hubs/audit"))?.state).toBe(2);
    });

    // Late frames arriving after teardown on stale connection MUST NOT repopulate state
    act(() => {
      initialNotif.emit("UnreadCountUpdated", 99);
      initialNotif.emit("ReceiveNotification", {
        id: "n-stale",
        title: "Stale Teardown Leak",
        body: "Should be fenced",
        type: "warning",
        category: "crm",
        actionUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
      });
    });
    expect(hubReadout.unreadCount).toBe(0);
    expect(hubReadout.latestNotification).toBeNull();

    // 2. Actor-only transition (MFA unchanged) stops permission-epoch hubs and connects replacements
    const postPermConnections = signalRState.connections.slice(countBeforePermChange);
    const permNotif = postPermConnections.find((c) => c.url.includes("/hubs/notifications"))!;
    const permAudit = postPermConnections.find((c) => c.url.includes("/hubs/audit"))!;
    const countBeforeActorChange = signalRState.connections.length;
    act(() => {
      useAppStore.setState({ user: mkUser("u-2", "bob") });
    });
    rerender(
      <SignalRProvider>
        <NotificationSignalRProvider>
          <Probe />
        </NotificationSignalRProvider>
      </SignalRProvider>,
    );
    await waitFor(() => {
      expect(permAudit.stop).toHaveBeenCalled();
      expect(permNotif.stop).toHaveBeenCalled();
      const postActorConnections = signalRState.connections.slice(countBeforeActorChange);
      expect(postActorConnections.find((c) => c.url.includes("/hubs/notifications"))?.state).toBe(
        2,
      );
      expect(postActorConnections.find((c) => c.url.includes("/hubs/audit"))?.state).toBe(2);
    });

    // 3. MFA enrollment wall tears down active actor hubs without starting replacements
    const actorNotif = signalRState.connections
      .slice(countBeforeActorChange)
      .find((c) => c.url.includes("/hubs/notifications"))!;
    const actorAudit = signalRState.connections
      .slice(countBeforeActorChange)
      .find((c) => c.url.includes("/hubs/audit"))!;
    const countBeforeMfa = signalRState.connections.length;
    act(() => {
      useAppStore.setState({ requireMfaEnrollment: true });
    });
    await waitFor(() => {
      expect(actorAudit.stop).toHaveBeenCalled();
      expect(actorNotif.stop).toHaveBeenCalled();
    });
    expect(signalRState.connections).toHaveLength(countBeforeMfa);

    // 4. Preview isolation: unmount original tree, restore non-MFA state, advance timers
    unmount();
    act(() => {
      useAppStore.setState({ requireMfaEnrollment: false });
    });
    signalRState.connections.length = 0;

    vi.useFakeTimers();
    try {
      for (const nonHubRoute of ["/docs", "/commercial"]) {
        signalRState.pathname = nonHubRoute;
        const previewView = render(
          <SignalRProvider>
            <NotificationSignalRProvider>
              <div />
            </NotificationSignalRProvider>
          </SignalRProvider>,
        );
        await act(async () => {
          await vi.advanceTimersByTimeAsync(50);
        });
        expect(signalRState.connections).toHaveLength(0);
        previewView.unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});
