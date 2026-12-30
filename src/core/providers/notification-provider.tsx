"use client";

/**
 * NotificationSignalRProvider — Dedicated SignalR connection for /hubs/notifications.
 *
 * Separate hub, separate context. EXACT same connection pattern as SignalRProvider.
 * Subscribes to UnreadCountUpdated + ReceiveNotification server events.
 *
 * On connect, the backend's NotificationHub.OnConnectedAsync() automatically:
 * 1. Adds the connection to user_{userId} group
 * 2. Pushes current unread count via UnreadCountUpdated
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useCallback,
} from "react";
import { usePathname } from "@core/routing/navigation";
import {
  HubConnectionBuilder,
  HubConnection,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import { secureTokenService } from "@core/common/secure-token-service";
import { authBroadcast } from "@core/common/broadcast-auth";
import {
  computePermissionFingerprint,
  selectScopedActorKey,
} from "@core/cache/effective-query-scope";
import { getContextCacheEpoch, subscribeContextCacheEpoch } from "@core/cache/context-epoch-fence";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { HUB_EVENTS, HUB_PATHS } from "@core/common/constants/signalr";
import { appLogger } from "../common/logger";

// ─── Types ───────────────────────────────────────────────────────────

export interface NotificationPushPayload {
  id: string;
  title: string;
  body: string;
  type: string;
  category: string;
  actionUrl: string | null;
  createdAt: string;
}

interface NotificationHubContextValue {
  connection: HubConnection | null;
  connectionState: "disconnected" | "connecting" | "connected" | "reconnecting";
  unreadCount: number;
  latestNotification: NotificationPushPayload | null;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
}

// ─── Context ─────────────────────────────────────────────────────────
const NotificationHubContext = createContext<NotificationHubContextValue>({
  connection: null,
  connectionState: "disconnected",
  unreadCount: 0,
  latestNotification: null,
  setUnreadCount: () => {},
});

export function useNotificationHub(): NotificationHubContextValue {
  return useContext(NotificationHubContext);
}

// ─── Hub URL ─────────────────────────────────────────────────────────
function getHubUrl(): string {
  const apiUrl = process.env.VITE_API_URL || "http://localhost:5035/api";
  const origin = apiUrl.replace(/\/api\/?$/, "");
  return `${origin}${HUB_PATHS.NOTIFICATIONS}`;
}

// ─── Provider ────────────────────────────────────────────────────────
export function NotificationSignalRProvider({ children }: { children: React.ReactNode }) {
  const [connection, setConnection] = useState<HubConnection | null>(null);
  const [connectionState, setConnectionState] = useState<
    "disconnected" | "connecting" | "connected" | "reconnecting"
  >("disconnected");
  const [latestNotification, setLatestNotification] = useState<NotificationPushPayload | null>(
    null,
  );

  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  // MustChangePasswordMiddleware 403s every backend route except a tiny whitelist that
  // does not include /hubs/* — connecting here while mcp=true is a guaranteed failed
  // negotiation on every mount (confirmed live: noisy console errors, zero chance of
  // success) until the user changes their password and gets a fresh, non-mcp token.
  const mustChangePassword = useAppStore((s) => s.mustChangePassword);
  const requireMfaEnrollment = useAppStore((s) => Boolean(s.requireMfaEnrollment));
  const actorKey = useAppStore(selectScopedActorKey);
  const permissions = useAppStore((s) => s.permissions);
  const roles = useAppStore((s) => s.roles);
  const restrictedFields = useAppStore((s) => s.restrictedFields);
  const authorizationEpoch = useMemo(
    () => computePermissionFingerprint(permissions, roles, restrictedFields),
    [permissions, roles, restrictedFields],
  );
  const activeTenantId = useActiveTenantIdSafe();
  // The synchronous tenant broadcast can switch away and back before React renders.
  const contextEpoch = useSyncExternalStore(
    subscribeContextCacheEpoch,
    getContextCacheEpoch,
    () => 0,
  );
  // Clear the previous scope before descendants render. Effect cleanup is too
  // late for the first render after an authorization change.
  const [badge, setBadge] = useState({
    owner: { actorKey, authorizationEpoch, activeTenantId, contextEpoch },
    unreadCount: 0,
  });
  const { owner, unreadCount } = badge;
  if (
    owner.actorKey !== actorKey ||
    owner.authorizationEpoch !== authorizationEpoch ||
    owner.activeTenantId !== activeTenantId ||
    owner.contextEpoch !== contextEpoch
  ) {
    setBadge({
      owner: { actorKey, authorizationEpoch, activeTenantId, contextEpoch },
      unreadCount: 0,
    });
    setConnection(null);
    setConnectionState("disconnected");
    setLatestNotification(null);
  }
  // A consumer can finish an asynchronous read after its original scope is gone.
  const setUnreadCount = useCallback(
    (update: React.SetStateAction<number>) => {
      setBadge((previous) => {
        if (previous.owner !== owner) return previous;
        const count = typeof update === "function" ? update(previous.unreadCount) : update;
        return previous.unreadCount === count ? previous : { owner, unreadCount: count };
      });
    },
    [owner],
  );

  const [isImpersonating, setIsImpersonating] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    return authBroadcast.onImpersonation((eventType) => {
      setIsImpersonating(eventType === "start");
    });
  }, []);

  const pathname = usePathname();
  const isNonHubRoute = pathname?.startsWith("/docs") || pathname?.startsWith("/commercial");

  const connectionRef = useRef<HubConnection | null>(null);
  const isConnectingRef = useRef(false);
  const connectEpochRef = useRef(0);

  const hubUrl = getHubUrl();

  // ── Connect (mirrors SignalRProvider.connect exactly) ────────────

  const connect = useCallback(async () => {
    if (!actorKey || contextEpoch !== getContextCacheEpoch()) return;
    if (
      isConnectingRef.current ||
      connectionRef.current?.state === HubConnectionState.Connected ||
      connectionRef.current?.state === HubConnectionState.Connecting ||
      connectionRef.current?.state === HubConnectionState.Reconnecting
    ) {
      appLogger.debug("[NotifHub] Skipped — already connected or connecting");
      return;
    }

    const token = secureTokenService.getAccessToken();
    if (!token) {
      appLogger.warn("[NotifHub] No access token — cannot connect");
      return;
    }

    const epoch = connectEpochRef.current;
    const isCurrent = () => {
      if (epoch !== connectEpochRef.current || contextEpoch !== getContextCacheEpoch())
        return false;
      const state = useAppStore.getState();
      return (
        selectScopedActorKey(state) === actorKey &&
        computePermissionFingerprint(state.permissions, state.roles, state.restrictedFields) ===
          authorizationEpoch
      );
    };

    try {
      isConnectingRef.current = true;
      setConnectionState("connecting");

      appLogger.debug("[NotifHub] Connecting to", hubUrl, "...");

      const conn = new HubConnectionBuilder()
        .withUrl(hubUrl, {
          accessTokenFactory: () =>
            isCurrent() ? (secureTokenService.getAccessToken() ?? "") : "",
          ...(activeTenantId ? { headers: { "X-Tenant-Context": activeTenantId } } : {}),
        })
        .withAutomaticReconnect({
          nextRetryDelayInMilliseconds: (ctx) =>
            Math.min(Math.pow(2, ctx.previousRetryCount) * 1000, 30_000),
        })
        .configureLogging(LogLevel.None)
        .build();

      // Register event handlers BEFORE start()
      conn.on(HUB_EVENTS.UNREAD_COUNT_UPDATED, (count: number) => {
        if (!isCurrent()) return;
        appLogger.debug("[NotifHub] ⚡ UnreadCountUpdated →", count);
        setUnreadCount(count);
      });

      conn.on(HUB_EVENTS.RECEIVE_NOTIFICATION, (dto: NotificationPushPayload) => {
        if (!isCurrent()) return;
        appLogger.debug("[NotifHub] 📬 ReceiveNotification →", dto.title);
        setLatestNotification(dto);
      });

      conn.onreconnecting(() => {
        if (!isCurrent()) return;
        appLogger.debug("[NotifHub] 🔄 Reconnecting...");
        setConnectionState("reconnecting");
      });
      conn.onreconnected(() => {
        if (!isCurrent()) return;
        appLogger.debug("[NotifHub] ✅ Reconnected");
        setConnectionState("connected");
      });
      conn.onclose((err) => {
        appLogger.debug("[NotifHub] 🔌 Closed", err?.message ?? "");
        if (connectionRef.current === conn) {
          setConnectionState("disconnected");
          setConnection(null);
          connectionRef.current = null;
        }
      });

      await conn.start();

      if (!isCurrent()) {
        await conn.stop().catch(() => {});
        return;
      }

      connectionRef.current = conn;
      setConnection(conn);
      setConnectionState("connected");
      isConnectingRef.current = false;

      appLogger.debug("[NotifHub] ✅ Connected to", hubUrl);
    } catch (err) {
      appLogger.error("[NotifHub] ❌ Connection FAILED:", err);
      if (isCurrent()) {
        setConnectionState("disconnected");
        setConnection(null);
        connectionRef.current = null;
        isConnectingRef.current = false;
      }
    }
  }, [hubUrl, activeTenantId, contextEpoch, actorKey, authorizationEpoch, setUnreadCount]);

  // ── Auto-connect on auth, token, or tenant context change ──────

  useEffect(() => {
    if (isNonHubRoute) return;

    let connectTimer: ReturnType<typeof setTimeout> | null = null;
    let disconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const checkAndConnect = () => {
      if (
        isAuthenticated &&
        actorKey &&
        secureTokenService.hasToken() &&
        !mustChangePassword &&
        !requireMfaEnrollment
      ) {
        appLogger.debug("[NotifHub] isAuthenticated=true, calling connect()");
        if (connectTimer) clearTimeout(connectTimer);
        connectTimer = setTimeout(() => {
          connectTimer = null;
          void connect();
        }, 0);
      } else if (!isAuthenticated || !actorKey || mustChangePassword || requireMfaEnrollment) {
        appLogger.debug(
          "[NotifHub] isAuthenticated=false, mustChangePassword=true, or requireMfaEnrollment=true — tearing down",
        );
        if (connectTimer) {
          clearTimeout(connectTimer);
          connectTimer = null;
        }
        connectEpochRef.current += 1;
        isConnectingRef.current = false;
        connectionRef.current?.stop();
        connectionRef.current = null;
        if (disconnectTimer) clearTimeout(disconnectTimer);
        disconnectTimer = setTimeout(() => {
          disconnectTimer = null;
          setConnection(null);
          setConnectionState("disconnected");
          setUnreadCount(0);
          setLatestNotification(null);
        }, 0);
      }
    };

    // Run check initially
    checkAndConnect();

    // Subscribe to access token updates to connect immediately when token is resolved
    const unsubscribe = secureTokenService.subscribe(() => {
      checkAndConnect();
    });

    return () => {
      if (connectTimer) clearTimeout(connectTimer);
      if (disconnectTimer) clearTimeout(disconnectTimer);
      unsubscribe();
      connectEpochRef.current += 1;
      isConnectingRef.current = false;
      connectionRef.current?.stop();
      connectionRef.current = null;
      setConnection(null);
      setConnectionState("disconnected");
      setUnreadCount(0);
      setLatestNotification(null);
    };
  }, [
    isAuthenticated,
    mustChangePassword,
    requireMfaEnrollment,
    isNonHubRoute,
    activeTenantId,
    actorKey,
    authorizationEpoch,
    setUnreadCount,
    isImpersonating,
    connect,
  ]);

  const contextValue = useMemo(
    () => ({
      connection,
      connectionState,
      unreadCount,
      latestNotification,
      setUnreadCount,
    }),
    [connection, connectionState, unreadCount, latestNotification, setUnreadCount],
  );

  return (
    <NotificationHubContext.Provider value={contextValue}>
      {children}
    </NotificationHubContext.Provider>
  );
}
