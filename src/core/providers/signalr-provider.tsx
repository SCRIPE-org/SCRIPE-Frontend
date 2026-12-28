"use client";

/**
 * SignalR Provider — Shared connection context.
 *
 * Maintains a SINGLE SignalR connection shared across all pages.
 * Auto-connects when authenticated, disconnects on logout.
 *
 * Place inside AppProvider after auth-related providers.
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
import { HUB_PATHS } from "@core/common/constants/signalr";

// ─── Types ───────────────────────────────────────────────────────────
export type SignalRConnectionState = "disconnected" | "connecting" | "connected" | "reconnecting";

interface SignalRContextValue {
  /** The shared HubConnection instance (null until first connect) */
  connection: HubConnection | null;
  /** Current connection state */
  connectionState: SignalRConnectionState;
}

// ─── Context ─────────────────────────────────────────────────────────
const SignalRContext = createContext<SignalRContextValue>({
  connection: null,
  connectionState: "disconnected",
});

/** Access the shared SignalR connection from any component */
export function useSignalRContext(): SignalRContextValue {
  return useContext(SignalRContext);
}

// ─── Hub URL helper ──────────────────────────────────────────────────
function getHubUrl(hubPath: string): string {
  const apiUrl = process.env.VITE_API_URL || "http://localhost:5035/api";
  const origin = apiUrl.replace(/\/api\/?$/, "");
  return `${origin}${hubPath}`;
}

// ─── Provider Component ──────────────────────────────────────────────
interface SignalRProviderProps {
  /** Hub path relative to API origin (default: HUB_PATHS.AUDIT) */
  hubPath?: string;
  children: React.ReactNode;
}

export function SignalRProvider({ hubPath = HUB_PATHS.AUDIT, children }: SignalRProviderProps) {
  // Use STATE (not ref) for the connection so context consumers re-render
  const [connection, setConnection] = useState<HubConnection | null>(null);
  const [connectionState, setConnectionState] = useState<SignalRConnectionState>("disconnected");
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
  const [owner, setOwner] = useState({
    actorKey,
    authorizationEpoch,
    activeTenantId,
    contextEpoch,
  });
  if (
    owner.actorKey !== actorKey ||
    owner.authorizationEpoch !== authorizationEpoch ||
    owner.activeTenantId !== activeTenantId ||
    owner.contextEpoch !== contextEpoch
  ) {
    setOwner({ actorKey, authorizationEpoch, activeTenantId, contextEpoch });
    setConnection(null);
    setConnectionState("disconnected");
  }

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

  // Ref to track the latest connection for cleanup (avoids stale closures)
  const connectionRef = useRef<HubConnection | null>(null);
  // Mutex flag — prevents double-negotiate in React Strict Mode (dev only)
  const isConnectingRef = useRef(false);
  const connectEpochRef = useRef(0);

  const hubUrl = getHubUrl(hubPath);

  const connect = useCallback(async () => {
    if (!actorKey || contextEpoch !== getContextCacheEpoch()) return;
    // Guard: skip if already connected, connecting, or a connect() call is in-flight
    if (
      isConnectingRef.current ||
      connectionRef.current?.state === HubConnectionState.Connected ||
      connectionRef.current?.state === HubConnectionState.Connecting ||
      connectionRef.current?.state === HubConnectionState.Reconnecting
    ) {
      return;
    }

    const token = secureTokenService.getAccessToken();
    if (!token) return;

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

      const conn = new HubConnectionBuilder()
        .withUrl(hubUrl, {
          accessTokenFactory: () =>
            isCurrent() ? (secureTokenService.getAccessToken() ?? "") : "",
          ...(activeTenantId ? { headers: { "X-Tenant-Context": activeTenantId } } : {}),
        })
        .withAutomaticReconnect({
          nextRetryDelayInMilliseconds: (retryContext) => {
            // Exponential backoff: 1s, 2s, 4s, 8s, 16s, cap at 30s
            return Math.min(Math.pow(2, retryContext.previousRetryCount) * 1000, 30_000);
          },
        })
        .configureLogging(LogLevel.None)
        .build();

      // Lifecycle handlers
      conn.onreconnecting(() => {
        if (!isCurrent()) return;
        setConnectionState("reconnecting");
      });
      conn.onreconnected(() => {
        if (!isCurrent()) return;
        setConnectionState("connected");
      });
      conn.onclose(() => {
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

      // Update BOTH ref (for guards) and state (for context consumers)
      connectionRef.current = conn;
      setConnection(conn);
      setConnectionState("connected");
      isConnectingRef.current = false;
    } catch {
      if (isCurrent()) {
        setConnectionState("disconnected");
        setConnection(null);
        connectionRef.current = null;
        isConnectingRef.current = false;
      }
    }
  }, [hubUrl, activeTenantId, contextEpoch, actorKey, authorizationEpoch]);

  // Auto-connect on auth, token, or tenant context change; disconnect on switch/logout/unmount
  useEffect(() => {
    if (isNonHubRoute) return; // Skip SignalR on docs, commercial, and isolated preview routes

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
        if (connectTimer) clearTimeout(connectTimer);
        connectTimer = setTimeout(() => {
          connectTimer = null;
          void connect();
        }, 0);
      } else if (!isAuthenticated || !actorKey || mustChangePassword || requireMfaEnrollment) {
        // User logged out, must change password, or requires MFA enrollment — tear down connection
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
    };
  }, [
    isAuthenticated,
    mustChangePassword,
    requireMfaEnrollment,
    isNonHubRoute,
    activeTenantId,
    actorKey,
    authorizationEpoch,
    isImpersonating,
    connect,
  ]);

  // Memoize context value to prevent unnecessary child re-renders
  const contextValue = useMemo(
    () => ({
      connection,
      connectionState,
    }),
    [connection, connectionState],
  );

  return <SignalRContext.Provider value={contextValue}>{children}</SignalRContext.Provider>;
}
