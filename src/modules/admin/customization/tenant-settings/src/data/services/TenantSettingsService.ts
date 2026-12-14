import type { IApiService } from "@core/interfaces/api.interface";
import type {
  TenantSettingsModel,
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
}
