/**
 * Tenant Settings Types — Core Canonical Domain Contract
 *
 * Shared across `identity` (tenant provisioning/security settings) and `customization`
 * without cross-module coupling (`FE-018`).
 */

/** Governs whether a tenant inherits platform identity providers or uses custom tenant IdPs only. */
export type IdentityProviderMode = "inherit" | "custom";

/** Governs whether local password sign-in remains allowed (Hybrid) or federated SSO is enforced (SsoOnly). */
export type TenantAuthenticationMode = "Hybrid" | "SsoOnly";

/**
 * Normalizes backend `TenantAuthenticationMode` enum values (string or numeric) into `"Hybrid" | "SsoOnly"`.
 */
export function normalizeTenantAuthenticationMode(value: unknown): TenantAuthenticationMode {
  if (typeof value === "string") {
    return value.trim().toLowerCase() === "ssoonly" || value.trim() === "1" ? "SsoOnly" : "Hybrid";
  }
  if (value === 1) return "SsoOnly";
  return "Hybrid";
}

/**
 * Raw API model shape for tenant security, quota, audit, and branding settings.
 */
export interface TenantSettingsModel {
  maxAdmins: number;
  maxRoles: number;
  maxSubTenants: number;

  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase?: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSpecial: boolean;
  passwordHistoryCount?: number;
  checkBreachedPasswords?: boolean;
  passwordExpiryDays: number | null;

  loginLockoutThreshold: number;
  loginLockoutMinutes: number;
  require2FA: boolean;

  identityProviderMode?: IdentityProviderMode;
  authenticationMode?: TenantAuthenticationMode;
  allowOwnerBreakGlassLocalLogin?: boolean;

  auditEnabled: boolean;
  auditRetentionDays: number;

  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  faviconUrl: string | null;
  loginHeadline: string | null;
  loginSubtitle: string | null;
  companyName: string | null;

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

  mode?: "my" | "system" | "tenant";
}

/**
 * Canonical set of tenant security-policy keys governed by `tenant_security_policy.update`
 * and separated from general branding/customization settings (SCRIPE-805 / F-SEC-001).
 */
export const TENANT_SECURITY_POLICY_KEYS = new Set<string>([
  "passwordMinLength",
  "passwordRequireUppercase",
  "passwordRequireLowercase",
  "passwordRequireNumber",
  "passwordRequireSpecial",
  "passwordHistoryCount",
  "checkBreachedPasswords",
  "loginLockoutThreshold",
  "loginLockoutMinutes",
  "require2FA",
  "identityProviderMode",
  "authenticationMode",
  "allowOwnerBreakGlassLocalLogin",
  "venueOperatorScopeMode",
  "operationalScopeMode",
  "passwordExpiryDays",
]);

/** Dedicated payload for `PUT /api/v1/tenant-settings/security-policy` and `PUT /api/v1/tenants/{id}/security-policy`. */
export interface UpdateTenantSecurityPolicyRequest {
  passwordMinLength?: number;
  passwordRequireUppercase?: boolean;
  passwordRequireNumber?: boolean;
  passwordRequireSpecial?: boolean;
  passwordRequireLowercase?: boolean;
  passwordHistoryCount?: number;
  checkBreachedPasswords?: boolean;
  loginLockoutThreshold?: number;
  loginLockoutMinutes?: number;
  require2FA?: boolean;
  identityProviderMode?: IdentityProviderMode;
  authenticationMode?: TenantAuthenticationMode;
  allowOwnerBreakGlassLocalLogin?: boolean;
  venueOperatorScopeMode?: string;
  operationalScopeMode?: string;
  passwordExpiryDays?: number | null;
  rowVersion?: string | null;
  stepUpToken?: string | null;
}

/** Request payload for updating tenant quota, audit, and branding settings. */
export interface UpdateTenantSettingsRequest {
  maxAdmins?: number;
  maxRoles?: number;
  maxSubTenants?: number;
  passwordMinLength?: number;
  passwordRequireUppercase?: boolean;
  passwordRequireLowercase?: boolean;
  passwordRequireNumber?: boolean;
  passwordRequireSpecial?: boolean;
  passwordHistoryCount?: number;
  checkBreachedPasswords?: boolean;
  passwordExpiryDays?: number | null;
  loginLockoutThreshold?: number;
  loginLockoutMinutes?: number;
  require2FA?: boolean;
  identityProviderMode?: IdentityProviderMode;
  authenticationMode?: TenantAuthenticationMode;
  allowOwnerBreakGlassLocalLogin?: boolean;
  auditEnabled?: boolean;
  auditRetentionDays?: number;
  logoUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  faviconUrl?: string | null;
  loginHeadline?: string | null;
  loginSubtitle?: string | null;
  companyName?: string | null;
  loginBrandingJson?: string | null;
  defaultThemeMode?: "light" | "dark" | "system" | null;
  defaultLanguage?: "en" | "ar" | null;
  defaultSidebarCollapsed?: boolean;
  allowUserPreferenceOverride?: boolean;
  allowedUserPreferencePathsJson?: string | null;
  draftBrandingJson?: string | null;
  loginTextOverridesJson?: string | null;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
  rowVersion?: string | null;
}

/** Structured semantic widget layout item for `GET`/`PUT /api/v1/tenant-settings/overview-layout`. */
export interface TenantOverviewWidgetItemDto {
  /** Unique instance identifier matching `^[a-zA-Z0-9_-]{1,64}$`. */
  id: string;
  /** Canonical widget identifier from the governed `TENANT_WIDGET_REGISTRY`. */
  widgetId: string;
  /** Responsive 12-column grid span (`3 | 4 | 6 | 8 | 12`) within widget bounds. */
  colSpan: number;
  /** Whether the widget is visible on the canvas. */
  visible: boolean;
  /** Optional trimmed display title override (max 100 chars). */
  customTitle?: string | null;
  /** Optional widget settings — only `chartType: "area" | "bar" | "line"` on `activityCharts`. */
  settings?: Record<string, unknown> | null;
}

/** Response DTO for `GET` / `PUT /api/v1/tenant-settings/overview-layout`. */
export interface TenantOverviewLayoutDto {
  version: number;
  widgets: TenantOverviewWidgetItemDto[];
  overviewLayoutJson: string | null;
  rowVersion?: string | null;
}

/**
 * Request DTO for `PUT /api/v1/tenant-settings/overview-layout`.
 * Intentionally omits `overviewLayoutJson` to structurally enforce the backend XOR rule (`widgets` only).
 */
export interface UpdateTenantOverviewLayoutRequest {
  version: number;
  widgets: TenantOverviewWidgetItemDto[];
  rowVersion?: string | null;
}
