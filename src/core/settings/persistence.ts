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
 * Read admin overrides from localStorage (cached from server).
 * Returns null if not present or invalid.
 */
export function readAdminOverrides(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Write admin overrides to localStorage with version stamp.
 * Gap #10: Stamps _basedOnVersion from current tenant version.
 */
export function writeAdminOverrides(settings: Settings): void {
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
export function reconcileHydratedAdminOverridesVersion(
  tenantRaw: Record<string, unknown> | null,
  adminRaw: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!adminRaw || adminRaw._awaitingInitialTenantVersion !== true || !tenantRaw) {
    return adminRaw;
  }

  const tenantVersion =
    typeof tenantRaw._settingsVersion === "number" ? tenantRaw._settingsVersion : 0;
  const promoted: Record<string, unknown> = {
    ...adminRaw,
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
 * Remove stale admin overrides from localStorage (called when version mismatch detected).
 */
export function clearStaleAdminOverrides(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.DASHBOARD_SETTINGS);
    appLogger.info("[SettingsPersistence] Cleared stale admin overrides");
  } catch {
    /* ignore */
  }
}
