import type { PasswordPolicyModel } from "@core/common/password-policy";

/** Governed auth color mode projected by `BE #241` (`GovernedAuthBrandingProjector`). */
export type GovernedThemeMode = "light" | "dark" | "system";

export interface TenantBrandingData {
  tenantId: string;
  name: string;
  companyName: string | null;
  displayName?: string | null;
  logoUrl: string | null;
  darkLogoUrl?: string | null;
  faviconUrl: string | null;
  verifiedDomain?: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  loginHeadline: string | null;
  loginSubtitle: string | null;
  identityProviderMode: string;
  authenticationMode: "Hybrid" | "SsoOnly";
  allowOwnerBreakGlassLocalLogin: boolean;
  status: string | null;
  statusReason: string | null;
  loginBrandingJson: string | null;
  loginTextOverridesJson?: string | null;
  defaultThemeMode?: GovernedThemeMode | null;
  defaultLanguage?: "en" | "ar" | null;
  defaultSidebarCollapsed?: boolean | null;
  /** Legacy read-only fallback (never written by FE). */
  dashboardThemeJson?: string | null;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
  governedThemeMode?: GovernedThemeMode;
  settingsVersion?: number;
  isSafeMode: boolean;
  passwordPolicy?: PasswordPolicyModel | null;
}

export class TenantBranding {
  constructor(private readonly data: TenantBrandingData) {}

  get tenantId() {
    return this.data.tenantId;
  }
  get name() {
    return this.data.name;
  }
  get companyName() {
    return this.data.companyName;
  }
  get logoUrl() {
    return this.data.logoUrl;
  }
  get darkLogoUrl(): string | null {
    return this.data.darkLogoUrl ?? null;
  }
  get faviconUrl() {
    return this.data.faviconUrl;
  }
  get verifiedDomain(): string | null {
    return this.data.verifiedDomain ?? null;
  }
  get primaryColor() {
    return this.data.primaryColor;
  }
  get secondaryColor() {
    return this.data.secondaryColor;
  }
  get loginHeadline() {
    return this.data.loginHeadline;
  }
  get loginSubtitle() {
    return this.data.loginSubtitle;
  }
  get identityProviderMode() {
    return this.data.identityProviderMode;
  }
  get authenticationMode(): "Hybrid" | "SsoOnly" {
    return this.data.authenticationMode ?? "Hybrid";
  }
  get allowOwnerBreakGlassLocalLogin(): boolean {
    return this.data.allowOwnerBreakGlassLocalLogin ?? true;
  }
  get isSsoOnly(): boolean {
    return this.authenticationMode === "SsoOnly";
  }
  get status() {
    return this.data.status;
  }
  get statusReason() {
    return this.data.statusReason;
  }
  get loginBrandingJson() {
    return this.data.loginBrandingJson;
  }
  get loginTextOverridesJson(): string | null {
    return this.data.loginTextOverridesJson ?? null;
  }
  get defaultThemeMode(): GovernedThemeMode | null {
    return this.data.defaultThemeMode ?? null;
  }
  get defaultLanguage(): "en" | "ar" | null {
    return this.data.defaultLanguage ?? null;
  }
  get defaultSidebarCollapsed(): boolean | null {
    return this.data.defaultSidebarCollapsed ?? null;
  }
  get dashboardThemeJson(): string | null {
    return this.data.dashboardThemeJson ?? null;
  }
  get termsOfServiceUrl(): string | null {
    return this.data.termsOfServiceUrl ?? null;
  }
  get privacyPolicyUrl(): string | null {
    return this.data.privacyPolicyUrl ?? null;
  }
  get governedThemeMode(): GovernedThemeMode {
    return this.data.governedThemeMode ?? "system";
  }
  get settingsVersion(): number {
    return this.data.settingsVersion ?? 0;
  }
  get isSafeMode() {
    return this.data.isSafeMode;
  }
  get passwordPolicy(): PasswordPolicyModel | null {
    return this.data.passwordPolicy ?? null;
  }

  get displayName(): string {
    return this.data.displayName ?? this.companyName ?? this.name;
  }

  get isBlocked() {
    return this.status === "suspended" || this.status === "canceled";
  }

  copyWith(updates: Partial<TenantBrandingData>): TenantBranding {
    return new TenantBranding({ ...this.data, ...updates });
  }
}
