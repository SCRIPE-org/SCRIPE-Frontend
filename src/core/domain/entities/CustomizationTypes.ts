/**
 * @file CustomizationTypes.ts
 * @description Defines shared data contracts and types for customization, branding,
 * and tenant settings. Centralized in core/domain/entities to prevent static cross-submodule
 * reference violations during clean architectural verification.
 */

/**
 * AuditLogEntryJson
 * Represents a single audit log entry detailing modification to branding/settings.
 */
export interface AuditLogEntryJson {
  /** The version number associated with this specific setting change */
  versionNumber: number;
  /** The operation performed (e.g. Publish, Rollback, Discard) */
  changeType: string;
  /** The display name of the system administrator who executed the change */
  changedByAdminName: string | null;
  /** ISO timestamp when the change occurred */
  changedAt: string;
}

/**
 * AuditLogPagedResultJson
 * Paginated container holding historical audit log entries.
 */
export interface AuditLogPagedResultJson {
  /** Page items matching query filter */
  items: AuditLogEntryJson[];
  /** Total matching count in repository */
  totalCount: number;
  /** Current page index (1-based) */
  pageNumber: number;
  /** Number of items requested per page */
  pageSize: number;
}

/**
 * BrandingResponseJson
 * The schema configuration representing tenant specific branding values.
 */
export interface BrandingResponseJson {
  companyName: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  loginHeadline: string | null;
  loginSubtitle: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  loginBrandingJson: string | null;
  draftBrandingJson: string | null;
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
  loginTextOverridesJson: string | null;
  termsOfServiceUrl: string | null;
  privacyPolicyUrl: string | null;
  settingsVersion: number;
  isSafeMode: boolean;
}
