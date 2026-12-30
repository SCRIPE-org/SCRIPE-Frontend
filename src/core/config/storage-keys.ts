/**
 * Storage Keys Constants — v2 (Clean Slate)
 *
 * Centralized storage key definitions for localStorage / sessionStorage.
 * All legacy keys from v1 have been removed. Any cached data under the old
 * schema is intentionally ignored — the new NavigationStore (Zustand persist)
 * manages navigation persistence automatically under versioned keys.
 *
 * Cookie/auth keys are derived from branding.ts for easy rebranding.
 *
 * @module core/config
 */
import { BRAND } from "./branding.ts";

/**
 * Authentication related storage keys (v2)
 */
export const STORAGE_KEYS = {
  // ── Auth Tokens ────────────────────────────────────────────────────────────
  /** Access token (managed by SecureTokenService) */
  ACCESS_TOKEN: "scr_access_token",

  // ── Auth State ─────────────────────────────────────────────────────────────
  /** Zustand persist key for primary app/auth store */
  APP_STORE: "app-storage",
  /** Tab-local fallback when a rejected workspace cannot be cleared from shared storage. */
  REJECTED_WORKSPACE_KEY: "scr_rejected_workspace_key",
  /** Tenant context (tenantId + tenantName for drilldown) */
  tenant_context: "scr_tenant_ctx",
  /** Auth state cookie — derived from BRAND config */
  scr_auth_state: BRAND.cookies.authState,
  /** Refresh token cookie — httpOnly, managed by backend */
  scr_refresh_token: BRAND.cookies.refreshToken,
  /** Timestamp of last auth token refresh */
  lastAuthRefresh: "scr_last_auth_refresh",

  // ── User Data ──────────────────────────────────────────────────────────────
  USER_DATA: "scr_user",
  PERMISSIONS: "scr_permissions",

  // ── Navigation (v2 — Zustand persist, managed by useNavigationStore) ────────
  /**
   * Zustand persist store key for the navigation store.
   * Contains: allRoutes, workspaceGroups, workspaces map, activeWorkspaceKey.
   * Versioned internally by the store — bumping NAV_STORE_VERSION will
   * automatically discard old cached data on next load.
   */
  NAV_STORE: "scr_nav_v2",

  // ── Preferences ────────────────────────────────────────────────────────────
  /** Personal theme mode (`"light" | "dark" | "system"`), survives tenant switches. */
  THEME: "scr_theme",
  /** Personal language code (`"en" | "ar"`), survives tenant switches. */
  LANGUAGE: "scr_lang",
  /** Adaptive desktop navigation mode (`"expanded" | "rail"`). */
  ADAPTIVE_NAV_MODE: "scr_nav_mode",
  DASHBOARD_SETTINGS: "scr_dash_settings",
  PREF_THEME: "scr_pref_theme",
  PREF_LANG: "scr_pref_lang",
  PREF_SIDEBAR_COLLAPSED: "scr_pref_sidebar",
  PREF_TIMEZONE: "scr_pref_timezone",
  PREF_DENSITY: "scr_pref_density",
  PREF_HIGH_CONTRAST: "scr_pref_high_contrast",
  PREF_FONT_SIZE: "scr_pref_font_size",
  PREF_REDUCED_MOTION: "scr_pref_reduced_motion",
  PREF_DASHBOARD_SETTINGS: "scr_pref_dash",
  /** Tenant/user-scoped prefix (`scr_pref_*` auto-purged on logout) for recent Command Palette pages. */
  PREF_RECENT_PAGES: "scr_pref_recent_pages",
  /** Tenant/user-scoped prefix (`scr_pref_*` auto-purged on logout) for sidebar workspace page pins. */
  PREF_SIDEBAR_PINS: "scr_pref_sidebar_pins",
  VENUE_MANAGEMENT_MODE: "scripe_venue_management_mode",
  CURRENCY_PREFERENCE: "currency-preference",

  // ── Impersonation (sessionStorage — survives reload, not new tabs) ──────────
  IMPERSONATING: BRAND.impersonatingKey,
  user_backup_token: "scr_user_bkp_token",

  // ── Deferred Flush ─────────────────────────────────────────────────────────
  /**
   * Persists pending user settings across logout/login.
   * ⚠️ Intentionally NOT in AUTH_STORAGE_KEYS_TO_CLEAR — must survive logout.
   * Cleared ONLY after successful flush in loadUserSettings().
   */
  PENDING_SETTINGS_FLUSH: "scr_pending_settings",

  // ── Session-scoped flags (sessionStorage) ──────────────────────────────────
  /** Set on login, cleared after first dashboard render. Used to show welcome loader only on fresh login. */
  JUST_LOGGED_IN: "scr_just_logged_in",

  // ── Signup Wizard (sessionStorage — survives the Stripe round-trip) ─────────
  /**
   * Full wizard state: { step, wizardData (no password), selectedPlan }.
   * Written before redirecting to Stripe; restored on cancel_url return.
   */
  SIGNUP_WIZARD: "scripe_signup_wizard",
  /**
   * The signupRef token used by the finalize page to poll and consume the session.
   * Written alongside the Stripe redirect. Falls back to the emailed link in private mode.
   */
  SIGNUP_REF: "scr_signup_ref",
  /**
   * Stripe Checkout Session ID for direct signup checkout status polling.
   * Public-safe reference only; server webhook state remains payment source of truth.
   */
  SIGNUP_CHECKOUT_SESSION: "scr_signup_checkout_session",
} as const;

/**
 * Legacy unscoped storage keys retained strictly for one-way read migration and cleanup.
 * New writes must always target canonical keys in `STORAGE_KEYS`.
 */
export const LEGACY_STORAGE_KEYS = {
  THEME: "theme",
  ADAPTIVE_NAV_MODE: "scripe_adaptive_nav_mode",
} as const;

/**
 * Type for storage key values
 */
export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * Preference & layout storage keys (`F-SEC-006`) cleared on logout, impersonation,
 * actor swap, and tenant transitions so stale tenant/user styling or currency never leaks.
 */
export const CONTEXT_PREFERENCE_STORAGE_KEYS: readonly StorageKey[] = [
  STORAGE_KEYS.PREF_THEME,
  STORAGE_KEYS.PREF_LANG,
  STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED,
  STORAGE_KEYS.PREF_TIMEZONE,
  STORAGE_KEYS.PREF_DENSITY,
  STORAGE_KEYS.PREF_HIGH_CONTRAST,
  STORAGE_KEYS.PREF_FONT_SIZE,
  STORAGE_KEYS.PREF_REDUCED_MOTION,
  STORAGE_KEYS.VENUE_MANAGEMENT_MODE,
  STORAGE_KEYS.CURRENCY_PREFERENCE,
  STORAGE_KEYS.DASHBOARD_SETTINGS,
  STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
] as const;

/**
 * All auth, context, and preference keys cleared on logout (v2).
 * Note: `PENDING_SETTINGS_FLUSH` (`scr_pending_settings`) is intentionally excluded
 * because `user-settings-deferred-flush` binds it to principal+tenant envelopes.
 * Pre-auth Stripe signup keys (`SIGNUP_WIZARD`, `SIGNUP_REF`, `SIGNUP_CHECKOUT_SESSION`)
 * are intentionally preserved across unauthenticated redirects.
 */
export const AUTH_STORAGE_KEYS_TO_CLEAR: readonly StorageKey[] = [
  STORAGE_KEYS.APP_STORE,
  STORAGE_KEYS.ACCESS_TOKEN,
  STORAGE_KEYS.USER_DATA,
  STORAGE_KEYS.PERMISSIONS,
  STORAGE_KEYS.scr_refresh_token,
  STORAGE_KEYS.tenant_context,
  STORAGE_KEYS.NAV_STORE,
  ...CONTEXT_PREFERENCE_STORAGE_KEYS,
] as const;

/**
 * Cache expiry times (in milliseconds)
 */
export const CACHE_EXPIRY = {
  /** Navigation store rehydrates from persist but re-fetches from API after 30 min */
  NAVIGATION: 1000 * 60 * 30,
  /** Background refresh interval check */
  NAVIGATION_REFRESH_CHECK: 1000 * 60 * 5,
} as const;
