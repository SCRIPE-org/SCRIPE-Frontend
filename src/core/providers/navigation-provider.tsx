"use client";

/**
 * NavigationProvider — Thin TanStack Query Orchestrator (v2)
 *
 * Responsibilities (v2 — dramatically simplified):
 *  1. On login: fire GET /menus/navigation/routes → seeds useNavigationStore.allRoutes (eager)
 *  2. On login: fire GET /menus/navigation → seeds useNavigationStore.defaultWorkspace + groups
 *  3. Expose fetchWorkspaceMenu(key) → fires GET /menus/navigation?workspace={key} (JIT)
 *  4. Listen for impersonation/tenant changes → store.reset() + queryClient.invalidate
 *
 * What this provider does NOT do (v2):
 *  ❌ Maintain its own React state for navigation data (Zustand store handles this)
 *  ❌ Read/write localStorage manually (Zustand persist handles this)
 *  ❌ Implement hasPageAccess (store.hasRouteAccess() handles this)
 *  ❌ Manage jitRoutes / jitMenus (store.workspaces Map handles this)
 *
 * Context API surface is intentionally minimal — most consumers should read
 * from useNavigationStore directly rather than through this context.
 *
 * Performance (v2.1):
 *  All WRITE operations use useNavigationStore.getState() directly — this avoids
 *  subscribing to the full Zustand snapshot, which would cause the provider to
 *  re-render on every unrelated store change (activeRootItemId, isWorkspaceSwitching…).
 *  Only the two slices that drive the legacy context value (isInitialLoading,
 *  defaultWorkspace) use granular Zustand selectors.
 */

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useState,
} from "react";
import type React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { authBroadcast } from "@core/common/broadcast-auth";
import {
  ContextScopeStaleError,
  getContextCacheEpoch,
  isContextEpochStale,
  runWithContextEpochFence,
} from "@core/cache/context-epoch-fence";
import { computePermissionFingerprint } from "@core/cache/effective-query-scope";
import { unwrapStoreSelectorBool } from "@core/cache/effective-scope-math";
import { useAppStore } from "@core/store/useAppStore";
import { useServices } from "@core/providers/service-provider";
import { useUserContext } from "@core/hooks/useUserContext";
import { appLogger } from "@core/common/logger";
import { secureTokenService } from "@core/common/secure-token-service";
import { extractEligibleDeepLink } from "@core/common/redirect-safety";
import { normalizeRoutePath } from "@core/config/app-route-manifest";

import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import type { NavigationData } from "@core/navigation/domain/entities/NavigationData";
import type { MenuItemActions } from "@core/navigation/domain/entities/MenuItem";
import { CACHE_EXPIRY, STORAGE_KEYS } from "@core/config/storage-keys";

// ── Query Keys ──────────────────────────────────────────────────────────────
export const NAV_QUERY_KEYS = {
  bootstrap: (contextKey: string) => ["navigation", "bootstrap", contextKey] as const,
  workspace: (key: string, contextKey: string) =>
    ["navigation", "workspace", key, contextKey] as const,
};

const BOOTSTRAP_REDIRECT_PATHNAMES = new Set([
  "/",
  "/login",
  "/magic-link",
  "/sso/callback",
  "/sso/saml/callback",
  "/change-password",
]);

/**
 * True when an error represents a transient network or 5xx/408 server error
 * that is safe to retry. Never retries 401/403 authorization or 429 rate-limit failures.
 */
export function isTransientHttpError(err: unknown): boolean {
  if (err instanceof ContextScopeStaleError) return false;
  if (!err || typeof err !== "object") return true;
  const record = err as Record<string, unknown>;
  const details =
    record.details && typeof record.details === "object"
      ? (record.details as Record<string, unknown>)
      : null;
  const response =
    record.response && typeof record.response === "object"
      ? (record.response as Record<string, unknown>)
      : null;

  const status =
    (typeof record.statusCode === "number" ? record.statusCode : undefined) ??
    (typeof record.status === "number" ? record.status : undefined) ??
    (typeof details?.statusCode === "number" ? details.statusCode : undefined) ??
    (typeof response?.status === "number" ? response.status : undefined);

  if (typeof status !== "number") return true;
  if (status === 401 || status === 403 || status === 429) return false;
  if (status >= 400 && status < 500 && status !== 408) return false;
  return true;
}

function hasLiveAccessToken(): boolean {
  if (typeof secureTokenService.getAccessToken === "function") {
    return Boolean(secureTokenService.getAccessToken());
  }
  return secureTokenService.hasToken();
}

function isSessionActiveForNavFetch(): boolean {
  const appState = typeof useAppStore?.getState === "function" ? useAppStore.getState() : null;
  return Boolean(
    appState?.isAuthenticated &&
    appState.user?.username &&
    !appState.isAuthTransitioning &&
    !appState.mustChangePassword &&
    !appState.requireMfaEnrollment &&
    hasLiveAccessToken(),
  );
}

// ── Context (minimal surface) ───────────────────────────────────────────────
export interface NavigationContextType {
  /**
   * Fetch (or return cached) JIT workspace menu.
   * Returns null on failure — caller should handle gracefully.
   */
  fetchWorkspaceMenu: (workspaceKey: string) => Promise<NavigationData | null>;
  /** Force re-fetch of default workspace + routes (e.g. after settings change) */
  refreshNavigation: () => Promise<void>;
  // ── Legacy compat — delegates to store ─────────────────────────────
  /** @deprecated Use useNavigationStore().hasRouteAccess() directly */
  hasPageAccess: (pathname: string) => boolean;
  /** @deprecated Use useNavigationStore().getPageActions() directly */
  getPageActions: (pathname: string) => MenuItemActions | null;
  /** @deprecated Use Array.from(useNavigationStore().allRoutes) directly */
  getRoutes: () => string[];
  /** @deprecated Use useNavigationStore().defaultWorkspace directly */
  navigationData: NavigationData | null;
  isLoading: boolean;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

// ── Provider ────────────────────────────────────────────────────────────────
export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const { navigationRepository } = useServices();
  const isAuthenticated = unwrapStoreSelectorBool(
    useAppStore((s) => s.isAuthenticated),
    "isAuthenticated",
  );
  const mustChangePassword = unwrapStoreSelectorBool(
    useAppStore((s) => s.mustChangePassword),
    "mustChangePassword",
  );
  const requireMfaEnrollment = unwrapStoreSelectorBool(
    useAppStore((s) => s.requireMfaEnrollment),
    "requireMfaEnrollment",
  );
  const hasHydrated = unwrapStoreSelectorBool(
    useAppStore((s) => s._hasHydrated),
    "_hasHydrated",
  );
  const { activeTenantId } = useUserContext();
  const tenantId = activeTenantId;
  const queryClient = useQueryClient();

  // ── Granular selectors — only the two slices we need in the render path ───
  // All WRITE operations use getState() so this provider doesn't subscribe to
  // the full store snapshot and re-render on unrelated state changes.
  const isInitialLoading = useNavigationStore((s) => s.isInitialLoading);
  const defaultWorkspace = useNavigationStore((s) => s.defaultWorkspace);
  // Read persisted contextKey exactly once — used in the one-time guard effect.
  const persistedContextKey = useNavigationStore((s) => s.routesContextKey || s.contextKey);

  // ── Context key — identifies this user+tenant combination ─────────────────
  // MUST be username, not user.id: id is IIdEncryptionService.Encrypt(guid),
  // which is randomized-IV AEAD ciphertext — a fresh, different string on
  // every /auth/user/principal response for the SAME underlying user. Keying the nav
  // queries (and the store's own persisted contextKey guard above) off a
  // value that never repeats for "the same user" means the eager routes/
  // default-workspace queries restart under a brand new cache key on every
  // user-object refresh instead of ever settling — DashboardLayout's
  // isNavReady gate then waits forever and the welcome loader never clears.
  // username is stable and unique per user; tenantId is the raw JWT claim,
  // not encrypted, so it doesn't have this problem.
  const userId = useAppStore((s) => s.user?.username ?? "");
  const permissions = useAppStore((s) => s.permissions);
  const roles = useAppStore((s) => s.roles);
  const restrictedFields = useAppStore((s) => s.restrictedFields);
  const permDigest = useMemo(
    () => computePermissionFingerprint(permissions, roles, restrictedFields),
    [permissions, roles, restrictedFields],
  );
  const serverIsImpersonating = useAppStore((s) =>
    typeof s.user?.isImpersonating === "boolean" ? s.user.isImpersonating : null,
  );
  const [localImpersonating, setIsImpersonating] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
    } catch {
      return false;
    }
  });
  const isImpersonating = !isAuthenticated
    ? false
    : serverIsImpersonating !== null
      ? serverIsImpersonating
      : localImpersonating;
  const contextKey = `${tenantId ?? "platform"}:${userId}`;
  const queryContextKey = `${contextKey}:p${permDigest}:i${isImpersonating ? "1" : "0"}`;

  // Track token availability to coordinate with silent refresh
  const isAuthTransitioning = unwrapStoreSelectorBool(
    useAppStore((s) => s.isAuthTransitioning ?? false),
    "isAuthTransitioning",
  );
  const [hasToken, setHasToken] = useState(() => hasLiveAccessToken());

  useEffect(() => {
    const syncToken = () => {
      setHasToken(hasLiveAccessToken());
    };
    syncToken();
    const unsubscribe = secureTokenService.subscribe(syncToken);
    return unsubscribe;
  }, []);

  const isReady =
    hasHydrated &&
    isAuthenticated &&
    Boolean(userId) &&
    !isAuthTransitioning &&
    !mustChangePassword &&
    !requireMfaEnrollment &&
    hasToken;

  // ── Cross-context cache invalidation guard ────────────────────────────────
  // If the rehydrated store was for a different user/tenant, reset it first.
  const guardedOnce = useRef(false);
  const autoFetchDone = useRef(false);

  useEffect(() => {
    if (!isReady || !isSessionActiveForNavFetch() || guardedOnce.current) return;
    guardedOnce.current = true;

    if (persistedContextKey && persistedContextKey !== contextKey) {
      appLogger.auth(
        `[NavigationProvider] Context mismatch (${persistedContextKey} ≠ ${contextKey}) — resetting store`,
      );
      useNavigationStore.getState().clearRouteData();
      useNavigationStore.getState().reset();
      autoFetchDone.current = false; // Allow auto-fetch to fire for the new context
    }
    // persistedContextKey is read once at guard time — after that guardedOnce prevents re-runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, contextKey]);

  // ── Single-Pass Bootstrap Query (routes + descriptors + groups + target tree + landing) ──
  useQuery({
    queryKey: NAV_QUERY_KEYS.bootstrap(queryContextKey),
    queryFn: async ({ signal }) => {
      const capturedEpoch = getContextCacheEpoch();
      if (!isSessionActiveForNavFetch()) {
        throw new Error("Navigation fetch skipped: session inactive");
      }
      try {
        const pathname =
          typeof window !== "undefined"
            ? normalizeRoutePath(window.location.pathname).toLowerCase()
            : "";
        const redirectParam =
          typeof window !== "undefined" && BOOTSTRAP_REDIRECT_PATHNAMES.has(pathname)
            ? extractEligibleDeepLink(new URLSearchParams(window.location.search).get("redirect"))
            : null;
        const result = await runWithContextEpochFence(
          capturedEpoch,
          () => navigationRepository.fetchNavigationBootstrap(redirectParam),
          signal,
        );
        if (isContextEpochStale(capturedEpoch, signal) || !isSessionActiveForNavFetch()) {
          throw new ContextScopeStaleError();
        }
        useNavigationStore.getState().initializeBootstrap(result, contextKey);
        return result;
      } catch (err) {
        if (
          err instanceof ContextScopeStaleError ||
          isContextEpochStale(capturedEpoch, signal) ||
          !isSessionActiveForNavFetch()
        ) {
          throw err;
        }
        const message = err instanceof Error ? err.message : "Failed to load navigation";
        useNavigationStore.getState().setRoutesError(message, contextKey);
        throw err;
      }
    },
    enabled: isReady,
    staleTime: CACHE_EXPIRY.NAVIGATION,
    gcTime: CACHE_EXPIRY.NAVIGATION * 2,
    retry: (failureCount, err) =>
      isSessionActiveForNavFetch() && failureCount < 2 && isTransientHttpError(err),
  });

  // ── Mutation: JIT workspace fetch ─────────────────────────────────────────
  const workspaceMutation = useMutation({
    mutationFn: async (workspaceKey: string) => {
      const capturedEpoch = getContextCacheEpoch();
      if (!isSessionActiveForNavFetch()) {
        throw new ContextScopeStaleError();
      }
      // Always read from live state to avoid stale closure cache hits
      const s = useNavigationStore.getState();
      // Return cached data from store if already loaded
      if (s.hasWorkspaceData(workspaceKey)) {
        return s.workspaces.get(workspaceKey)!;
      }

      useNavigationStore.getState().setIsWorkspaceSwitching(true);
      try {
        const data = await runWithContextEpochFence(capturedEpoch, () =>
          navigationRepository.fetchWorkspaceMenu(workspaceKey),
        );
        if (isContextEpochStale(capturedEpoch) || !isSessionActiveForNavFetch()) {
          throw new ContextScopeStaleError();
        }
        useNavigationStore.getState().setWorkspaceData(workspaceKey, data);
        // Seed TanStack Query cache too — so it knows this is fresh
        queryClient.setQueryData(NAV_QUERY_KEYS.workspace(workspaceKey, queryContextKey), data);
        return data;
      } finally {
        if (!isContextEpochStale(capturedEpoch)) {
          useNavigationStore.getState().setIsWorkspaceSwitching(false);
        }
      }
    },
  });

  const fetchWorkspaceMenu = useCallback(
    async (workspaceKey: string): Promise<NavigationData | null> => {
      if (!isSessionActiveForNavFetch()) {
        return null;
      }
      try {
        return await workspaceMutation.mutateAsync(workspaceKey);
      } catch (err) {
        if (!(err instanceof ContextScopeStaleError)) {
          appLogger.error("[NavigationProvider] JIT workspace fetch failed:", err);
        }
        return null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryContextKey],
  );

  const refreshNavigation = useCallback(async () => {
    const state = useNavigationStore.getState();
    // Preserve live shell UI state when already hydrated so in-context preference saves
    // sync Hub/Rail/Topbar without unmounting the active page into a loading screen.
    if (state.routesError || !state.routesLoaded) {
      state.clearRouteData();
      state.reset();
    }
    autoFetchDone.current = false; // Allow auto-fetch to fire after full refresh
    await queryClient.invalidateQueries({ queryKey: ["navigation"] });
  }, [queryClient]);

  // ── Impersonation listener ─────────────────────────────────────────────────
  useEffect(() => {
    return authBroadcast.onImpersonation((type) => {
      appLogger.auth("[NavigationProvider] Impersonation event — resetting navigation");
      setIsImpersonating(type === "start");
      useNavigationStore.getState().clearRouteData();
      useNavigationStore.getState().reset();
      autoFetchDone.current = false; // Allow auto-fetch for impersonated user
      void queryClient.invalidateQueries({ queryKey: ["navigation"] });
    });
  }, [queryClient]);

  // When auth ends, purge cached navigation state immediately so the next user starts clean
  const wasReadyRef = useRef<boolean>(isReady);
  const prevContextRef = useRef<string | "__initial__">("__initial__");

  useEffect(() => {
    if (wasReadyRef.current && !isReady) {
      appLogger.auth("[NavigationProvider] Auth session ended — clearing navigation store");
      setIsImpersonating(false);
      useNavigationStore.getState().clearRouteData();
      useNavigationStore.getState().reset();
      autoFetchDone.current = false;
      queryClient.removeQueries({ queryKey: ["navigation"] });
      prevContextRef.current = "__initial__";
    }
    wasReadyRef.current = isReady;
  }, [isReady, queryClient]);

  // When tenant context, actor, permissions, or impersonation changes, clear and refetch cleanly
  useEffect(() => {
    if (!isReady || !isSessionActiveForNavFetch()) return;
    if (prevContextRef.current === "__initial__") {
      prevContextRef.current = queryContextKey;
      return;
    }
    if (prevContextRef.current !== queryContextKey) {
      const previousContext = prevContextRef.current;
      prevContextRef.current = queryContextKey;
      appLogger.auth(
        `[NavigationProvider] Context changed (${previousContext} → ${queryContextKey}) — resetting navigation`,
      );
      useNavigationStore.getState().clearRouteData();
      useNavigationStore.getState().reset();
      autoFetchDone.current = false; // Allow auto-fetch for the new context
      queryClient.invalidateQueries({ queryKey: ["navigation"] });
    }
  }, [isReady, queryContextKey, queryClient]);

  // ── Auto-fetch active workspace on boot (Gap 1 + Gap 5 fix) ───────────────
  // After page refresh, activeWorkspaceKey is restored from localStorage while
  // the workspaces Map only contains whichever workspace bootstrap pre-hydrated
  // (e.g. "crm" for a CRM-enforced user). Fetch whenever activeWorkspaceKey lacks
  // hydrated menu data so any active workspace renders its sidebar cleanly.
  const activeWorkspaceKey = useNavigationStore((s) => s.activeWorkspaceKey);

  useEffect(() => {
    if (!isReady || !isSessionActiveForNavFetch() || isInitialLoading || autoFetchDone.current) {
      return;
    }

    const state = useNavigationStore.getState();
    const { workspaceGroups } = state;

    // workspaceGroups are loaded by bootstrap — if empty, bootstrap hasn't resolved yet
    if (workspaceGroups.length === 0) return;

    // Guard: skip the "__default__" sentinel key — it's an internal Map key, not a real workspace
    if (
      activeWorkspaceKey &&
      activeWorkspaceKey !== "__default__" &&
      !state.hasWorkspaceData(activeWorkspaceKey)
    ) {
      autoFetchDone.current = true;
      appLogger.debug(
        `[NavigationProvider] Boot: active workspace "${activeWorkspaceKey}" lacks hydrated menu data — auto-fetching`,
      );
      fetchWorkspaceMenu(activeWorkspaceKey);
    }
  }, [isReady, isInitialLoading, activeWorkspaceKey, fetchWorkspaceMenu]);

  // ── Context value (backwards-compat delegation to store) ─────────────────
  // isInitialLoading + defaultWorkspace come from granular selectors above.
  // All method calls go through getState() to stay decoupled from the render cycle.
  const value = useMemo<NavigationContextType>(
    () => ({
      fetchWorkspaceMenu,
      refreshNavigation,
      // Legacy compat — reads always go via getState() so no stale closure risk
      hasPageAccess: (pathname) => useNavigationStore.getState().hasRouteAccess(pathname),
      getPageActions: (pathname) => useNavigationStore.getState().getPageActions(pathname),
      getRoutes: () => Array.from(useNavigationStore.getState().allRoutes),
      navigationData: defaultWorkspace,
      isLoading: isInitialLoading,
    }),
    [fetchWorkspaceMenu, refreshNavigation, defaultWorkspace, isInitialLoading],
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

// ── Hooks ───────────────────────────────────────────────────────────────────

export function useNavigation(): NavigationContextType {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error("useNavigation must be used within NavigationProvider");
  }
  return ctx;
}

/**
 * Optional variant returning null when mounted outside `<NavigationProvider>`
 * (e.g. isolated shell component unit tests).
 */
export function useOptionalNavigation(): NavigationContextType | null {
  return useContext(NavigationContext) ?? null;
}
