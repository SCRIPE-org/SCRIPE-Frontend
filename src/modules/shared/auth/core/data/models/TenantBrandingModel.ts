import type { PasswordPolicyDto } from "@core/common/password-policy";

export interface TenantBrandingModel {
  tenantId?: string | null;
  name?: string | null;
  companyName?: string | null;
  displayName?: string | null;
  logoUrl?: string | null;
  darkLogoUrl?: string | null;
  faviconUrl?: string | null;
  verifiedDomain?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  loginHeadline?: string | null;
  loginSubtitle?: string | null;
  identityProviderMode?: string | null;
  authenticationMode?: "Hybrid" | "SsoOnly" | string | number | null;
  allowOwnerBreakGlassLocalLogin?: boolean | null;
  status?: string | null;
  statusReason?: string | null;
  loginBrandingJson?: string | null;
  authPagesBrandingJson?: string | null;
  loginTextOverridesJson?: string | null;
  customFeaturesJson?: string | null;
  slotConfigJson?: string | null;
  dashboardThemeJson?: string | null;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
  governedThemeMode?: "light" | "dark" | "system" | string | null;
  settingsVersion?: number | null;
  isSafeMode?: boolean | null;
  passwordPolicy?: PasswordPolicyDto | null;
}
