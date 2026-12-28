import type { IApiService } from "@core/interfaces/api.interface";
import type {
  TenantOverviewLayoutDto,
  TenantSettingsModel,
  UpdateTenantOverviewLayoutRequest,
  UpdateTenantSecurityPolicyRequest,
  UpdateTenantSettingsRequest,
} from "../models/TenantSettingsModel";
import type { ITenantSettingsService } from "../../domain/interfaces/ITenantSettingsService";
import { TENANT_SETTINGS_ENDPOINTS } from "./tenant-settings.endpoints";

/**
 * TenantSettingsService - API wrapper
 * Handles HTTP communication with backend
 */
export class TenantSettingsService implements ITenantSettingsService {
  constructor(private readonly apiService: IApiService) {}

  /**
   * Get the current user's tenant settings
   */
  async getMySettings(): Promise<TenantSettingsModel> {
    return this.apiService.get<TenantSettingsModel>(TENANT_SETTINGS_ENDPOINTS.CURRENT_SETTINGS);
  }

  /**
   * Update general/branding tenant settings (never sends security-policy fields)
   */
  async updateMySettings(request: UpdateTenantSettingsRequest): Promise<void> {
    await this.apiService.put(TENANT_SETTINGS_ENDPOINTS.CURRENT_SETTINGS, request);
  }

  /**
   * Update tenant security policies via dedicated sudo-protected endpoint
   */
  async updateSecurityPolicy(request: UpdateTenantSecurityPolicyRequest): Promise<void> {
    await this.apiService.put(TENANT_SETTINGS_ENDPOINTS.SECURITY_POLICY, request);
  }

  /**
   * Retrieve the governed Tenant Command Center (`/overview`) widget layout
   */
  async getOverviewLayout(): Promise<TenantOverviewLayoutDto> {
    return this.apiService.get<TenantOverviewLayoutDto>(TENANT_SETTINGS_ENDPOINTS.OVERVIEW_LAYOUT);
  }

  /**
   * Persist the governed Tenant Command Center (`/overview`) widget layout (`widgets` only — XOR rule)
   */
  async updateOverviewLayout(
    request: UpdateTenantOverviewLayoutRequest,
  ): Promise<TenantOverviewLayoutDto> {
    return this.apiService.put<TenantOverviewLayoutDto>(
      TENANT_SETTINGS_ENDPOINTS.OVERVIEW_LAYOUT,
      request,
    );
  }
}
