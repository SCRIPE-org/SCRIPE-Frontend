/**
 * Tenant Settings Service Interface
 *
 * Defines the contract for tenant settings API operations.
 * Implementation in data/services/TenantSettingsService.ts
 *
 * @module tenant-settings/domain
 */
import type {
  TenantSettingsModel,
  UpdateTenantSecurityPolicyRequest,
  UpdateTenantSettingsRequest,
} from "../types/SettingsTypes";

export interface ITenantSettingsService {
  /**
   * Get the current user's tenant settings
   */
  getMySettings(): Promise<TenantSettingsModel>;

  /**
   * Update the current user's general/branding tenant settings
   */
  updateMySettings(request: UpdateTenantSettingsRequest): Promise<void>;

  /**
   * Update the current user's tenant security policies
   */
  updateSecurityPolicy(request: UpdateTenantSecurityPolicyRequest): Promise<void>;
}
