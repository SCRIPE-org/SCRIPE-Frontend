/**
 * Bidirectional Personal Preferences Event Contract
 *
 * Keeps shell chrome controls (`NxThemeSwitcher`, `LanguageSwitcher`, adaptive
 * sidebar toggle), `UserSettingsSyncProvider`, `SettingsProvider`, and the
 * Sovereign Account Preferences console (`/account/preferences`) synchronized
 * without introducing cross-module imports (`FE-001` / `FE-018`).
 *
 * @module core/common/personal-preferences-sync
 */

import { STORAGE_KEYS } from "@core/config/storage-keys";

/** Dispatched when a user mutates a personal or dashboard setting. */
export const SETTINGS_CHANGED_EVENT = "settings-changed";

/** Dispatched after account preferences are fetched or saved on either sync surface. */
export const ACCOUNT_PREFERENCES_SYNCED_EVENT = "scripe:account-preferences-synced";

/** Dispatched when server-hydrated `sidebarCollapsedByDefault` updates shell state. */
export const SIDEBAR_PREF_HYDRATED_EVENT = "scripe:sidebar-pref-hydrated";

/** Personal preference field identifiers tracked by the server sync coordinator. */
export type PersonalPreferenceField =
  | "theme"
  | "themeMode"
  | "language"
  | "languageCode"
  | "sidebarCollapsed"
  | "sidebarCollapsedByDefault"
  | "highContrast"
  | "reducedMotion"
  | "fontSize"
  | "spacingSize";

/** Normalized preference payload shared between sync hook and `/account/preferences`. */
export interface AccountPreferencesSyncSnapshot {
  themeMode?: string | null;
  languageCode?: string | null;
  highContrastEnabled?: boolean | null;
  reducedMotionEnabled?: boolean | null;
  fontSizeScale?: string | null;
  interfaceDensity?: string | null;
  density?: string | null;
  sidebarCollapsedByDefault?: boolean | null;
  operatingTimezone?: string | null;
  rowVersion?: string | null;
}

/** Detail payload carried by {@link ACCOUNT_PREFERENCES_SYNCED_EVENT}. */
export interface AccountPreferencesSyncedEventDetail {
  preferences: AccountPreferencesSyncSnapshot;
  source: "sync-hook" | "account-view";
}

function isImpersonating(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
  } catch {
    return false;
  }
}

/**
 * Notifies the persistent `UserSettingsSyncProvider` that the user explicitly
 * updated one or more personal preference fields from shell chrome or settings.
 * No-ops during SSR or active user impersonation sessions.
 */
export function notifyPersonalPreferenceChanged(
  fields: PersonalPreferenceField | readonly PersonalPreferenceField[],
): void {
  if (typeof window === "undefined" || isImpersonating()) return;
  const list = Array.isArray(fields) ? [...fields] : [fields];
  if (list.length === 0) return;

  window.dispatchEvent(
    new CustomEvent(SETTINGS_CHANGED_EVENT, {
      detail: {
        changedField: list[0],
        changedFields: list,
        source: "user",
      },
    }),
  );
}

/**
 * Broadcasts a freshly loaded or saved account preference snapshot so sibling
 * views and `UserSettingsSyncProvider` stay in sync with the latest `rowVersion`.
 */
export function broadcastAccountPreferencesSynced(
  detail: AccountPreferencesSyncedEventDetail,
): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<AccountPreferencesSyncedEventDetail>(ACCOUNT_PREFERENCES_SYNCED_EVENT, {
      detail,
    }),
  );
}

/**
 * Broadcasts a server-hydrated `sidebarCollapsedByDefault` value so the adaptive
 * shell aligns its desktop mode (`expanded` vs `rail`) with persisted preferences.
 */
export function broadcastSidebarPrefHydrated(collapsed: boolean): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ collapsed: boolean }>(SIDEBAR_PREF_HYDRATED_EVENT, {
      detail: { collapsed },
    }),
  );
}
