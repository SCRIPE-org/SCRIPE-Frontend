import type { IApiKeyDetailRepository } from "../../domain/interfaces/IApiKeyDetailRepository";
import type {
  IApiKeyDetailService,
  ChartParams,
  ActivityParams,
} from "../../domain/interfaces/IApiKeyDetailService";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import type { UpdateApiKeyDetailRequest } from "../../domain/entities/ApiKeyDetail";
import { ApiKeyStats } from "../../domain/entities/ApiKeyStats";
import type { ApiKeyChartDataPoint } from "../../domain/entities/ApiKeyChartData";
import type { ApiKeyActivityEntry } from "../../domain/entities/ApiKeyActivity";
import type { ApiKeyInsights, ApiKeyInsightsParams } from "../../domain/entities/ApiKeyInsights";
import type { ApiKeyUnlockedEndpoints } from "../../domain/entities/ApiKeyEndpoints";
import type { CreateApiKeyResult } from "../../domain/entities/ApiKey";
import { ApiKeyDetailMapper } from "../mappers/ApiKeyDetailMapper";

/**
 * Documentation for module export
 */
export class ApiKeyDetailRepository implements IApiKeyDetailRepository {
  constructor(private readonly service: IApiKeyDetailService) {}

  async getById(id: string): Promise<ApiKeyDetail> {
    const dto = await this.service.getById(id);
    return new ApiKeyDetail(ApiKeyDetailMapper.toDetailEntity(dto));
  }

  async update(
    id: string,
    request: UpdateApiKeyDetailRequest,
    idempotencyKey?: string,
  ): Promise<void> {
    await this.service.update(id, request, idempotencyKey);
  }

  async rotate(id: string, idempotencyKey?: string): Promise<CreateApiKeyResult> {
    return this.service.rotate(id, idempotencyKey);
  }

  async getStats(id: string): Promise<ApiKeyStats> {
    const dto = await this.service.getStats(id);
    return new ApiKeyStats(ApiKeyDetailMapper.toStatsEntity(dto));
  }

  async getChartData(id: string, params: ChartParams): Promise<ApiKeyChartDataPoint[]> {
    const dtos = await this.service.getChartData(id, params);
    return dtos.map((d) => ApiKeyDetailMapper.toChartPoint(d));
  }

  async getActivity(
    id: string,
    params: ActivityParams,
  ): Promise<{ items: ApiKeyActivityEntry[]; totalCount: number }> {
    const result = await this.service.getActivity(id, params);
    return {
      items: result.items.map((d) => ApiKeyDetailMapper.toActivityEntry(d)),
      totalCount: result.totalCount,
    };
  }

  async getInsights(id: string, params?: ApiKeyInsightsParams): Promise<ApiKeyInsights> {
    return this.service.getInsights(id, params);
  }

  async getUnlockedEndpoints(id: string): Promise<ApiKeyUnlockedEndpoints> {
    return this.service.getUnlockedEndpoints(id);
  }

  async deletePermanently(id: string, idempotencyKey?: string): Promise<void> {
    await this.service.deletePermanently(id, idempotencyKey);
  }
}
