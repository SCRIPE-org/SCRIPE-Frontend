/**
 * TenantSettings entity
 * Represents the configuration settings for a tenant
 */

import type { IdentityProviderMode, TenantAuthenticationMode } from "../types/SettingsTypes";

/**
 * Domain entity representing tenant-level quotas, security policies, IdP governance, audit, and branding settings.
 */
export interface TenantSettings {
  // Quotas
  maxAdmins: number; // -1 = unlimited
  maxRoles: number;
  maxSubTenants: number;

  // Security - Password
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSpecial: boolean;
  passwordHistoryCount: number;
  checkBreachedPasswords: boolean;
  passwordExpiryDays: number | null; // null = no expiry

  // Security - Login
  loginLockoutThreshold: number;
  loginLockoutMinutes: number;
  require2FA: boolean;

  // Identity Provider Governance
  identityProviderMode: IdentityProviderMode;
  authenticationMode: TenantAuthenticationMode;
  allowOwnerBreakGlassLocalLogin: boolean;

  // Audit
  auditEnabled: boolean;
  auditRetentionDays: number;

  // Branding
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  faviconUrl: string | null;
  loginHeadline: string | null;
  loginSubtitle: string | null;
  companyName: string | null;

  // Customization System
  loginBrandingJson: string | null;
  defaultThemeMode?: "light" | "dark" | "system" | null;
  defaultLanguage?: "en" | "ar" | null;
  defaultSidebarCollapsed?: boolean | null;
  allowUserPreferenceOverride?: boolean;
  allowedUserPreferencePathsJson?: string | null;
  /** Legacy read-only fallback (never written by FE). */
  dashboardThemeJson?: string | null;
  /** Legacy read-only fallback (never written by FE). */
  allowAdminThemeOverride?: boolean;
  /** Legacy read-only fallback (never written by FE). */
  allowedAdminSettingsJson?: string | null;
  draftBrandingJson: string | null;
  loginTextOverridesJson: string | null;
  termsOfServiceUrl: string | null;
  privacyPolicyUrl: string | null;
  settingsVersion: number;
  isSafeMode: boolean;
  rowVersion?: string | null;

  // Context mode returned by backend
  mode?: "my" | "system" | "tenant";
}

/**
 * Domain model representing a D E F A U L T_ T E N A N T_ S E T T I N G S structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export const DEFAULT_TENANT_SETTINGS: TenantSettings = {
  maxAdmins: -1,
  maxRoles: -1,
  maxSubTenants: -1,
  passwordMinLength: 8,
  passwordRequireUppercase: true,
  passwordRequireLowercase: false,
  passwordRequireNumber: true,
  passwordRequireSpecial: false,
  passwordHistoryCount: 5,
  checkBreachedPasswords: true,
  passwordExpiryDays: null,
  loginLockoutThreshold: 5,
  loginLockoutMinutes: 15,
  require2FA: false,
  identityProviderMode: "inherit",
  authenticationMode: "Hybrid",
  allowOwnerBreakGlassLocalLogin: true,
  auditEnabled: true,
  auditRetentionDays: 90,
  logoUrl: null,
  primaryColor: null,
  secondaryColor: null,
  faviconUrl: null,
  loginHeadline: null,
  loginSubtitle: null,
  companyName: null,
  // Customization System
  loginBrandingJson: null,
  defaultThemeMode: null,
  defaultLanguage: null,
  defaultSidebarCollapsed: false,
  allowUserPreferenceOverride: false,
  allowedUserPreferencePathsJson: null,
  dashboardThemeJson: null,
  allowAdminThemeOverride: false,
  allowedAdminSettingsJson: null,
  draftBrandingJson: null,
  loginTextOverridesJson: null,
  termsOfServiceUrl: null,
  privacyPolicyUrl: null,
  settingsVersion: 0,
  isSafeMode: false,
  mode: "my",
};
