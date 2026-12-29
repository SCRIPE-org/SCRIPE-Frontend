/**
 * Pure, SSR-safe storage helpers for personal theme and adaptive navigation mode.
 *
 * Standardizes persistence under canonical `STORAGE_KEYS` (`scr_theme`, `scr_nav_mode`)
 * while performing best-effort one-way migration from legacy unscoped keys
 * (`theme`, `scripe_adaptive_nav_mode`) so existing browser sessions preserve choices
 * without duplicating entries in `localStorage`.
 *
 * @module core/common/theme-storage
 */

import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@core/config/storage-keys";

/** Supported personal theme mode values. */
export type ThemeMode = "light" | "dark" | "system";

/** Supported persisted desktop adaptive sidebar modes. */
export type AdaptiveNavStoredMode = "expanded" | "rail";

/** Returns true when `value` is a valid {@link ThemeMode}. */
export function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark" || value === "system";
}

/**
 * Reads the explicit personal theme choice from canonical `scr_theme`,
 * transparently migrating any valid legacy `theme` entry when found, while
 * distinguishing an unavailable/throwing storage backend from an unset key.
 */
export function tryReadPersonalThemeFromStorage(): {
  available: boolean;
  value: ThemeMode | null;
} {
  if (typeof window === "undefined") return { available: false, value: null };
  try {
    const canonical = window.localStorage.getItem(STORAGE_KEYS.THEME);
    if (isValidThemeMode(canonical)) return { available: true, value: canonical };

    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEYS.THEME);
    if (isValidThemeMode(legacy)) {
      try {
        window.localStorage.setItem(STORAGE_KEYS.THEME, legacy);
        window.localStorage.removeItem(LEGACY_STORAGE_KEYS.THEME);
      } catch {
        // Read-only or quota-exceeded storage still honors the migrated value.
      }
      return { available: true, value: legacy };
    }
    return { available: true, value: null };
  } catch {
    // Restricted storage contexts report unavailable rather than unset.
    return { available: false, value: null };
  }
}

/**
 * Reads the explicit personal theme choice from canonical `scr_theme`,
 * transparently migrating any valid legacy `theme` entry when found.
 */
export function readPersonalThemeFromStorage(): ThemeMode | null {
  return tryReadPersonalThemeFromStorage().value;
}

/**
 * Writes the personal theme choice to canonical `scr_theme` and removes
 * any legacy `theme` entry to prevent duplicate keys in browser storage.
 */
export function writePersonalThemeToStorage(theme: ThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.THEME);
  } catch {
    // Keep selection in memory when storage is unavailable.
  }
}

/**
 * Removes both canonical `scr_theme` and legacy `theme` entries from storage.
 */
export function removePersonalThemeFromStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.THEME);
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.THEME);
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
}

/**
 * Reads the tenant-level fallback theme (`scr_pref_theme`) without promoting
 * it into personal `scr_theme`.
 */
export function readTenantFallbackThemeFromStorage(): ThemeMode | null {
  if (typeof window === "undefined") return null;
  try {
    const tenant = window.localStorage.getItem(STORAGE_KEYS.PREF_THEME);
    return isValidThemeMode(tenant) ? tenant : null;
  } catch {
    return null;
  }
}

/**
 * Resolves the initial theme mode across the 3-tier precedence chain:
 * `scr_theme` (migrating legacy `theme`) -> `scr_pref_theme` -> `"system"`.
 */
export function readInitialThemeFromStorage(): ThemeMode {
  return readPersonalThemeFromStorage() ?? readTenantFallbackThemeFromStorage() ?? "system";
}

/**
 * Reads the desktop adaptive sidebar mode from canonical `scr_nav_mode`,
 * transparently migrating any valid legacy `scripe_adaptive_nav_mode` entry.
 */
export function readAdaptiveNavModeFromStorage(): AdaptiveNavStoredMode {
  if (typeof window === "undefined") return "expanded";
  try {
    const canonical = window.localStorage.getItem(STORAGE_KEYS.ADAPTIVE_NAV_MODE);
    if (canonical === "rail" || canonical === "expanded") return canonical;

    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEYS.ADAPTIVE_NAV_MODE);
    if (legacy === "rail" || legacy === "expanded") {
      try {
        window.localStorage.setItem(STORAGE_KEYS.ADAPTIVE_NAV_MODE, legacy);
        window.localStorage.removeItem(LEGACY_STORAGE_KEYS.ADAPTIVE_NAV_MODE);
      } catch {
        // Read-only storage still returns the migrated value.
      }
      return legacy;
    }
  } catch {
    // Restricted storage contexts default to expanded.
  }
  return "expanded";
}

/**
 * Reads the raw explicit desktop adaptive sidebar mode without defaulting,
 * returning `null` when neither canonical nor legacy keys are set.
 */
export function readStoredAdaptiveNavModeOrNull(): AdaptiveNavStoredMode | null {
  if (typeof window === "undefined") return null;
  try {
    const canonical = window.localStorage.getItem(STORAGE_KEYS.ADAPTIVE_NAV_MODE);
    if (canonical === "rail" || canonical === "expanded") return canonical;

    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEYS.ADAPTIVE_NAV_MODE);
    if (legacy === "rail" || legacy === "expanded") {
      try {
        window.localStorage.setItem(STORAGE_KEYS.ADAPTIVE_NAV_MODE, legacy);
        window.localStorage.removeItem(LEGACY_STORAGE_KEYS.ADAPTIVE_NAV_MODE);
      } catch {
        // Ignore write errors in read-only contexts.
      }
      return legacy;
    }
  } catch {
    // Ignore storage access errors.
  }
  return null;
}

/**
 * Writes the desktop adaptive sidebar mode to canonical `scr_nav_mode` and
 * removes any legacy `scripe_adaptive_nav_mode` entry.
 */
export function writeAdaptiveNavModeToStorage(mode: AdaptiveNavStoredMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.ADAPTIVE_NAV_MODE, mode);
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.ADAPTIVE_NAV_MODE);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}
