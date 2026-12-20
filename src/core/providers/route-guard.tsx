"use client";

/**
 * RouteGuard (v3.1 — Synchronous Fail-Closed Security & Zero-Blank-Flash Gate)
 *
 * Enforces unified fail-closed route security & contextual access control:
 *  1. SSR + client pre-mount gate: never renders protected `{children}` before
 *     client mount or store hydration (`!isMounted || authLoading`).
 *  2. Synchronous route authorization during render (`resolveRouteAccessSync`):
 *     intra-context navigations between authorized routes (e.g. `/account/integrations`
 *     -> `/account/integrations/new` or `/overview` -> `/crm`) resolve `"allow"` on the
 *     very first render without resetting to `loading` or unmounting persistent layouts,
 *     while unauthorized transitions still block children synchronously (zero flash).
 *  3. Authoritative manifest (`APP_ROUTE_MANIFEST`): zero `SYSTEM_PAGES` or module
 *     prefix bypasses, inline unavailable recovery for `dev`/`retired` routes, and
 *     clean 404 pass-through for unknown paths.
 *  4. Auth matrix (token x store state) with `?redirect=` preservation validated
 *     by `isSafeRedirectTarget`, non-leaking principal restoration, and complete
 *     `forceLogout()` cleanup (`app-storage` + nav store + tokens).
 *  5. Fail-closed PBAC (`canAccessPage`) + synced navigation (`isNavSyncedForContext`)
 *     + explicit `NavigationErrorRecovery` (never fail-open).
 *  6. Backend/manifest context, entitlement & availability gates (`TenantContextRequiredGate`,
 *     `PlatformContextRequiredGate`, `FeatureUnavailableGate`, `CapabilityUnavailableGate`)
 *     rendered inside `<DashboardLayout>` without mounting the blocked page component.
 */

import { useEffect, useState, useRef, useCallback, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "@core/routing/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";
import { useServices } from "@core/providers/service-provider";
import { usePermissions } from "@core/hooks/use-permissions";
import { useNavigation } from "@core/providers/navigation-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { USE_DYNAMIC_NAVIGATION } from "@core/config/navigation";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import {
  getRouteAvailability,
  matchAppRoute,
  normalizeRoutePath,
  isManifestPublicRoute,
  type AppRouteManifestEntry,
  type RouteAvailability,
} from "@core/config/app-route-manifest";
import type { AuthorizedRouteDescriptor } from "@core/navigation/domain/interfaces/INavigationRepository";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { LoadingRegion } from "@core/ui/loading-region";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";
import { DeferredDashboardLayout as DashboardLayout } from "@core/ui/layout/deferred-dashboard-layout";
import {
  CapabilityUnavailableGate,
  TenantContextRequiredGate,
  FeatureUnavailableGate,
  PlatformContextRequiredGate,
  NavigationErrorRecovery,
} from "@core/components/tenant-context";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  detectPrincipalDivergence,
  formatActivePrincipalKey,
  getActivePrincipalKey,
  readPersistedAppPrincipalKey,
  setActivePrincipalKey,
  syncActivePrincipalKey,
} from "@core/common/active-principal";
import { appLogger } from "@core/common/logger";
import { authBroadcast, type AuthBroadcastScope } from "@core/common/broadcast-auth";
import { isSafeRedirectTarget, buildPostAuthEntryUrl } from "@core/common/redirect-safety";
import {
  classifyAuthSessionFailure,
  commitSessionPolicyToRestoredStore,
  toTransientAuthRefreshError,
  type AuthFailureClassification,
} from "@core/auth/auth-failure-classifier";
import {
  clearAdoptedTokenPendingPolicyVerification,
  getRecordedTokenSessionPolicy,
  getSessionAuthGeneration,
  getSessionLoginGeneration,
  hasPendingAdoptedPolicyVerification,
  isSupersededAuthFlightError,
  markAdoptedTokenPendingPolicyVerification,
  markLoginMountPreserveSiblingSession,
  recordRefreshSuccess,
  recordTokenSessionPolicy,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";
import { SessionRecoveryView } from "@core/auth/SessionRecoveryView";

interface RouteGuardProps {
  children: React.ReactNode;
}

type GuardOutcome =
  | { kind: "loading" }
  | { kind: "allow" }
  | { kind: "nav_error"; error: string }
  | { kind: "tenant_context_required"; routePattern?: string }
  | { kind: "platform_context_required"; routePattern?: string }
  | { kind: "feature_disabled"; featureKey?: string | null }
  | { kind: "capability_unavailable"; status: "deferred" | "preview"; routePattern?: string }
  | { kind: "route_unavailable"; status: "retired" | "dev"; routePattern?: string };

type RedirectReason =
  | "auth_to_workspace"
  | "login"
  | "pending_payment"
  | "must_change_password"
  | "require_mfa_enrollment"
  | "shell_pbac_denied"
  | "menu_pbac_denied"
  | "nav_denied";

type RouteResolution =
  | { kind: "settled"; outcome: GuardOutcome }
  | { kind: "redirect"; reason: RedirectReason }
  | { kind: "async_refresh_token"; isAuthPage: boolean }
  | { kind: "async_restore_principal" };

interface ResolveRouteAccessParams {
  normalizedPath: string;
  manifestEntry: AppRouteManifestEntry | null;
  routeAvailability?: RouteAvailability;
  isDevBlockedInProd: boolean;
  isPublicRoute: boolean;
  isUnknownRoute: boolean;
  contextKey: string;
  activeTenantId: string | null;
  isAuthenticated: boolean;
  isAuthTransitioning?: boolean;
  hasUser?: boolean;
  hasToken: boolean;
  requirePrincipalVerification?: boolean;
  requirePolicyVerification?: boolean;
  subscriptionStatus: string | null;
  mustChangePassword: boolean;
  requireMfaEnrollment?: boolean;
  routesError: string | null;
  canAccessPage: (path: string) => boolean;
  isNavSyncedForContext: (expectedKey?: string | null) => boolean;
  getRouteDescriptor: (path: string) => AuthorizedRouteDescriptor | null;
  hasRouteAccess: (path: string) => boolean;
}

const STANDARD_AUTH_PAGES = new Set(["/login", "/signup"]);

const MFA_ENROLL_ALLOWED_ROUTES = new Set(["/account/security", "/logout", "/change-password"]);

const ALL_AUTH_PAGES = new Set([
  ...STANDARD_AUTH_PAGES,
  "/forgot-password",
  "/reset-password",
  "/magic-link",
  "/sso/callback",
  "/sso/continue",
  "/sso/saml/callback",
]);

function forceLogout() {
  resetSessionRefreshCoordinator();
  secureTokenService.clearTokens();
  useNavigationStore.getState().reset();
  useSudoStore.getState().reset();
  usePatOneTimeSecretStore.getState().clearPendingReceipt();
  useAppStore.getState().logout();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.APP_STORE);
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
  }
  appLogger.debug(
    "[RouteGuard] Forced logout — cleared tokens, nav store, sudo/pat stores, and app-storage",
  );
}

function buildLoginRedirectUrl(normalizedPath: string): string {
  if (
    !normalizedPath ||
    normalizedPath === "/" ||
    normalizedPath === "/logout" ||
    normalizedPath === "/not-authorized" ||
    ALL_AUTH_PAGES.has(normalizedPath)
  ) {
    return "/login";
  }

  const search = typeof window !== "undefined" ? window.location.search : "";
  const candidate = search ? `${normalizedPath}${search}` : normalizedPath;

  if (!isSafeRedirectTarget(candidate)) {
    return "/login";
  }

  return `/login?redirect=${encodeURIComponent(candidate)}`;
}

const emptySubscribe = () => () => {};
const getClientMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

/**
 * Pure synchronous route authorization evaluator executed during render so valid
 * intra-context transitions resolve immediately without unmounting persistent shells.
 */
function resolveRouteAccessSync({
  normalizedPath,
  manifestEntry,
  routeAvailability = "published",
  isDevBlockedInProd,
  isPublicRoute,
  isUnknownRoute,
  contextKey,
  activeTenantId,
  isAuthenticated,
  isAuthTransitioning = false,
  hasUser = true,
  hasToken,
  requirePrincipalVerification = false,
  requirePolicyVerification = false,
  subscriptionStatus,
  mustChangePassword,
  requireMfaEnrollment = false,
  routesError,
  canAccessPage,
  isNavSyncedForContext,
  getRouteDescriptor,
  hasRouteAccess,
}: ResolveRouteAccessParams): RouteResolution {
  const isStandardAuthPage = STANDARD_AUTH_PAGES.has(normalizedPath);
  const isAuthPage = ALL_AUTH_PAGES.has(normalizedPath);

  // 0. Environment & lifecycle fail-closed gates (inline unavailable state; zero silent redirect)
  if (isDevBlockedInProd) {
    return {
      kind: "settled",
      outcome: {
        kind: "route_unavailable",
        status: "dev",
        routePattern: manifestEntry?.pattern,
      },
    };
  }

  if (manifestEntry && routeAvailability === "retired") {
    return {
      kind: "settled",
      outcome: {
        kind: "route_unavailable",
        status: "retired",
        routePattern: manifestEntry.pattern,
      },
    };
  }

  // 0b. Identity swap / impersonation transition in progress -> hold loading until reload completes
  if (isAuthTransitioning) {
    return { kind: "settled", outcome: { kind: "loading" } };
  }

  // 0c. Explicit logout lifecycle path must never stall behind compliance or PBAC walls
  if (normalizedPath === "/logout") {
    return { kind: "settled", outcome: { kind: "allow" } };
  }

  // 1. Authenticated user landing on standard auth pages -> safe redirect or dashboard
  if (
    isStandardAuthPage &&
    hasToken &&
    isAuthenticated &&
    hasUser &&
    !requirePrincipalVerification &&
    !requirePolicyVerification
  ) {
    return { kind: "redirect", reason: "auth_to_workspace" };
  }

  // 2. Public manifest routes (always allowed without auth unless Case 2 silent refresh or token restoration applies)
  if (isPublicRoute) {
    const needsSilentRefreshOnAuthPage =
      isStandardAuthPage &&
      ((!hasToken && isAuthenticated) ||
        requirePolicyVerification ||
        (hasToken && (!isAuthenticated || !hasUser || requirePrincipalVerification)));
    if (!needsSilentRefreshOnAuthPage) {
      return { kind: "settled", outcome: { kind: "allow" } };
    }
  }

  // 3. Unknown routes (not in APP_ROUTE_MANIFEST) pass through so the host renders 404 cleanly
  if (isUnknownRoute) {
    return { kind: "settled", outcome: { kind: "allow" } };
  }

  // 4. Case 2: No access token in memory (with authenticated store), or adopted token awaiting
  //    authoritative policy verification (even if store isAuthenticated is false) -> silent refresh.
  if ((!hasToken && isAuthenticated) || requirePolicyVerification) {
    return { kind: "async_refresh_token", isAuthPage };
  }

  // 5. Case 3: No token + not authenticated -> /login?redirect=... (or allow auth pages)
  if (!hasToken && !isAuthenticated) {
    if (isAuthPage) {
      return { kind: "settled", outcome: { kind: "allow" } };
    }
    return { kind: "redirect", reason: "login" };
  }

  // 6. Case 4: Token exists without user hydration or while post-refresh principal verification is pending
  if (hasToken && (!isAuthenticated || !hasUser || requirePrincipalVerification)) {
    return { kind: "async_restore_principal" };
  }

  // 7. Case 1: Authenticated with token
  // 7a. PendingPayment lock wall
  if (subscriptionStatus === "PendingPayment") {
    if (normalizedPath !== "/activate-workspace") {
      return { kind: "redirect", reason: "pending_payment" };
    }
    return { kind: "settled", outcome: { kind: "allow" } };
  }

  // 7b. Forced password change wall
  if (mustChangePassword && normalizedPath !== "/change-password") {
    return { kind: "redirect", reason: "must_change_password" };
  }

  // 7b2. Mandatory MFA enrollment wall (runs after mcp=true so forced rotation completes first)
  if (requireMfaEnrollment && !MFA_ENROLL_ALLOWED_ROUTES.has(normalizedPath)) {
    return { kind: "redirect", reason: "require_mfa_enrollment" };
  }

  // 7b3. Release lifecycle gate for deferred / inactive preview routes (after auth walls,
  //      before nav/PBAC/entitlement checks so users never receive false 403 blame or upgrade CTAs).
  if (manifestEntry && (routeAvailability === "deferred" || routeAvailability === "preview")) {
    return {
      kind: "settled",
      outcome: {
        kind: "capability_unavailable",
        status: routeAvailability,
        routePattern: manifestEntry.pattern,
      },
    };
  }

  // 7c. Shell-authenticated routes (non-module & Account World routes)
  if (manifestEntry?.binding === "shell_authenticated") {
    if (!canAccessPage(normalizedPath)) {
      return { kind: "redirect", reason: "shell_pbac_denied" };
    }
    if (manifestEntry.requiresTenantContext && !activeTenantId) {
      return {
        kind: "settled",
        outcome: {
          kind: "tenant_context_required",
          routePattern: manifestEntry.pattern,
        },
      };
    }
    return { kind: "settled", outcome: { kind: "allow" } };
  }

  // 7d. Dynamic navigation synchronization gate for menu_bound routes (NEVER fail-open)
  if (USE_DYNAMIC_NAVIGATION) {
    if (routesError) {
      return { kind: "settled", outcome: { kind: "nav_error", error: routesError } };
    }
    if (!isNavSyncedForContext(contextKey)) {
      return { kind: "settled", outcome: { kind: "loading" } };
    }
  }

  // 7e. Fail-closed PBAC check (`canAccessPage` returns false on missing/unmatched entries)
  if (!canAccessPage(normalizedPath)) {
    return { kind: "redirect", reason: "menu_pbac_denied" };
  }

  // 7f. Context & Feature Entitlement gates (rendered in DashboardLayout WITHOUT mounting children)
  if (USE_DYNAMIC_NAVIGATION) {
    const descriptor = getRouteDescriptor(normalizedPath);

    if (
      descriptor?.accessState === "tenant_context_required" ||
      (!descriptor && manifestEntry?.requiresTenantContext && !activeTenantId)
    ) {
      return {
        kind: "settled",
        outcome: {
          kind: "tenant_context_required",
          routePattern: descriptor?.route ?? manifestEntry?.pattern,
        },
      };
    }

    if (descriptor?.accessState === "platform_context_required") {
      return {
        kind: "settled",
        outcome: {
          kind: "platform_context_required",
          routePattern: descriptor?.route ?? manifestEntry?.pattern,
        },
      };
    }

    if (descriptor?.accessState === "feature_disabled") {
      return {
        kind: "settled",
        outcome: {
          kind: "feature_disabled",
          featureKey: descriptor.requiredFeature ?? null,
        },
      };
    }

    // 7g. Navigation Store menu membership gate (menu_bound route must be authorized)
    if (!hasRouteAccess(normalizedPath)) {
      return { kind: "redirect", reason: "nav_denied" };
    }
  }

  return { kind: "settled", outcome: { kind: "allow" } };
}

function renderLoadingScreen() {
  return (
    <div className="flex min-h-screen bg-nx-ground">
      <LoadingRegion loading={true} testId="route-guard-loading" className="flex min-w-0 flex-1">
        <ShellBootstrapSkeleton variant="app" fullViewport />
      </LoadingRegion>
    </div>
  );
}

export function RouteGuard({ children }: RouteGuardProps) {
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const isAuthTransitioning = useAppStore((state) => state.isAuthTransitioning ?? false);
  const hasHydrated = useAppStore((state) => state._hasHydrated);
  const setAuth = useAppStore((state) => state.setAuth);
  const subscriptionStatus = useAppStore((state) => state.subscriptionStatus);
  const mustChangePassword = useAppStore((state) => state.mustChangePassword);
  const requireMfaEnrollment = useAppStore((state) => state.requireMfaEnrollment);
  const username = useAppStore((state) => state.user?.username ?? "");

  const { activeTenantId } = useAdminContext();
  const { refreshNavigation } = useNavigation();
  const { authRepository } = useServices();
  const { canAccessPage } = usePermissions();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname() || "/";

  const routesLoaded = useNavigationStore((s) => s.routesLoaded);
  const routesContextKey = useNavigationStore((s) => s.routesContextKey);
  const routesError = useNavigationStore((s) => s.routesError);
  const routesLoadedAt = useNavigationStore((s) => s.routesLoadedAt);
  const isNavSyncedForContext = useCallback(
    (expectedKey?: string | null) =>
      useNavigationStore.getState().isNavSyncedForContext(expectedKey),
    [],
  );
  const getRouteDescriptor = useCallback(
    (p: string) => useNavigationStore.getState().getRouteDescriptor(p),
    [],
  );
  const hasRouteAccess = useCallback(
    (p: string) => useNavigationStore.getState().hasRouteAccess(p),
    [],
  );

  const authLoading = !hasHydrated;
  const normalizedPath = normalizeRoutePath(pathname);
  const manifestEntry = matchAppRoute(normalizedPath);
  const routeAvailability: RouteAvailability = manifestEntry
    ? getRouteAvailability(manifestEntry)
    : "published";
  const isDevBlockedInProd = Boolean(
    manifestEntry &&
    (routeAvailability === "dev" || manifestEntry.devOnly) &&
    process.env.NODE_ENV === "production",
  );
  const isRetiredRoute = Boolean(manifestEntry && routeAvailability === "retired");
  const isPublicRoute =
    !isDevBlockedInProd && !isRetiredRoute && isManifestPublicRoute(normalizedPath);
  const isUnknownRoute = manifestEntry === null;
  const contextKey = `${activeTenantId ?? "platform"}:${username}`;
  const permissionsKey = useAppStore((state) => (state.permissions ?? []).join(","));

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    getClientMountedSnapshot,
    getServerMountedSnapshot,
  );
  const [checkTrigger, setCheckTrigger] = useState(0);
  const [failedAuthPageRefreshKey, setFailedAuthPageRefreshKey] = useState<string | null>(null);
  const [supersededLoginReleasedPath, setSupersededLoginReleasedPath] = useState<string | null>(
    null,
  );
  const [pendingPrincipalVerification, setPendingPrincipalVerification] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const hasTransientFailureRef = useRef(false);
  const activeTransientFailureRef = useRef<{
    sessionScopeKey: string;
    classification: AuthFailureClassification;
    message: string;
    preserveAuthRecovery?: boolean;
    enteredSessionInstanceId?: string | null;
    enteredOriginInstanceId?: string | null;
    enteredFromSuperseded?: boolean;
  } | null>(null);
  const [transientSessionFailure, setTransientSessionFailureState] = useState<{
    sessionScopeKey: string;
    classification: AuthFailureClassification;
    message: string;
    preserveAuthRecovery?: boolean;
    enteredSessionInstanceId?: string | null;
    enteredOriginInstanceId?: string | null;
    enteredFromSuperseded?: boolean;
  } | null>(null);
  const setTransientSessionFailure = useCallback(
    (
      next: {
        sessionScopeKey: string;
        classification: AuthFailureClassification;
        message: string;
        preserveAuthRecovery?: boolean;
        enteredSessionInstanceId?: string | null;
        enteredOriginInstanceId?: string | null;
        enteredFromSuperseded?: boolean;
      } | null,
    ) => {
      if (next === null) {
        activeTransientFailureRef.current = null;
        hasTransientFailureRef.current = false;
        setTransientSessionFailureState(null);
        return;
      }
      const enriched = {
        ...next,
        enteredSessionInstanceId:
          next.enteredSessionInstanceId !== undefined
            ? next.enteredSessionInstanceId
            : (authBroadcast.getSessionInstanceId?.() ?? null),
        enteredOriginInstanceId:
          next.enteredOriginInstanceId !== undefined
            ? next.enteredOriginInstanceId
            : (authBroadcast.readOriginSessionInstanceId?.() ?? null),
      };
      activeTransientFailureRef.current = enriched;
      hasTransientFailureRef.current = true;
      setTransientSessionFailureState(enriched);
    },
    [],
  );

  const sessionRecoveryScopeKey = `${contextKey}:${isAuthenticated ? "1" : "0"}`;
  const targetKey = [
    normalizedPath,
    contextKey,
    permissionsKey,
    isAuthenticated ? "1" : "0",
    subscriptionStatus ?? "",
    mustChangePassword ? "1" : "0",
    requireMfaEnrollment ? "1" : "0",
    routesLoaded ? "1" : "0",
    routesContextKey ?? "",
    routesError ?? "",
    String(routesLoadedAt ?? ""),
    String(checkTrigger),
  ].join("::");

  const hasRedirected = useRef(false);
  const isRefreshing = useRef(false);
  const isRestoringPrincipal = useRef(false);
  const isMountedRef = useRef(true);
  const supersededRetryRef = useRef<{
    scopeKey: string;
    token: string | null;
    originInstanceId: string | null;
    count: number;
  }>({ scopeKey: "", token: null, originInstanceId: null, count: 0 });
  const latestTargetRef = useRef({
    targetKey,
    sessionRecoveryScopeKey,
    normalizedPath,
    activeTenantId,
    isAuthPage: ALL_AUTH_PAGES.has(normalizedPath),
  });

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Store callback/service helpers in a ref synced after commit so unstable hook
  // references (e.g., fresh provider objects or test mocks) never re-trigger effects.
  const latestDepsRef = useRef({
    canAccessPage,
    router,
    queryClient,
    authRepository,
    setAuth,
    hasRouteAccess,
  });

  useEffect(() => {
    latestDepsRef.current = {
      canAccessPage,
      router,
      queryClient,
      authRepository,
      setAuth,
      hasRouteAccess,
    };
  });

  // Reset redirect guard synchronously inside effect lifecycle on pathname or context switch
  useEffect(() => {
    hasRedirected.current = false;
  }, [normalizedPath, contextKey]);

  const synchronizeDivergedSession = useCallback(
    (persistedKey: string | null, incomingScope?: AuthBroadcastScope) => {
      appLogger.warn("[RouteGuard] Cross-tab principal divergence detected — re-synchronizing tab");
      setPendingPrincipalVerification(false);
      setTransientSessionFailure(null);
      secureTokenService.clearTokens();
      useNavigationStore.getState().reset();
      useSudoStore.getState().reset();
      usePatOneTimeSecretStore.getState().clearPendingReceipt();
      latestDepsRef.current.queryClient.clear();

      if (persistedKey) {
        recordRefreshSuccess();
        setActivePrincipalKey(persistedKey);
        authBroadcast.setSessionInstanceId?.(
          incomingScope?.sessionInstanceId ?? authBroadcast.readOriginSessionInstanceId?.() ?? null,
        );
        const persistApi = (useAppStore as unknown as { persist?: { rehydrate?: () => unknown } })
          .persist;
        if (typeof persistApi?.rehydrate === "function") {
          void persistApi.rehydrate();
        }
      } else {
        authBroadcast.setSessionInstanceId?.(null);
        forceLogout();
      }
      setCheckTrigger((prev) => prev + 1);
    },
    [setPendingPrincipalVerification, setTransientSessionFailure, setCheckTrigger],
  );

  // Cross-tab token refresh, login isolation, and in-memory token store coordination
  useEffect(() => {
    authBroadcast.syncInstanceIdFromOriginIfCompatible?.();

    const handlePrincipalDivergence = (incomingScope?: AuthBroadcastScope) => {
      const { diverged, persistedKey } = detectPrincipalDivergence({
        storeUser: useAppStore.getState().user,
        storePrincipalType: useAppStore.getState().principalType,
        incoming: incomingScope,
      });
      if (!diverged) {
        const latestInstanceId =
          incomingScope?.sessionInstanceId ?? authBroadcast.readOriginSessionInstanceId?.() ?? null;
        if (latestInstanceId) {
          authBroadcast.reconcileSessionInstanceId?.(latestInstanceId, {
            invalidateActiveFlights: Boolean(incomingScope?.sessionInstanceId),
          });
        }
        supersededRetryRef.current = {
          scopeKey: "",
          token: null,
          originInstanceId: null,
          count: 0,
        };
        if (incomingScope?.sessionInstanceId && hasTransientFailureRef.current) {
          setTransientSessionFailure(null);
          setCheckTrigger((prev) => prev + 1);
        }
        return;
      }

      synchronizeDivergedSession(persistedKey, incomingScope);
    };

    const unsubTokenRefresh =
      typeof authBroadcast.onTokenRefreshed === "function"
        ? authBroadcast.onTokenRefreshed((token, sessionPolicy, _scope, meta) => {
            supersededRetryRef.current = {
              scopeKey: "",
              token: null,
              originInstanceId: null,
              count: 0,
            };
            appLogger.debug("[RouteGuard] Observed cross-tab token refresh — re-checking access");
            const storeNow = useAppStore.getState();
            const hasRestoredStorePrincipal = Boolean(storeNow.isAuthenticated && storeNow.user);
            if (typeof token === "string" && token.length > 0) {
              if (meta?.policyCommitFailed) {
                // Incomplete in-memory policy commit on sibling broadcast: hold policy gate armed
                // and enter transient recovery instead of admitting protected routes with stale policy.
                markAdoptedTokenPendingPolicyVerification(token);
                const commitError = toTransientAuthRefreshError(
                  new Error("Failed to commit sibling session policy in memory"),
                );
                hasTransientFailureRef.current = true;
                setPendingPrincipalVerification(true);
                setTransientSessionFailure({
                  sessionScopeKey: latestTargetRef.current.sessionRecoveryScopeKey,
                  classification: classifyAuthSessionFailure(commitError),
                  message: commitError.message,
                  preserveAuthRecovery:
                    latestTargetRef.current.isAuthPage && secureTokenService.hasToken(),
                });
                setCheckTrigger((prev) => prev + 1);
                return;
              }
              if (sessionPolicy !== undefined) {
                recordTokenSessionPolicy(token, sessionPolicy);
                if (!hasRestoredStorePrincipal) {
                  // Authoritative policy was supplied while unauthenticated; clear any pending gate
                  // and apply the cached snapshot synchronously alongside commitAuth on restore.
                  clearAdoptedTokenPendingPolicyVerification(token);
                }
              } else if (
                isRefreshing.current ||
                hasTransientFailureRef.current ||
                !hasRestoredStorePrincipal
              ) {
                // Legacy sibling broadcast lacks sessionPolicy: keep newly installed token behind the
                // policy-readiness gate while refresh/policy fetch is in flight, during recovery, or unauthenticated.
                markAdoptedTokenPendingPolicyVerification(token);
              }
            }
            if (hasTransientFailureRef.current) {
              hasTransientFailureRef.current = false;
              setTransientSessionFailure(null);
              setPendingPrincipalVerification(true);
            }
            setCheckTrigger((prev) => prev + 1);
          })
        : undefined;
    const unsubLoginSuccess =
      typeof authBroadcast.onLoginSuccess === "function"
        ? authBroadcast.onLoginSuccess((scope) => {
            handlePrincipalDivergence(scope);
          })
        : undefined;
    const unsubLogout =
      typeof authBroadcast.onLogout === "function"
        ? authBroadcast.onLogout(() => {
            appLogger.warn(
              "[RouteGuard] Observed broadcast logout — evicting session and clearing query cache",
            );
            setPendingPrincipalVerification(false);
            setTransientSessionFailure(null);
            hasRedirected.current = true;
            forceLogout();
            latestDepsRef.current.queryClient.clear();
            latestDepsRef.current.router.push("/login?reason=session_expired");
          })
        : undefined;
    const handleVisibilityOrFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      handlePrincipalDivergence();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.APP_STORE) {
        handlePrincipalDivergence();
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("focus", handleVisibilityOrFocus);
      window.addEventListener("storage", handleStorage);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    }

    const unsubTokenStore =
      typeof secureTokenService.subscribe === "function"
        ? secureTokenService.subscribe(() => {
            setCheckTrigger((prev) => prev + 1);
          })
        : undefined;

    return () => {
      if (typeof unsubTokenRefresh === "function") unsubTokenRefresh();
      if (typeof unsubLoginSuccess === "function") unsubLoginSuccess();
      if (typeof unsubLogout === "function") unsubLogout();
      if (typeof unsubTokenStore === "function") unsubTokenStore();
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", handleVisibilityOrFocus);
        window.removeEventListener("storage", handleStorage);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      }
    };
  }, [synchronizeDivergedSession, setTransientSessionFailure]);

  const tokenExpired =
    isMounted &&
    !authLoading &&
    typeof secureTokenService.isTokenExpired === "function" &&
    secureTokenService.isTokenExpired();

  const hasToken =
    isMounted && !authLoading && !tokenExpired ? secureTokenService.hasToken() : false;
  const activeAccessToken =
    hasToken && typeof secureTokenService.getAccessToken === "function"
      ? secureTokenService.getAccessToken()
      : undefined;
  const requirePolicyVerification =
    hasToken && hasPendingAdoptedPolicyVerification(activeAccessToken);

  const resolution: RouteResolution =
    isMounted && !authLoading
      ? resolveRouteAccessSync({
          normalizedPath,
          manifestEntry,
          routeAvailability,
          isDevBlockedInProd,
          isPublicRoute,
          isUnknownRoute,
          contextKey,
          activeTenantId,
          isAuthenticated,
          isAuthTransitioning,
          hasUser: Boolean(username),
          hasToken,
          requirePrincipalVerification: pendingPrincipalVerification,
          requirePolicyVerification,
          subscriptionStatus,
          mustChangePassword,
          requireMfaEnrollment,
          routesError,
          canAccessPage,
          isNavSyncedForContext,
          getRouteDescriptor,
          hasRouteAccess,
        })
      : { kind: "settled", outcome: { kind: "loading" } };

  const resolutionKind = resolution.kind;
  const redirectReason = resolution.kind === "redirect" ? resolution.reason : null;
  const isCurrentAuthPage = ALL_AUTH_PAGES.has(normalizedPath);
  const isSupersededLoginReleased = Boolean(
    supersededLoginReleasedPath &&
    isCurrentAuthPage &&
    normalizedPath === supersededLoginReleasedPath &&
    !hasToken,
  );
  const activeTransientFailure =
    transientSessionFailure &&
    transientSessionFailure.sessionScopeKey === sessionRecoveryScopeKey &&
    !isUnknownRoute &&
    !isDevBlockedInProd &&
    !isRetiredRoute &&
    ((!isPublicRoute && !isCurrentAuthPage) ||
      Boolean(transientSessionFailure.preserveAuthRecovery))
      ? transientSessionFailure
      : null;
  const hasTransientFailure = Boolean(activeTransientFailure);

  useEffect(() => {
    latestTargetRef.current = {
      targetKey,
      sessionRecoveryScopeKey,
      normalizedPath,
      activeTenantId,
      isAuthPage: isCurrentAuthPage,
    };
  }, [targetKey, sessionRecoveryScopeKey, normalizedPath, activeTenantId, isCurrentAuthPage]);

  useEffect(() => {
    if (!isMounted || authLoading) return;

    // Ensure expired tokens are cleared in effect scope rather than during render.
    if (tokenExpired) {
      secureTokenService.hasToken();
    }

    if (resolutionKind === "settled") return;
    if (isSupersededLoginReleased && resolutionKind === "async_refresh_token") {
      return;
    }
    if (
      hasTransientFailure &&
      (resolutionKind === "async_refresh_token" || resolutionKind === "async_restore_principal")
    ) {
      return;
    }

    const {
      router: navRouter,
      queryClient: qClient,
      authRepository: authRepo,
      setAuth: commitAuth,
    } = latestDepsRef.current;

    const runSideEffects = async () => {
      if (hasRedirected.current) return;

      if (resolutionKind === "redirect" && redirectReason !== null) {
        hasRedirected.current = true;
        switch (redirectReason) {
          case "auth_to_workspace": {
            appLogger.debug("[RouteGuard] Authenticated user on auth page → workspace");
            const appState = useAppStore.getState();
            const redirectParam =
              typeof window !== "undefined"
                ? new URLSearchParams(window.location.search).get("redirect")
                : null;
            const targetPath = buildPostAuthEntryUrl({
              mustChangePassword: appState.mustChangePassword,
              requireMfaEnrollment: appState.requireMfaEnrollment,
              subscriptionStatus: appState.subscriptionStatus,
              redirect: redirectParam,
            });

            if (targetPath.startsWith("http://") || targetPath.startsWith("https://")) {
              window.location.href = targetPath;
            } else {
              navRouter.replace(targetPath);
            }
            return;
          }
          case "login":
            appLogger.debug("[RouteGuard] Not authenticated → /login");
            setPendingPrincipalVerification(false);
            forceLogout();
            navRouter.push(buildLoginRedirectUrl(normalizedPath));
            return;
          case "pending_payment":
            appLogger.debug("[RouteGuard] Pending payment status → /activate-workspace");
            navRouter.replace("/activate-workspace");
            return;
          case "must_change_password":
            appLogger.debug("[RouteGuard] Must change password → /change-password");
            navRouter.replace("/change-password");
            return;
          case "require_mfa_enrollment":
            appLogger.debug("[RouteGuard] Mandatory MFA enrollment → /account/security");
            navRouter.replace("/account/security?mfa_enroll=true");
            return;
          case "shell_pbac_denied":
            navRouter.push("/not-authorized");
            return;
          case "menu_pbac_denied":
          case "nav_denied": {
            appLogger.debug(
              redirectReason === "menu_pbac_denied"
                ? "[RouteGuard] Access denied by fail-closed PBAC"
                : "[RouteGuard] Access denied by navigation store",
            );
            // Explicit direct-URL deep links must never silently bounce to another workspace/hub.
            navRouter.push("/not-authorized");
            return;
          }
        }
      }

      if (resolutionKind === "async_refresh_token") {
        if (isRefreshing.current) return;
        isRefreshing.current = true;
        const initiatedSessionScopeKey = sessionRecoveryScopeKey;
        const initiatedAuthGeneration = getSessionAuthGeneration();
        const hasSessionChanged = (): boolean =>
          latestTargetRef.current.sessionRecoveryScopeKey !== initiatedSessionScopeKey ||
          getSessionAuthGeneration() !== initiatedAuthGeneration;
        appLogger.debug("[RouteGuard] No token, store=authenticated → silent refresh");

        let failureError: unknown = null;
        let ownRefreshSucceeded = false;
        let effectiveFailureScopeKey = initiatedSessionScopeKey;
        let principalRequestToken: string | null = null;
        const hasPrincipalTokenChanged = (): boolean =>
          Boolean(
            principalRequestToken &&
            typeof secureTokenService.getAccessToken === "function" &&
            secureTokenService.getAccessToken() !== principalRequestToken,
          );
        try {
          const result = await authRepo.refreshToken({ skipAdapterCleanupMarker: true });
          if (!isMountedRef.current || hasSessionChanged()) {
            isRefreshing.current = false;
            if (isMountedRef.current && hasSessionChanged()) {
              setCheckTrigger((prev) => prev + 1);
            }
            return;
          }
          if (result.kind === "ok") {
            const verifiedAccessToken = result.value?.accessToken;
            if (verifiedAccessToken) {
              clearAdoptedTokenPendingPolicyVerification(verifiedAccessToken);
            }
            const activeTokenAfterRefresh =
              typeof secureTokenService.getAccessToken === "function"
                ? secureTokenService.getAccessToken()
                : undefined;
            if (
              (verifiedAccessToken &&
                activeTokenAfterRefresh &&
                activeTokenAfterRefresh !== verifiedAccessToken) ||
              hasPendingAdoptedPolicyVerification(activeTokenAfterRefresh)
            ) {
              // A newer policy-pending token superseded the one just verified; keep its gate intact
              // and re-run verification before applying older flags or admitting routes.
              isRefreshing.current = false;
              setCheckTrigger((prev) => prev + 1);
              return;
            }
            ownRefreshSucceeded = true;
            appLogger.debug("[RouteGuard] Silent refresh succeeded");
            const refreshData = result.value;
            const refreshPolicy = {
              subscriptionStatus: refreshData.subscriptionStatus ?? null,
              gracePhase: refreshData.gracePhase ?? null,
              editionName: refreshData.editionName ?? null,
              mustChangePassword: refreshData.mustChangePassword ?? false,
              requireMfaEnrollment: refreshData.requireMfaEnrollment ?? false,
              defaultRedirectPath: refreshData.defaultRedirectPath,
            };
            if (verifiedAccessToken) {
              recordTokenSessionPolicy(verifiedAccessToken, refreshPolicy);
            }
            // Apply immediately only when store already holds a restored principal (avoids writing user:null
            // over shared app-storage before getCurrentPrincipal settles); otherwise apply atomically with commitAuth.
            const storeBeforePrincipal = useAppStore.getState();
            if (storeBeforePrincipal.isAuthenticated && storeBeforePrincipal.user) {
              const prePrincipalCommit = commitSessionPolicyToRestoredStore(
                () => useAppStore.getState(),
                refreshPolicy,
              );
              if (prePrincipalCommit.storagePersistenceError) {
                appLogger.warn(
                  "[RouteGuard] Non-fatal persistence error applying refresh policy",
                  prePrincipalCommit.storagePersistenceError,
                );
              }
            }

            principalRequestToken =
              activeTokenAfterRefresh ??
              verifiedAccessToken ??
              (typeof secureTokenService.getAccessToken === "function"
                ? secureTokenService.getAccessToken()
                : null);
            const user = await authRepo.getCurrentPrincipal();
            if (!isMountedRef.current || hasSessionChanged() || hasPrincipalTokenChanged()) {
              isRefreshing.current = false;
              if (isMountedRef.current && (hasSessionChanged() || hasPrincipalTokenChanged())) {
                setCheckTrigger((prev) => prev + 1);
              }
              return;
            }
            if (user && user.id) {
              const activeTokenAtPrincipal =
                typeof secureTokenService.getAccessToken === "function"
                  ? secureTokenService.getAccessToken()
                  : undefined;
              if (hasPendingAdoptedPolicyVerification(activeTokenAtPrincipal)) {
                isRefreshing.current = false;
                setCheckTrigger((prev) => prev + 1);
                return;
              }
              if (!getActivePrincipalKey()) {
                syncActivePrincipalKey({
                  principalType: useAppStore.getState().principalType,
                  tenantId: user.tenantId ?? null,
                  principalId: String(user.id),
                });
              }
              const resolvedPermissions = (user.permissions ?? []) as any[];
              const resolvedRoles = user.roles ?? [];
              const finalPolicy =
                (activeTokenAtPrincipal
                  ? getRecordedTokenSessionPolicy(activeTokenAtPrincipal)
                  : null) ?? refreshPolicy;
              let authPersistError: unknown = null;
              try {
                commitAuth(user, resolvedPermissions, resolvedRoles);
              } catch (err) {
                authPersistError = err;
                appLogger.warn(
                  "[RouteGuard] Non-fatal persistence error committing refreshed principal to storage",
                  err,
                );
              }
              const stateAfterAuth = useAppStore.getState();
              const principalCommittedInMemory =
                authPersistError === null ||
                Boolean(
                  stateAfterAuth.isAuthenticated &&
                  String(stateAfterAuth.user?.id ?? "") === String(user.id),
                );
              if (!principalCommittedInMemory) {
                if (activeTokenAtPrincipal) {
                  markAdoptedTokenPendingPolicyVerification(activeTokenAtPrincipal);
                }
                failureError = toTransientAuthRefreshError(
                  authPersistError instanceof Error
                    ? authPersistError
                    : new Error("Failed to commit refreshed principal in memory"),
                );
              } else {
                effectiveFailureScopeKey = `${latestTargetRef.current.activeTenantId ?? user.tenantId ?? "platform"}:${user.username ?? ""}:1`;
                const postAuthCommit = commitSessionPolicyToRestoredStore(
                  () => useAppStore.getState(),
                  finalPolicy,
                );
                if (postAuthCommit.storagePersistenceError) {
                  appLogger.warn(
                    "[RouteGuard] Non-fatal persistence error applying post-auth policy",
                    postAuthCommit.storagePersistenceError,
                  );
                }
                if (!postAuthCommit.skippedUnauthenticated && !postAuthCommit.memoryCommitted) {
                  if (activeTokenAtPrincipal) {
                    markAdoptedTokenPendingPolicyVerification(activeTokenAtPrincipal);
                  }
                  failureError = toTransientAuthRefreshError(
                    postAuthCommit.storagePersistenceError instanceof Error
                      ? postAuthCommit.storagePersistenceError
                      : new Error("Failed to commit post-auth session policy in memory"),
                  );
                } else {
                  isRefreshing.current = false;
                  supersededRetryRef.current = {
                    scopeKey: "",
                    token: null,
                    originInstanceId: null,
                    count: 0,
                  };
                  setPendingPrincipalVerification(false);
                  setTransientSessionFailure(null);
                  setCheckTrigger((prev) => prev + 1);
                  return;
                }
              }
            } else {
              failureError = new Error("Empty principal returned after session refresh");
            }
          } else {
            failureError = "error" in result ? result.error : new Error("Token refresh failed");
          }
        } catch (error) {
          failureError = error;
          appLogger.error("[RouteGuard] Silent refresh failed:", error);
        }

        isRefreshing.current = false;
        if (!isMountedRef.current) return;
        if (hasSessionChanged() || hasPrincipalTokenChanged()) {
          setCheckTrigger((prev) => prev + 1);
          return;
        }
        if (isSupersededAuthFlightError(failureError)) {
          const activeNow =
            typeof secureTokenService.getAccessToken === "function"
              ? secureTokenService.getAccessToken()
              : null;
          const originInstanceNow = authBroadcast.readOriginSessionInstanceId?.() ?? null;
          const sameUnchanged =
            supersededRetryRef.current.scopeKey === effectiveFailureScopeKey &&
            supersededRetryRef.current.token === activeNow &&
            supersededRetryRef.current.originInstanceId === originInstanceNow;
          const nextCount = sameUnchanged ? supersededRetryRef.current.count + 1 : 1;
          supersededRetryRef.current = {
            scopeKey: effectiveFailureScopeKey,
            token: activeNow,
            originInstanceId: originInstanceNow,
            count: nextCount,
          };
          if (nextCount <= 1) {
            appLogger.debug(
              "[RouteGuard] Refresh flight superseded by sibling token — re-evaluating current session",
            );
            setCheckTrigger((prev) => prev + 1);
            return;
          }
          appLogger.warn(
            "[RouteGuard] Repeated superseded refresh with unchanged session inputs — holding recovery view without clearing sibling session",
          );
          const currentTarget = latestTargetRef.current;
          const supersededRecoveryErr = toTransientAuthRefreshError(
            failureError instanceof Error
              ? failureError
              : new Error("Session is syncing with another tab. Retry or sign out to continue."),
          );
          setTransientSessionFailure({
            sessionScopeKey: effectiveFailureScopeKey,
            classification: classifyAuthSessionFailure(supersededRecoveryErr),
            message: supersededRecoveryErr.message,
            preserveAuthRecovery: currentTarget.isAuthPage,
            enteredFromSuperseded: true,
          });
          return;
        }

        const activeTokenAfterFailure =
          typeof secureTokenService.getAccessToken === "function"
            ? secureTokenService.getAccessToken()
            : undefined;
        if (
          !ownRefreshSucceeded &&
          secureTokenService.hasToken() &&
          useAppStore.getState().isAuthenticated &&
          !hasPendingAdoptedPolicyVerification(activeTokenAfterFailure)
        ) {
          appLogger.debug(
            "[RouteGuard] Own refresh failed but cross-tab refresh succeeded — recovering",
          );
          setPendingPrincipalVerification(true);
          setTransientSessionFailure(null);
          setCheckTrigger((prev) => prev + 1);
          return;
        }

        const currentTarget = latestTargetRef.current;
        const classification = classifyAuthSessionFailure(failureError);
        const activeTokenAtTransient =
          typeof secureTokenService.getAccessToken === "function"
            ? secureTokenService.getAccessToken()
            : undefined;
        const preserveTokenBackedAuthRecovery =
          currentTarget.isAuthPage &&
          (secureTokenService.hasToken() ||
            hasPendingAdoptedPolicyVerification(activeTokenAtTransient));
        if (
          classification.kind === "transient" &&
          (!currentTarget.isAuthPage || preserveTokenBackedAuthRecovery)
        ) {
          appLogger.warn(
            "[RouteGuard] Transient refresh failure (429/5xx/offline) — preserving session for recovery",
          );
          if (ownRefreshSucceeded) {
            setPendingPrincipalVerification(true);
          }
          hasTransientFailureRef.current = true;
          setTransientSessionFailure({
            sessionScopeKey: effectiveFailureScopeKey,
            classification,
            message: failureError instanceof Error ? failureError.message : "",
            preserveAuthRecovery: preserveTokenBackedAuthRecovery,
          });
          return;
        }
        if (classification.kind === "transient") {
          // Unauthenticated/tokenless auth-page bounce with stale localStorage flag: render the auth
          // view without forced logout so the user can sign in cleanly.
          appLogger.warn(
            "[RouteGuard] Transient refresh failure on tokenless auth route — keeping auth view without forced logout",
          );
          if (ownRefreshSucceeded) {
            setPendingPrincipalVerification(true);
          }
          setFailedAuthPageRefreshKey(currentTarget.targetKey);
          return;
        }

        appLogger.debug("[RouteGuard] Session expired → /login");

        setPendingPrincipalVerification(false);
        forceLogout();
        qClient.clear();

        if (!currentTarget.isAuthPage && !hasRedirected.current) {
          hasRedirected.current = true;
          navRouter.push(buildLoginRedirectUrl(currentTarget.normalizedPath));
        } else if (currentTarget.isAuthPage) {
          setFailedAuthPageRefreshKey(currentTarget.targetKey);
        }
        return;
      }

      if (resolutionKind === "async_restore_principal") {
        if (isRestoringPrincipal.current || isRefreshing.current) return;
        isRestoringPrincipal.current = true;
        const initiatedSessionScopeKey = sessionRecoveryScopeKey;
        const initiatedAuthGeneration = getSessionAuthGeneration();
        const initiatedRestoreToken =
          typeof secureTokenService.getAccessToken === "function"
            ? secureTokenService.getAccessToken()
            : null;
        const hasSessionChanged = (): boolean =>
          latestTargetRef.current.sessionRecoveryScopeKey !== initiatedSessionScopeKey ||
          getSessionAuthGeneration() !== initiatedAuthGeneration;
        const hasRestoreTokenChanged = (): boolean =>
          Boolean(
            initiatedRestoreToken &&
            typeof secureTokenService.getAccessToken === "function" &&
            secureTokenService.getAccessToken() !== initiatedRestoreToken,
          );
        appLogger.debug("[RouteGuard] Token exists → restoring/verifying principal");
        let restoreError: unknown = null;
        let effectiveRestoreScopeKey = initiatedSessionScopeKey;
        try {
          const user = await authRepo.getCurrentPrincipal();
          if (!isMountedRef.current || hasSessionChanged() || hasRestoreTokenChanged()) {
            isRestoringPrincipal.current = false;
            if (isMountedRef.current && (hasSessionChanged() || hasRestoreTokenChanged())) {
              setCheckTrigger((prev) => prev + 1);
            }
            return;
          }
          if (user && user.id) {
            const activeTokenAtRestore =
              typeof secureTokenService.getAccessToken === "function"
                ? secureTokenService.getAccessToken()
                : undefined;
            if (hasPendingAdoptedPolicyVerification(activeTokenAtRestore)) {
              isRestoringPrincipal.current = false;
              setCheckTrigger((prev) => prev + 1);
              return;
            }
            appLogger.debug("[RouteGuard] Session restored");
            if (!getActivePrincipalKey()) {
              syncActivePrincipalKey({
                principalType: useAppStore.getState().principalType,
                tenantId: user.tenantId ?? null,
                principalId: String(user.id),
              });
            }
            const resolvedPermissions = (user.permissions ?? []) as any[];
            const resolvedRoles = user.roles ?? [];
            const recordedPolicyAtRestore = activeTokenAtRestore
              ? getRecordedTokenSessionPolicy(activeTokenAtRestore)
              : null;
            let restoreAuthPersistError: unknown = null;
            try {
              commitAuth(user, resolvedPermissions, resolvedRoles);
            } catch (err) {
              restoreAuthPersistError = err;
              appLogger.warn(
                "[RouteGuard] Non-fatal persistence error committing restored principal to storage",
                err,
              );
            }
            const stateAfterRestoreAuth = useAppStore.getState();
            const restorePrincipalCommittedInMemory =
              restoreAuthPersistError === null ||
              Boolean(
                stateAfterRestoreAuth.isAuthenticated &&
                String(stateAfterRestoreAuth.user?.id ?? "") === String(user.id),
              );
            if (!restorePrincipalCommittedInMemory) {
              if (activeTokenAtRestore) {
                markAdoptedTokenPendingPolicyVerification(activeTokenAtRestore);
              }
              restoreError = toTransientAuthRefreshError(
                restoreAuthPersistError instanceof Error
                  ? restoreAuthPersistError
                  : new Error("Failed to commit restored principal in memory"),
              );
            } else {
              effectiveRestoreScopeKey = `${latestTargetRef.current.activeTenantId ?? user.tenantId ?? "platform"}:${user.username ?? ""}:1`;
              if (recordedPolicyAtRestore) {
                const restorePolicyCommit = commitSessionPolicyToRestoredStore(
                  () => useAppStore.getState(),
                  recordedPolicyAtRestore,
                );
                if (restorePolicyCommit.storagePersistenceError) {
                  appLogger.warn(
                    "[RouteGuard] Non-fatal persistence error applying adopted sibling policy",
                    restorePolicyCommit.storagePersistenceError,
                  );
                }
                if (
                  !restorePolicyCommit.skippedUnauthenticated &&
                  !restorePolicyCommit.memoryCommitted
                ) {
                  if (activeTokenAtRestore) {
                    markAdoptedTokenPendingPolicyVerification(activeTokenAtRestore);
                  }
                  restoreError = toTransientAuthRefreshError(
                    restorePolicyCommit.storagePersistenceError instanceof Error
                      ? restorePolicyCommit.storagePersistenceError
                      : new Error("Failed to commit adopted sibling session policy in memory"),
                  );
                } else {
                  isRestoringPrincipal.current = false;
                  supersededRetryRef.current = {
                    scopeKey: "",
                    token: null,
                    originInstanceId: null,
                    count: 0,
                  };
                  setPendingPrincipalVerification(false);
                  setTransientSessionFailure(null);
                  setCheckTrigger((prev) => prev + 1);
                  return;
                }
              } else {
                isRestoringPrincipal.current = false;
                supersededRetryRef.current = {
                  scopeKey: "",
                  token: null,
                  originInstanceId: null,
                  count: 0,
                };
                setPendingPrincipalVerification(false);
                setTransientSessionFailure(null);
                setCheckTrigger((prev) => prev + 1);
                return;
              }
            }
          } else {
            restoreError = new Error("Empty principal returned during session restore");
          }
        } catch (error) {
          restoreError = error;
          appLogger.error("[RouteGuard] Session restore failed:", error);
        }

        isRestoringPrincipal.current = false;
        if (!isMountedRef.current) return;
        if (hasSessionChanged() || hasRestoreTokenChanged()) {
          setCheckTrigger((prev) => prev + 1);
          return;
        }
        if (isSupersededAuthFlightError(restoreError)) {
          const activeNow =
            typeof secureTokenService.getAccessToken === "function"
              ? secureTokenService.getAccessToken()
              : null;
          const originInstanceNow = authBroadcast.readOriginSessionInstanceId?.() ?? null;
          const sameUnchanged =
            supersededRetryRef.current.scopeKey === effectiveRestoreScopeKey &&
            supersededRetryRef.current.token === activeNow &&
            supersededRetryRef.current.originInstanceId === originInstanceNow;
          const nextCount = sameUnchanged ? supersededRetryRef.current.count + 1 : 1;
          supersededRetryRef.current = {
            scopeKey: effectiveRestoreScopeKey,
            token: activeNow,
            originInstanceId: originInstanceNow,
            count: nextCount,
          };
          if (nextCount <= 1) {
            appLogger.debug(
              "[RouteGuard] Principal restore superseded by sibling token — re-evaluating current session",
            );
            setCheckTrigger((prev) => prev + 1);
            return;
          }
          appLogger.warn(
            "[RouteGuard] Repeated superseded principal restore with unchanged inputs — holding recovery view without clearing sibling session",
          );
          const currentTarget = latestTargetRef.current;
          const supersededRecoveryErr = toTransientAuthRefreshError(
            restoreError instanceof Error
              ? restoreError
              : new Error("Session is syncing with another tab. Retry or sign out to continue."),
          );
          setTransientSessionFailure({
            sessionScopeKey: effectiveRestoreScopeKey,
            classification: classifyAuthSessionFailure(supersededRecoveryErr),
            message: supersededRecoveryErr.message,
            preserveAuthRecovery: currentTarget.isAuthPage,
            enteredFromSuperseded: true,
          });
          return;
        }
        const currentTarget = latestTargetRef.current;
        const classification = restoreError ? classifyAuthSessionFailure(restoreError) : null;
        if (classification?.kind === "transient") {
          appLogger.warn(
            "[RouteGuard] Transient principal restore failure — holding recovery gate without logout",
          );
          setPendingPrincipalVerification(true);
          hasTransientFailureRef.current = true;
          setTransientSessionFailure({
            sessionScopeKey: effectiveRestoreScopeKey,
            classification,
            message: restoreError instanceof Error ? restoreError.message : "",
            preserveAuthRecovery: currentTarget.isAuthPage && secureTokenService.hasToken(),
          });
          return;
        }

        setPendingPrincipalVerification(false);
        if (!hasRedirected.current) {
          hasRedirected.current = true;
          forceLogout();
          qClient.clear();
          navRouter.push(buildLoginRedirectUrl(currentTarget.normalizedPath));
        }
      }
    };

    void runSideEffects();
  }, [
    isMounted,
    authLoading,
    tokenExpired,
    targetKey,
    sessionRecoveryScopeKey,
    resolutionKind,
    redirectReason,
    normalizedPath,
    hasTransientFailure,
    isSupersededLoginReleased,
    setTransientSessionFailure,
  ]);

  const handleRetryNavigation = () => {
    setCheckTrigger((prev) => prev + 1);
    refreshNavigation();
  };

  const handleRetrySession = useCallback(() => {
    supersededRetryRef.current = {
      scopeKey: "",
      token: null,
      originInstanceId: null,
      count: 0,
    };
    setTransientSessionFailure(null);
    setCheckTrigger((prev) => prev + 1);
  }, [setTransientSessionFailure, setCheckTrigger]);

  const handleRecoverySignOut = useCallback(async () => {
    if (hasRedirected.current) return;
    hasRedirected.current = true;
    // Keep protected routes gated behind the loading shell until local logout cleanup finishes.
    setIsSigningOut(true);

    // Capture pre-hydration tab instance and recovery-entry ownership snapshot BEFORE adopting any
    // origin instance so focus-reconciled or tokenless tabs recovering from an older session cannot
    // revoke a newer sibling session's server cookie or overwrite its shared storage.
    const recoverySnapshot = activeTransientFailureRef.current;
    const preHydrationSessionInstanceId = authBroadcast.getSessionInstanceId?.() ?? null;
    const preHydrationOriginInstanceId = authBroadcast.readOriginSessionInstanceId?.() ?? null;
    const recoveryEnteredFromSuperseded = Boolean(
      recoverySnapshot?.enteredFromSuperseded || supersededRetryRef.current.count > 1,
    );
    const recoveryOwnedInstanceId =
      recoverySnapshot?.enteredSessionInstanceId !== undefined
        ? recoverySnapshot.enteredSessionInstanceId
        : preHydrationSessionInstanceId;
    const recoveryOriginMoved = Boolean(
      recoverySnapshot?.enteredOriginInstanceId !== undefined &&
      recoverySnapshot.enteredOriginInstanceId !== null &&
      preHydrationOriginInstanceId !== null &&
      recoverySnapshot.enteredOriginInstanceId !== preHydrationOriginInstanceId,
    );
    const recoveryOwnerMismatch = Boolean(
      preHydrationOriginInstanceId !== null &&
      ((recoveryOwnedInstanceId !== null &&
        recoveryOwnedInstanceId !== preHydrationOriginInstanceId) ||
        (recoveryEnteredFromSuperseded &&
          recoveryOwnedInstanceId !== preHydrationOriginInstanceId)),
    );
    const supersededRecoveryWithSiblingInstance = Boolean(
      recoveryOriginMoved ||
      recoveryOwnerMismatch ||
      (recoveryEnteredFromSuperseded && preHydrationOriginInstanceId !== null),
    );

    // Only perform initial null -> originId hydration when NOT already recovering from a sibling-instance takeover.
    if (!supersededRecoveryWithSiblingInstance) {
      authBroadcast.syncInstanceIdFromOriginIfCompatible?.();
    }
    const appState = useAppStore.getState();
    const capturedScopeKey = latestTargetRef.current.sessionRecoveryScopeKey;
    const capturedLoginGeneration = getSessionLoginGeneration();
    const capturedPersistedPrincipal = readPersistedAppPrincipalKey();
    const capturedSessionInstanceId = authBroadcast.getSessionInstanceId?.() ?? null;
    const capturedOriginInstanceId = authBroadcast.readOriginSessionInstanceId?.() ?? null;

    // Fence BEFORE dispatching upstream /logout if a sibling tab currently holds a live session cookie.
    const { diverged: preSignOutDiverged, persistedKey: preSignOutPersistedKey } =
      detectPrincipalDivergence({
        storeUser: appState.user,
        storePrincipalType: appState.principalType,
      });
    const tabOwnerKey =
      getActivePrincipalKey() ??
      (appState.user?.id
        ? formatActivePrincipalKey({
            principalType: useAppStore.getState().principalType,
            tenantId: appState.user.tenantId ?? null,
            principalId: String(appState.user.id),
          })
        : null);
    const foreignPersistedPrincipal = Boolean(
      capturedPersistedPrincipal && tabOwnerKey && capturedPersistedPrincipal !== tabOwnerKey,
    );
    const siblingActivePrincipal =
      (preSignOutDiverged && preSignOutPersistedKey !== null) || foreignPersistedPrincipal;
    const preSignOutInstanceSuperseded = Boolean(
      supersededRecoveryWithSiblingInstance ||
      (capturedOriginInstanceId !== null &&
        capturedSessionInstanceId !== null &&
        capturedOriginInstanceId !== capturedSessionInstanceId),
    );

    if (siblingActivePrincipal) {
      setIsSigningOut(false);
      hasRedirected.current = false;
      synchronizeDivergedSession(
        preSignOutPersistedKey ?? capturedPersistedPrincipal,
        capturedOriginInstanceId ? { sessionInstanceId: capturedOriginInstanceId } : undefined,
      );
      return;
    }

    if (preSignOutInstanceSuperseded) {
      supersededRetryRef.current = {
        scopeKey: "",
        token: null,
        originInstanceId: null,
        count: 0,
      };
      setTransientSessionFailure(null);
      setIsSigningOut(false);
      hasRedirected.current = false;
      if (latestTargetRef.current.isAuthPage && !secureTokenService.hasToken()) {
        // Release /login WITHOUT adopting the sibling's origin instance and arm both the stable
        // tab-local login release state (independent of checkTrigger) and preserve-sibling guard so
        // LoginView stays open and never deletes scr_auth_session_instance or overwrites app-storage.
        markLoginMountPreserveSiblingSession();
        setSupersededLoginReleasedPath(latestTargetRef.current.normalizedPath);
        setFailedAuthPageRefreshKey(latestTargetRef.current.targetKey);
      } else {
        if (capturedOriginInstanceId) {
          authBroadcast.reconcileSessionInstanceId?.(capturedOriginInstanceId, {
            invalidateActiveFlights: true,
          });
        }
        setPendingPrincipalVerification(true);
        setCheckTrigger((prev) => prev + 1);
      }
      return;
    }

    const scopedLogoutScope: AuthBroadcastScope = {
      origin: typeof window !== "undefined" ? window.location.origin : undefined,
      tenantId: appState.user?.tenantId ?? null,
      tenantCode: appState.tenantCode ?? null,
      principalId: appState.user?.id ? String(appState.user.id) : null,
      principalType: useAppStore.getState().principalType,
      sessionInstanceId: capturedSessionInstanceId,
      logoutScope: "app",
    };

    let loggedOutViaRepository = false;
    try {
      if (typeof authRepository?.logout === "function") {
        await Promise.race([
          authRepository.logout("app").then(() => {
            loggedOutViaRepository = true;
          }),
          new Promise<void>((resolve) => setTimeout(resolve, 1_500)),
        ]);
      }
    } catch {
      // Fall through to guaranteed local cleanup & scoped sibling-tab broadcast.
    } finally {
      const persistedPrincipalNow = readPersistedAppPrincipalKey();
      const originInstanceNow = authBroadcast.readOriginSessionInstanceId?.() ?? null;
      const hasSuccessorSession =
        getSessionLoginGeneration() !== capturedLoginGeneration ||
        latestTargetRef.current.sessionRecoveryScopeKey !== capturedScopeKey ||
        (persistedPrincipalNow !== null && persistedPrincipalNow !== capturedPersistedPrincipal) ||
        (originInstanceNow !== null && originInstanceNow !== capturedOriginInstanceId);

      setTransientSessionFailure(null);
      setPendingPrincipalVerification(false);
      setIsSigningOut(false);

      if (hasSuccessorSession) {
        hasRedirected.current = false;
      } else {
        forceLogout();
        if (!loggedOutViaRepository) {
          authBroadcast.broadcastLogout?.(scopedLogoutScope);
        }
        authBroadcast.setSessionInstanceId?.(null);
        queryClient.clear();
        router.push(buildLoginRedirectUrl(latestTargetRef.current.normalizedPath));
      }
    }
  }, [authRepository, queryClient, router, synchronizeDivergedSession, setTransientSessionFailure]);

  useEffect(() => {
    if (!hasTransientFailure || typeof window === "undefined") {
      return;
    }
    window.addEventListener("online", handleRetrySession);
    return () => {
      window.removeEventListener("online", handleRetrySession);
    };
  }, [hasTransientFailure, handleRetrySession]);

  // SSR & client pre-mount gate: NEVER render protected routes before hydration/check settles
  if (!isMounted || authLoading || (isSigningOut && !isPublicRoute)) {
    if (isPublicRoute || isUnknownRoute) {
      return <>{children}</>;
    }
    return renderLoadingScreen();
  }

  if (activeTransientFailure) {
    return (
      <SessionRecoveryView
        reason={activeTransientFailure.classification.reason}
        errorMessage={activeTransientFailure.message || null}
        onRetry={handleRetrySession}
        onSignOut={handleRecoverySignOut}
      />
    );
  }

  const effectiveOutcome: GuardOutcome =
    resolution.kind === "settled"
      ? resolution.outcome
      : resolution.kind === "async_refresh_token" &&
          resolution.isAuthPage &&
          (failedAuthPageRefreshKey === targetKey || isSupersededLoginReleased)
        ? { kind: "allow" }
        : { kind: "loading" };

  switch (effectiveOutcome.kind) {
    case "allow":
      return <>{children}</>;

    case "nav_error":
      return (
        <NavigationErrorRecovery error={effectiveOutcome.error} onRetry={handleRetryNavigation} />
      );

    case "tenant_context_required":
      return (
        <DashboardLayout>
          <TenantContextRequiredGate routePattern={effectiveOutcome.routePattern} />
        </DashboardLayout>
      );

    case "platform_context_required":
      return (
        <DashboardLayout>
          <PlatformContextRequiredGate routePattern={effectiveOutcome.routePattern} />
        </DashboardLayout>
      );

    case "feature_disabled":
      return (
        <DashboardLayout>
          <FeatureUnavailableGate featureKey={effectiveOutcome.featureKey} />
        </DashboardLayout>
      );

    case "capability_unavailable":
      return (
        <DashboardLayout>
          <CapabilityUnavailableGate
            status={effectiveOutcome.status}
            routePattern={effectiveOutcome.routePattern}
          />
        </DashboardLayout>
      );

    case "route_unavailable":
      return isAuthenticated ? (
        <DashboardLayout>
          <CapabilityUnavailableGate
            status="retired"
            routePattern={
              effectiveOutcome.status === "retired" ? effectiveOutcome.routePattern : null
            }
          />
        </DashboardLayout>
      ) : (
        <CapabilityUnavailableGate
          status="retired"
          routePattern={null}
          standalone
          primaryAction="login"
        />
      );

    case "loading":
    default:
      return renderLoadingScreen();
  }
}
