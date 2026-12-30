import { mapPasswordPolicyDto } from "@core/common/password-policy";
import type { GovernedThemeMode, TenantBranding } from "../../domain/entities/TenantBranding";
import { TenantBranding as TenantBrandingEntity } from "../../domain/entities/TenantBranding";
import type { TenantBrandingModel } from "../models/TenantBrandingModel";

function parseAuthenticationMode(value: unknown): "Hybrid" | "SsoOnly" {
  if (typeof value === "string") {
    return value.trim().toLowerCase() === "ssoonly" || value.trim() === "1" ? "SsoOnly" : "Hybrid";
  }
  if (value === 1) return "SsoOnly";
  return "Hybrid";
}

function parseGovernedThemeMode(value: unknown): GovernedThemeMode {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "light" || normalized === "dark" || normalized === "system") {
      return normalized;
    }
  }
  return "system";
}

function parseOptionalThemeMode(value: unknown): GovernedThemeMode | null {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "light" || normalized === "dark" || normalized === "system") {
      return normalized;
    }
  }
  return null;
}

function parseOptionalLanguage(value: unknown): "en" | "ar" | null {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "en" || normalized === "ar") {
      return normalized;
    }
  }
  return null;
}

function normalizeOptionalString(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export class TenantBrandingMapper {
  static toDomain(model: TenantBrandingModel): TenantBranding {
    return new TenantBrandingEntity({
      tenantId: model.tenantId ?? "",
      name: model.name ?? "",
      companyName: model.companyName ?? null,
      displayName:
        normalizeOptionalString(model.displayName) ??
        normalizeOptionalString(model.companyName) ??
        normalizeOptionalString(model.name),
      logoUrl: model.logoUrl ?? null,
      darkLogoUrl: normalizeOptionalString(model.darkLogoUrl),
      faviconUrl: model.faviconUrl ?? null,
      verifiedDomain: normalizeOptionalString(model.verifiedDomain),
      primaryColor: model.primaryColor ?? null,
      secondaryColor: model.secondaryColor ?? null,
      loginHeadline: model.loginHeadline ?? null,
      loginSubtitle: model.loginSubtitle ?? null,
      identityProviderMode: model.identityProviderMode ?? "inherit",
      authenticationMode: parseAuthenticationMode(model.authenticationMode),
      allowOwnerBreakGlassLocalLogin: model.allowOwnerBreakGlassLocalLogin ?? true,
      status: model.status ?? null,
      statusReason: model.statusReason ?? null,
      loginBrandingJson: model.loginBrandingJson ?? null,
      loginTextOverridesJson: model.loginTextOverridesJson ?? null,
      defaultThemeMode: parseOptionalThemeMode(model.defaultThemeMode),
      defaultLanguage: parseOptionalLanguage(model.defaultLanguage),
      defaultSidebarCollapsed:
        typeof model.defaultSidebarCollapsed === "boolean" ? model.defaultSidebarCollapsed : null,
      dashboardThemeJson: model.dashboardThemeJson ?? null,
      termsOfServiceUrl: normalizeOptionalString(model.termsOfServiceUrl),
      privacyPolicyUrl: normalizeOptionalString(model.privacyPolicyUrl),
      governedThemeMode: parseGovernedThemeMode(model.governedThemeMode),
      settingsVersion:
        typeof model.settingsVersion === "number" && Number.isFinite(model.settingsVersion)
          ? model.settingsVersion
          : 0,
      isSafeMode: model.isSafeMode ?? false,
      passwordPolicy: model.passwordPolicy ? mapPasswordPolicyDto(model.passwordPolicy) : null,
    });
  }
}
