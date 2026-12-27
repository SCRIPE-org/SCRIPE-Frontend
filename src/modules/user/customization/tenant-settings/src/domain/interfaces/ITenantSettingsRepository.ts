import type { TenantSettings } from "../entities/TenantSettings";
import type {
  TenantOverviewLayoutDto,
  UpdateTenantOverviewLayoutRequest,
} from "../types/SettingsTypes";
import type { Result } from "@core/common/types/result";

/**
 * Repository interface for TenantSettings
 * Follows Clean Architecture - domain layer contract
 */
export interface ITenantSettingsRepository {
  /**
   * Get the current user's tenant settings
   */
  getMySettings(): Promise<Result<TenantSettings, Error>>;

  /**
   * Update the current user's general/branding tenant settings
   */
  updateMySettings(settings: Partial<TenantSettings>): Promise<Result<void, Error>>;

  /**
   * Update the current user's tenant security policy settings
   */
  updateSecurityPolicy(settings: Partial<TenantSettings>): Promise<Result<void, Error>>;

  /**
   * Get the governed Tenant Command Center (`/overview`) widget layout
   */
  getOverviewLayout(): Promise<Result<TenantOverviewLayoutDto, Error>>;

  /**
   * Update the governed Tenant Command Center (`/overview`) widget layout
   */
  updateOverviewLayout(
    request: UpdateTenantOverviewLayoutRequest,
  ): Promise<Result<TenantOverviewLayoutDto, Error>>;
}
