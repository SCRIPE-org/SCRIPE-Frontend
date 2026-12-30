/**
 * Settings Persistence
 *
 * Read/write helpers for localStorage with version stamps.
 * Centralizes all localStorage key access for settings.
 */

import type { Settings } from "./types";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { appLogger } from "@core/common/logger";

/**
 * Read tenant defaults from localStorage (written by TenantBrandingProvider).
 * Returns null if not present or invalid.
 */
export function readTenantDefaults(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Read user overrides from localStorage (cached from server).
 * Returns null if not present or invalid.
 */
export function readUserOverrides(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Write user overrides to localStorage with version stamp.
 * Gap #10: Stamps _basedOnVersion from current tenant version.
 */
export function writeUserOverrides(settings: Settings): void {
  try {
    let basedOnVersion = 0;
    try {
      const prefRaw = localStorage.getItem(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS);
      if (prefRaw) basedOnVersion = JSON.parse(prefRaw)?._settingsVersion ?? 0;
    } catch {
      /* ignore */
    }

    const toSave = { ...settings, _basedOnVersion: basedOnVersion };
    localStorage.setItem(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify(toSave));
  } catch (error) {
    appLogger.error("Failed to save settings:", error);
  }
}

/**
 * Reconciles freshly hydrated server preferences that arrived before tenant branding
 * (`_awaitingInitialTenantVersion: true`) once tenant defaults exist, promoting
 * `_basedOnVersion` to the current tenant `_settingsVersion` without weakening
 * genuine stale-cache invalidation for previously stamped caches.
 */
export function reconcileHydratedUserOverridesVersion(
  tenantRaw: Record<string, unknown> | null,
  userRaw: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!userRaw || userRaw._awaitingInitialTenantVersion !== true || !tenantRaw) {
    return userRaw;
  }

  const tenantVersion =
    typeof tenantRaw._settingsVersion === "number" ? tenantRaw._settingsVersion : 0;
  const promoted: Record<string, unknown> = {
    ...userRaw,
    _basedOnVersion: tenantVersion,
  };
  delete promoted._awaitingInitialTenantVersion;

  try {
    localStorage.setItem(STORAGE_KEYS.DASHBOARD_SETTINGS, JSON.stringify(promoted));
  } catch {
    /* keep promoted copy in memory if storage write fails */
  }

  return promoted;
}

/**
 * Remove stale user overrides from localStorage (called when version mismatch detected).
 */
export function clearStaleUserOverrides(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
    appLogger.info("[SettingsPersistence] Cleared stale user overrides");
  } catch {
    /* ignore */
  }
}
