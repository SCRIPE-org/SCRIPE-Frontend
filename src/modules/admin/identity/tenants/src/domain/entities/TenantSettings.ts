/**
 * Tenant Settings Entity
 *
 * Defines configuration options for a tenant.
 * Used in Settings tab of tenant details.
 *
 * @module tenants/domain
 */

/**
 * Quota settings - limits for tenant resources
 */
export interface TenantQuotaSettings {
  /** Maximum admins allowed (-1 = unlimited) */
  maxAdmins: number;
  /** Maximum roles allowed (-1 = unlimited) */
  maxRoles: number;
  /** Maximum sub-tenants allowed (-1 = unlimited) */
  maxSubTenants: number;
}

/**
 * Security settings - password and login policies
 */
export interface TenantSecuritySettings {
  /** Minimum password length */
  passwordMinLength: number;
  /** Require uppercase letter */
  passwordRequireUppercase: boolean;
  /** Require lowercase letter */
  passwordRequireLowercase?: boolean;
  /** Require number */
  passwordRequireNumber: boolean;
  /** Require special character */
  passwordRequireSpecial: boolean;
  /** Number of previous passwords blocked from reuse (0 = disabled, max 24) */
  passwordHistoryCount?: number;
  /** Whether commonly breached passwords are blocked */
  checkBreachedPasswords?: boolean;
  /** Days until password expires (null = never) */
  passwordExpiryDays?: number;
  /** Failed login attempts before lockout */
  loginLockoutThreshold: number;
  /** Lockout duration in minutes */
  loginLockoutMinutes: number;
  /** Require 2FA for all admins */
  require2FA: boolean;
  /** Identity provider resolution mode for this tenant */
  identityProviderMode: "inherit" | "custom";
  /** Authentication enforcement mode (Hybrid local + SSO vs SsoOnly) */
  authenticationMode: "Hybrid" | "SsoOnly";
  /** Whether eligible workspace owners can use audited break-glass local sign-in under SsoOnly */
  allowOwnerBreakGlassLocalLogin: boolean;
}

/**
 * Normalizes backend string or numeric enum values for TenantAuthenticationMode.
 */
export function normalizeTenantAuthenticationMode(value: unknown): "Hybrid" | "SsoOnly" {
  if (value === 1 || value === "1") return "SsoOnly";
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "ssoonly" || normalized === "sso_only" || normalized === "sso-only") {
      return "SsoOnly";
    }
  }
  return "Hybrid";
}

/**
 * Audit settings - logging policies
 */
export interface TenantAuditSettings {
  /** Days to keep audit logs */
  auditRetentionDays: number;
  /** Enable audit logging */
  auditEnabled: boolean;
}

/**
 * Branding settings - visual customization
 */
export interface TenantBrandingSettings {
  /** Tenant logo URL */
  logoUrl?: string;
  /** Primary theme color */
  primaryColor?: string;
  /** Secondary theme color */
  secondaryColor?: string;
  /** Favicon URL for browser tab */
  faviconUrl?: string;
  /** Custom headline on login page */
  loginHeadline?: string;
  /** Custom subtitle on login page */
  loginSubtitle?: string;
  /** Company display name */
  companyName?: string;
}

/**
 * Customization system settings - advanced login/dashboard customization
 */
export interface TenantCustomizationSettings {
  /** Consolidated login branding JSON blob */
  loginBrandingJson?: string;
  /** Typed default theme mode ("light" | "dark" | "system") */
  defaultThemeMode?: "light" | "dark" | "system" | null;
  /** Typed default language ("en" | "ar") */
  defaultLanguage?: "en" | "ar" | null;
  /** Typed default sidebar collapsed state */
  defaultSidebarCollapsed?: boolean | null;
  /** Whether users can override tenant default preferences */
  allowUserPreferenceOverride?: boolean;
  /** JSON array allowlist for user preference overrides */
  allowedUserPreferencePathsJson?: string | null;
  /** Legacy dashboard theme JSON blob (read-only fallback) */
  dashboardThemeJson?: string;
  /** Legacy override flag (read-only fallback) */
  allowAdminThemeOverride?: boolean;
  /** Legacy path whitelist JSON (read-only fallback) */
  allowedAdminSettingsJson?: string;
  /** Unpublished draft branding JSON */
  draftBrandingJson?: string;
  /** Login text overrides JSON */
  loginTextOverridesJson?: string;
  /** Terms of Service URL */
  termsOfServiceUrl?: string;
  /** Privacy Policy URL */
  privacyPolicyUrl?: string;
  /** Optimistic concurrency version */
  settingsVersion: number;
  /** Emergency safe mode flag */
  isSafeMode: boolean;
}

/**
 * Complete tenant settings
 */
export interface TenantSettings {
  quotas: TenantQuotaSettings;
  security: TenantSecuritySettings;
  audit: TenantAuditSettings;
  branding: TenantBrandingSettings;
  customization: TenantCustomizationSettings;
}

/**
 * Default tenant settings
 */
export const DEFAULT_TENANT_SETTINGS: TenantSettings = {
  quotas: {
    maxAdmins: -1, // unlimited
    maxRoles: -1, // unlimited
    maxSubTenants: -1, // unlimited
  },
  security: {
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireLowercase: false,
    passwordRequireNumber: true,
    passwordRequireSpecial: false,
    passwordHistoryCount: 5,
    checkBreachedPasswords: true,
    passwordExpiryDays: undefined, // never
    loginLockoutThreshold: 5,
    loginLockoutMinutes: 15,
    require2FA: false,
    identityProviderMode: "inherit",
    authenticationMode: "Hybrid",
    allowOwnerBreakGlassLocalLogin: true,
  },
  audit: {
    auditRetentionDays: 90,
    auditEnabled: true,
  },
  branding: {
    logoUrl: undefined,
    primaryColor: undefined,
    secondaryColor: undefined,
    faviconUrl: undefined,
    loginHeadline: undefined,
    loginSubtitle: undefined,
    companyName: undefined,
  },
  customization: {
    loginBrandingJson: undefined,
    defaultThemeMode: null,
    defaultLanguage: null,
    defaultSidebarCollapsed: false,
    allowUserPreferenceOverride: false,
    allowedUserPreferencePathsJson: null,
    dashboardThemeJson: undefined,
    allowAdminThemeOverride: false,
    allowedAdminSettingsJson: undefined,
    draftBrandingJson: undefined,
    loginTextOverridesJson: undefined,
    termsOfServiceUrl: undefined,
    privacyPolicyUrl: undefined,
    settingsVersion: 0,
    isSafeMode: false,
  },
};
