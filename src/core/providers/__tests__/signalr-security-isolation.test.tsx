import React from "react";
import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  NotificationSignalRProvider,
  useNotificationHub,
} from "@core/providers/notification-provider";
import { SignalRProvider } from "@core/providers/signalr-provider";
import { useAppStore } from "@core/store/useAppStore";
import { User } from "@modules/auth/core/domain/entities/User";

interface MockConn {
  url: string;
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
    withUrl(url: string) {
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
  new User({
    id,
    username,
    firstName: username,
    lastName: "Admin",
    phoneNumber: "+1000000000",
    adminTypeName: "Admin",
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
          roleId: "r-admin",
          roleName: "Tenant Admin",
          roleCode: "TENANT_ADMIN",
          inheritedPermissions: [],
        },
      ],
      restrictedFields: {},
      _hasHydrated: true,
    });
  });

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
      for (const previewRoute of ["/dashboard-preview", "/studio-preview"]) {
        signalRState.pathname = previewRoute;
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
