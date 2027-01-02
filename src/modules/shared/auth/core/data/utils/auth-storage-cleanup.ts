/**
 * auth-storage-cleanup.ts (v2)
 *
 * Centralised utility that clears all authentication-related browser
 * storage in one place.
 *
 * v2 changes:
 *  - clearNavigationCaches() now delegates to useNavigationStore.reset()
 *    which clears the Zustand store AND its persisted localStorage entry.
 *  - All legacy v1 navigation key references (NAVIGATION_WORKSPACE_PREFIX,
 *    NAVIGATION_CACHE, etc.) have been removed since those keys no longer exist.
 */
import { secureTokenService } from "@core/common/secure-token-service";
import {
  clearActivePrincipalKey,
  hasSiblingPendingTransition,
} from "@core/common/active-principal";
import {
  purgeDynamicBrowserCaches,
  runSessionCleanupCallbacks,
  sweepScopedSessionStorageOnLogout,
  writeAuthStateHintCookie,
} from "@core/common/session-cleanup-registry";
import { STORAGE_KEYS, AUTH_STORAGE_KEYS_TO_CLEAR } from "@core/config/storage-keys";
import { removePersonalThemeFromStorage } from "@core/common/theme-storage";
import { appLogger } from "@core/common/logger";
import { useAppStore } from "@core/store/useAppStore";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";
import { broadcastTenantContext } from "@core/services/api-factory";
import { clearAllDataExchangeCaches } from "@core/data-exchange/data/repositories/DataExchangeRepository";
import { useDataExchangeJobsStore } from "@core/data-exchange/presentation/store/useDataExchangeJobsStore";
import { clearNavigationCaches } from "@core/navigation/utils/navigation-storage-cleanup";

/**
 * Purge the navigation store and its localStorage cache.
 * In v2 this is just one key — the Zustand persist entry.
 * The store's internal reset() call handles clearing the in-memory state.
 */
export { clearNavigationCaches };

/**
 * Clear all authentication and drill-down tenant context data from localStorage / sessionStorage.
 */
export function clearAllLocalStorage(): void {
  if (typeof window === "undefined") return;
  const preserveSiblingTransition = hasSiblingPendingTransition();

  // Clear known keys using centralized constants (never wipe a sibling tab's active transition marker)
  AUTH_STORAGE_KEYS_TO_CLEAR.forEach((key) => {
    if (preserveSiblingTransition && key === STORAGE_KEYS.APP_STORE) return;
    localStorage.removeItem(key);
  });

  // NAV_STORE is already in AUTH_STORAGE_KEYS_TO_CLEAR but call for clarity
  clearNavigationCaches();

  // Shared theme preference used by the pre-paint bootstrap (canonical scr_theme + legacy theme)
  removePersonalThemeFromStorage();
  // Legacy key from old implementation
  localStorage.removeItem("scr_user_prefs_version");

  // Clear SecureTokenService tokens (in-memory + legacy localStorage keys)
  if (!preserveSiblingTransition) {
    writeAuthStateHintCookie(false);
  }
  clearActivePrincipalKey();
  secureTokenService.clearTokens();
  useSudoStore.getState().reset();
  usePatOneTimeSecretStore.getState().clearPendingReceipt();

  // TARGETED sessionStorage cleanup — NEVER call sessionStorage.clear()!
  sessionStorage.removeItem(STORAGE_KEYS.user_backup_token);
  sessionStorage.removeItem(STORAGE_KEYS.lastAuthRefresh);
  // Clear impersonation flag so a logout+login never shows a stale banner
  sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
  // Clear tenant drill-down context so subsequent logins start un-scoped
  sessionStorage.removeItem(STORAGE_KEYS.tenant_context);
  sessionStorage.removeItem("scr_tenant_breadcrumbs");
  broadcastTenantContext(null);

  // Purge Data Exchange entity/descriptor caches, scoped jobs, module memory caches, and SW dynamic caches
  clearAllDataExchangeCaches();
  useDataExchangeJobsStore.getState().reset();
  runSessionCleanupCallbacks();
  sweepScopedSessionStorageOnLogout();
  purgeDynamicBrowserCaches();

  appLogger.auth(
    "[auth-storage-cleanup] Auth data, settings, and cache cleared (drill-down state cleared)",
  );
}

/**
 * Targeted guard called on login page mount (from the ViewModel layer — NEVER from a View).
 *
 * Covers the case where a user navigates directly to /login without going through
 * the normal logout flow (e.g. expired session, direct URL entry, browser back-button
 * after a hard close).
 *
 * v2.2: Uses synchronous `useAppStore.getState().logout()` instead of async dynamic
 * import. The previous `.then()` callback was a race condition — the RouteGuard would
 * read stale `isAuthenticated = true` before the `.then()` fired, triggering a silent
 * refresh that auto-redirected to the dashboard before the workspace picker could show.
 */
export function clearSessionOnLoginMount(): void {
  if (typeof window === "undefined") return;
  clearActivePrincipalKey();
  sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
  sessionStorage.removeItem(STORAGE_KEYS.user_backup_token);
  sessionStorage.removeItem(STORAGE_KEYS.tenant_context);
  sessionStorage.removeItem("scr_tenant_breadcrumbs");
  broadcastTenantContext(null);

  // Clear in-memory tokens, sudo elevation, and PAT secrets immediately — prevents RouteGuard Case 1 redirect
  // (hasToken && isAuthenticated → redirect to dashboard)
  secureTokenService.clearTokens();
  useSudoStore.getState().reset();
  usePatOneTimeSecretStore.getState().clearPendingReceipt();

  // Clear stale isAuthenticated from Zustand SYNCHRONOUSLY — prevents RouteGuard
  // Case 2 silent refresh from running and auto-redirecting to dashboard, which
  // would swallow the workspace picker before the user can see it.
  const state = useAppStore.getState();
  if (state.isAuthenticated) {
    appLogger.auth(
      "[auth-storage-cleanup] Stale isAuthenticated detected on login mount — clearing auth state",
    );
    state.logout();
  }

  // Purge navigation store cache — prevents stale menus from a previous
  // (possibly impersonated) session bleeding into the next login.
  clearNavigationCaches();

  // Purge Data Exchange caches, scoped jobs store, and tab-scoped artifacts on login mount
  clearAllDataExchangeCaches();
  useDataExchangeJobsStore.getState().reset();
  runSessionCleanupCallbacks();
  sweepScopedSessionStorageOnLogout();

  appLogger.auth(
    "[auth-storage-cleanup] Login page mounted: stale flags, tokens, auth state, and navigation cache cleared",
  );
}
