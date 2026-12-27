import type { AppRouteManifestEntry, RouteAvailability } from "@core/config/app-route-manifest";
import { USE_DYNAMIC_NAVIGATION } from "@core/config/navigation";
import type { AuthorizedRouteDescriptor } from "@core/navigation/domain/interfaces/INavigationRepository";
export type GuardOutcome =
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

export type RouteResolution =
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
  principalType?: "user" | "customer_account" | null;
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

export const ALL_AUTH_PAGES: ReadonlySet<string> = new Set([
  ...STANDARD_AUTH_PAGES,
  "/forgot-password",
  "/reset-password",
  "/magic-link",
  "/sso/callback",
  "/sso/continue",
  "/sso/saml/callback",
]);

/**
 * Pure synchronous route authorization evaluator executed during render so valid
 * intra-context transitions resolve immediately without unmounting persistent shells.
 */
export function resolveRouteAccessSync({
  normalizedPath,
  manifestEntry,
  routeAvailability = "published",
  isDevBlockedInProd,
  isPublicRoute,
  isUnknownRoute,
  contextKey,
  activeTenantId,
  principalType,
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

  // Only the mandatory TOTP setup is shared with customers. The rest of the
  // account console is backed by operational-only APIs.
  if (
    (normalizedPath === "/account" || normalizedPath.startsWith("/account/")) &&
    principalType !== "user" &&
    !(
      principalType === "customer_account" &&
      requireMfaEnrollment &&
      normalizedPath === "/account/security"
    )
  ) {
    return { kind: "redirect", reason: "shell_pbac_denied" };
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
