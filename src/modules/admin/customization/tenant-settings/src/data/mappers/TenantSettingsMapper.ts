import type { TenantSettings } from "../../domain/entities/TenantSettings";
import {
  normalizeTenantAuthenticationMode,
  type TenantSettingsModel,
  type UpdateTenantSecurityPolicyRequest,
  type UpdateTenantSettingsRequest,
} from "../models/TenantSettingsModel";

/**
 * Mapper for TenantSettings ↔ TenantSettingsModel
 * Handles conversion between domain entities and API DTOs while strictly separating
 * customization/branding fields from sudo-protected security-policy fields.
 */
export const TenantSettingsMapper = {
  /**
   * Map API model to domain entity
   */
  toDomain(model: TenantSettingsModel): TenantSettings {
    return {
      maxAdmins: model.maxAdmins,
      maxRoles: model.maxRoles,
      maxSubTenants: model.maxSubTenants,
      passwordMinLength: model.passwordMinLength,
      passwordRequireUppercase: model.passwordRequireUppercase,
      passwordRequireLowercase: model.passwordRequireLowercase ?? false,
      passwordRequireNumber: model.passwordRequireNumber,
      passwordRequireSpecial: model.passwordRequireSpecial,
      passwordHistoryCount: model.passwordHistoryCount ?? 5,
      checkBreachedPasswords: model.checkBreachedPasswords ?? true,
      passwordExpiryDays: model.passwordExpiryDays,
      loginLockoutThreshold: model.loginLockoutThreshold,
      loginLockoutMinutes: model.loginLockoutMinutes,
      require2FA: model.require2FA,
      identityProviderMode: model.identityProviderMode === "custom" ? "custom" : "inherit",
      authenticationMode: normalizeTenantAuthenticationMode(model.authenticationMode),
      allowOwnerBreakGlassLocalLogin: model.allowOwnerBreakGlassLocalLogin ?? true,
      auditEnabled: model.auditEnabled,
      auditRetentionDays: model.auditRetentionDays,
      logoUrl: model.logoUrl,
      primaryColor: model.primaryColor,
      secondaryColor: model.secondaryColor,
      faviconUrl: model.faviconUrl,
      loginHeadline: model.loginHeadline,
      loginSubtitle: model.loginSubtitle,
      companyName: model.companyName,
      // Customization System
      loginBrandingJson: model.loginBrandingJson,
      dashboardThemeJson: model.dashboardThemeJson,
      allowedLayoutsJson: model.allowedLayoutsJson,
      allowAdminThemeOverride: model.allowAdminThemeOverride,
      allowedAdminSettingsJson: model.allowedAdminSettingsJson,
      draftBrandingJson: model.draftBrandingJson,
      loginTextOverridesJson: model.loginTextOverridesJson,
      customFeaturesJson: model.customFeaturesJson,
      slotConfigJson: model.slotConfigJson,
      termsOfServiceUrl: model.termsOfServiceUrl,
      privacyPolicyUrl: model.privacyPolicyUrl,
      settingsVersion: model.settingsVersion,
      isSafeMode: model.isSafeMode,
      rowVersion: model.rowVersion ?? null,
      mode: model.mode,
    };
  },

  /**
   * Map domain entity to customization/branding settings update DTO.
   * Deliberately OMITS all 14 security-policy fields so branding saves
   * never modify security posture or fail with Identity.SecurityPolicyMutationForbidden.
   */
  toCustomizationRequest(entity: Partial<TenantSettings>): UpdateTenantSettingsRequest {
    return {
      maxAdmins: entity.maxAdmins,
      maxRoles: entity.maxRoles,
      maxSubTenants: entity.maxSubTenants,
      auditEnabled: entity.auditEnabled,
      auditRetentionDays: entity.auditRetentionDays,
      logoUrl: entity.logoUrl,
      primaryColor: entity.primaryColor,
      secondaryColor: entity.secondaryColor,
      faviconUrl: entity.faviconUrl,
      loginHeadline: entity.loginHeadline,
      loginSubtitle: entity.loginSubtitle,
      companyName: entity.companyName,
      // Customization System
      loginBrandingJson: entity.loginBrandingJson,
      dashboardThemeJson: entity.dashboardThemeJson,
      allowedLayoutsJson: entity.allowedLayoutsJson,
      allowAdminThemeOverride: entity.allowAdminThemeOverride,
      allowedAdminSettingsJson: entity.allowedAdminSettingsJson,
      draftBrandingJson: entity.draftBrandingJson,
      loginTextOverridesJson: entity.loginTextOverridesJson,
      customFeaturesJson: entity.customFeaturesJson,
      slotConfigJson: entity.slotConfigJson,
      termsOfServiceUrl: entity.termsOfServiceUrl,
      privacyPolicyUrl: entity.privacyPolicyUrl,
      rowVersion: entity.rowVersion,
    };
  },

  /**
   * Map domain entity to dedicated `PUT /api/v1/tenant-settings/security-policy` DTO.
   * Never includes branding, quota, or layout fields.
   */
  toSecurityPolicyRequest(entity: Partial<TenantSettings>): UpdateTenantSecurityPolicyRequest {
    return {
      passwordMinLength: entity.passwordMinLength,
      passwordRequireUppercase: entity.passwordRequireUppercase,
      passwordRequireLowercase: entity.passwordRequireLowercase,
      passwordRequireNumber: entity.passwordRequireNumber,
      passwordRequireSpecial: entity.passwordRequireSpecial,
      passwordHistoryCount: entity.passwordHistoryCount,
      checkBreachedPasswords: entity.checkBreachedPasswords,
      loginLockoutThreshold: entity.loginLockoutThreshold,
      loginLockoutMinutes: entity.loginLockoutMinutes,
      require2FA: entity.require2FA,
      identityProviderMode: entity.identityProviderMode,
      authenticationMode: entity.authenticationMode,
      allowOwnerBreakGlassLocalLogin: entity.allowOwnerBreakGlassLocalLogin,
      passwordExpiryDays: entity.passwordExpiryDays,
      rowVersion: entity.rowVersion,
    };
  },

  /**
   * Backward-compatible alias that safely delegates to `toCustomizationRequest`.
   */
  toRequest(entity: Partial<TenantSettings>): UpdateTenantSettingsRequest {
    return TenantSettingsMapper.toCustomizationRequest(entity);
  },
};
