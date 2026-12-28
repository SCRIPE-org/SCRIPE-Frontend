import type { Result } from "@core/common/types/result";
import { Result as R } from "@core/common/types/result";
import type { TenantSettings } from "../../domain/entities/TenantSettings";
import type {
  TenantOverviewLayoutDto,
  UpdateTenantOverviewLayoutRequest,
} from "../../domain/types/SettingsTypes";
import type { ITenantSettingsRepository } from "../../domain/interfaces/ITenantSettingsRepository";
import type { TenantSettingsService } from "../services/TenantSettingsService";
import { TenantSettingsMapper } from "../mappers/TenantSettingsMapper";

/**
 * TenantSettingsRepository - Implementation
 * Uses service for API calls and mapper for data transformation
 */
export class TenantSettingsRepository implements ITenantSettingsRepository {
  constructor(private readonly service: TenantSettingsService) {}

  async getMySettings(): Promise<Result<TenantSettings, Error>> {
    try {
      const model = await this.service.getMySettings();
      const entity = TenantSettingsMapper.toDomain(model);
      return R.ok(entity);
    } catch (error) {
      return R.err(error instanceof Error ? error : new Error(String(error)));
    }
  }

  async updateMySettings(settings: Partial<TenantSettings>): Promise<Result<void, Error>> {
    try {
      const request = TenantSettingsMapper.toCustomizationRequest(settings);
      await this.service.updateMySettings(request);
      return R.ok(undefined);
    } catch (error) {
      return R.err(error instanceof Error ? error : new Error(String(error)));
    }
  }

  async updateSecurityPolicy(settings: Partial<TenantSettings>): Promise<Result<void, Error>> {
    try {
      const request = TenantSettingsMapper.toSecurityPolicyRequest(settings);
      await this.service.updateSecurityPolicy(request);
      return R.ok(undefined);
    } catch (error) {
      return R.err(error instanceof Error ? error : new Error(String(error)));
    }
  }

  async getOverviewLayout(): Promise<Result<TenantOverviewLayoutDto, Error>> {
    try {
      const layout = await this.service.getOverviewLayout();
      return R.ok(layout);
    } catch (error) {
      return R.err(error instanceof Error ? error : new Error(String(error)));
    }
  }

  async updateOverviewLayout(
    request: UpdateTenantOverviewLayoutRequest,
  ): Promise<Result<TenantOverviewLayoutDto, Error>> {
    try {
      const layout = await this.service.updateOverviewLayout(request);
      return R.ok(layout);
    } catch (error) {
      return R.err(error instanceof Error ? error : new Error(String(error)));
    }
  }
}
