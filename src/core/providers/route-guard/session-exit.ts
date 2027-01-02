import { useAppStore } from "@core/store/useAppStore";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";
import { ALL_AUTH_PAGES } from "./route-access";
import { removeSignedOutAppRecord } from "@core/common/active-principal";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { secureTokenService } from "@core/common/secure-token-service";
import { broadcastTenantContext } from "@core/services/api-factory";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { appLogger } from "@core/common/logger";
import { isSafeRedirectTarget } from "@core/common/redirect-safety";
import { resetSessionRefreshCoordinator } from "@core/auth/session-refresh-coordinator";

export function forceLogout() {
  resetSessionRefreshCoordinator();
  secureTokenService.clearTokens();
  broadcastTenantContext(null);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(STORAGE_KEYS.tenant_context);
      window.sessionStorage.removeItem("scr_tenant_breadcrumbs");
      window.sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }
  useNavigationStore.getState().reset();
  useSudoStore.getState().reset();
  usePatOneTimeSecretStore.getState().clearPendingReceipt();
  useAppStore.getState().logout();
  removeSignedOutAppRecord();
  appLogger.debug(
    "[RouteGuard] Forced logout — cleared tokens, nav store, sudo/pat stores, and owned app-storage",
  );
}

export function buildLoginRedirectUrl(normalizedPath: string): string {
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
