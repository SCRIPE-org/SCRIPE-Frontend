/**
 * Tenant Settings Service Interface
 *
 * Defines the contract for tenant settings API operations.
 * Implementation in data/services/TenantSettingsService.ts
 *
 * @module tenant-settings/domain
 */
import type {
  TenantOverviewLayoutDto,
  TenantSettingsModel,
  UpdateTenantOverviewLayoutRequest,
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

  /**
   * Get the governed Tenant Command Center (`/overview`) widget layout
   */
  getOverviewLayout(): Promise<TenantOverviewLayoutDto>;

  /**
   * Update the governed Tenant Command Center (`/overview`) widget layout
   */
  updateOverviewLayout(
    request: UpdateTenantOverviewLayoutRequest,
  ): Promise<TenantOverviewLayoutDto>;
}
