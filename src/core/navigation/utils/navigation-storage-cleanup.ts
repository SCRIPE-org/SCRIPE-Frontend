import { STORAGE_KEYS } from "@core/config/storage-keys";
import { appLogger } from "@core/common/logger";

/**
 * Clears the persisted Nexus navigation cache (`STORAGE_KEYS.NAV_STORE`) across
 * tenant switches, workspace transitions, and sign-out flows.
 */
export function clearNavigationCaches(): void {
  if (typeof window === "undefined") return;

  // v2: only one key — the versioned Zustand persist entry
  localStorage.removeItem(STORAGE_KEYS.NAV_STORE);

  appLogger.debug("[navigation-storage-cleanup] Navigation store cache cleared");
}
