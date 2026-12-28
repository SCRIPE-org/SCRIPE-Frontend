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

import { isSiblingWorkspaceRecoveryPending } from "@core/common/active-principal";
import { useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "@core/routing/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { useServices } from "@core/providers/service-provider";
import { usePermissions } from "@core/hooks/use-permissions";
import { useNavigation } from "@core/providers/navigation-provider";
import { useUserContext } from "@core/hooks/useUserContext";
import {
  ALL_AUTH_PAGES,
  type GuardOutcome,
  type RouteResolution,
  resolveRouteAccessSync,
} from "./route-guard/route-access";
import {
  getRouteAvailability,
  matchAppRoute,
  normalizeRoutePath,
  isManifestPublicRoute,
  type RouteAvailability,
} from "@core/config/app-route-manifest";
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
import { appLogger } from "@core/common/logger";
import { buildPostAuthEntryUrl } from "@core/common/redirect-safety";
import { hasPendingAdoptedPolicyVerification } from "@core/auth/session-refresh-coordinator";
import { SessionRecoveryView } from "@core/auth/SessionRecoveryView";
import { useGuardSession } from "./route-guard/use-guard-session";
import { useGuardBroadcast } from "./route-guard/use-guard-broadcast";
import { useGuardRecovery } from "./route-guard/use-guard-recovery";
import { refreshGuardSession } from "./route-guard/refresh-session";
import { restoreGuardPrincipal } from "./route-guard/restore-principal";
import { buildLoginRedirectUrl, forceLogout } from "./route-guard/session-exit";
interface RouteGuardProps {
  children: React.ReactNode;
}

const emptySubscribe = () => () => {};
const getClientMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;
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
  const principalType = useAppStore((state) => state.principalType);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const isAuthTransitioning = useAppStore((state) => state.isAuthTransitioning ?? false);
  const hasHydrated = useAppStore((state) => state._hasHydrated);
  const setAuth = useAppStore((state) => state.setAuth);
  const subscriptionStatus = useAppStore((state) => state.subscriptionStatus);
  const mustChangePassword = useAppStore((state) => state.mustChangePassword);
  const requireMfaEnrollment = useAppStore((state) => state.requireMfaEnrollment);
  const username = useAppStore((state) => state.user?.username ?? "");

  const { activeTenantId } = useUserContext();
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
  const {
    controls,
    checkTrigger,
    failedAuthPageRefreshKey,
    supersededLoginReleasedPath,
    pendingPrincipalVerification,
    isSigningOut,
    transientSessionFailure,
  } = useGuardSession();
  const {
    hasRedirectedRef,
    clearedBySiblingRef,
    setCheckTrigger,
    setPendingPrincipalVerification,
  } = controls;
  const sessionRecoveryScopeKey = `${contextKey}:${isAuthenticated ? "1" : "0"}`;
  const targetKey = [
    normalizedPath,
    contextKey,
    principalType ?? "",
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

  const latestTargetRef = useRef({
    targetKey,
    sessionRecoveryScopeKey,
    normalizedPath,
    activeTenantId,
    isAuthPage: ALL_AUTH_PAGES.has(normalizedPath),
  });

  // Store callback/service helpers in a ref synced after commit so unstable hook
  // references (e.g., fresh provider objects or test mocks) never re-trigger effects.
  const latestDepsRef = useRef({
    router,
    queryClient,
    authRepository,
    setAuth,
  });

  useEffect(() => {
    latestDepsRef.current = {
      router,
      queryClient,
      authRepository,
      setAuth,
    };
  });

  // Reset redirect guard synchronously inside effect lifecycle on pathname or context switch
  useEffect(() => {
    hasRedirectedRef.current = false;
  }, [normalizedPath, contextKey, hasRedirectedRef]);

  const synchronizeDivergedSession = useGuardBroadcast(controls, latestTargetRef, latestDepsRef);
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
          principalType,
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
    if (isAuthenticated) clearedBySiblingRef.current = false;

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

    if (hasRedirectedRef.current) return;
    const { router: navRouter } = latestDepsRef.current;
    if (resolutionKind === "redirect" && redirectReason !== null) {
      hasRedirectedRef.current = true;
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
          // A clean tab has no local session to end. Do not erase another tab's recovery.
          if (
            !clearedBySiblingRef.current &&
            (useAppStore.getState().user ||
              useAppStore.getState().principalType ||
              !isSiblingWorkspaceRecoveryPending())
          ) {
            forceLogout();
          }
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
      void refreshGuardSession(
        controls,
        latestTargetRef,
        sessionRecoveryScopeKey,
        latestDepsRef.current,
      );
    } else if (resolutionKind === "async_restore_principal") {
      void restoreGuardPrincipal(
        controls,
        latestTargetRef,
        sessionRecoveryScopeKey,
        latestDepsRef.current,
      );
    }
  }, [
    isMounted,
    authLoading,
    isAuthenticated,
    tokenExpired,
    targetKey,
    sessionRecoveryScopeKey,
    resolutionKind,
    redirectReason,
    normalizedPath,
    hasTransientFailure,
    isSupersededLoginReleased,
    controls,
    hasRedirectedRef,
    clearedBySiblingRef,
    setPendingPrincipalVerification,
  ]);

  const handleRetryNavigation = () => {
    setCheckTrigger((prev) => prev + 1);
    refreshNavigation();
  };

  const { handleRetrySession, handleRecoverySignOut } = useGuardRecovery(
    controls,
    latestTargetRef,
    synchronizeDivergedSession,
    hasTransientFailure,
    { authRepository, queryClient, router },
  );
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
