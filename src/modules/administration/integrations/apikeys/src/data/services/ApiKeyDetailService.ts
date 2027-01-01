import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type {
  IApiKeyDetailService,
  ChartParams,
  ActivityParams,
} from "../../domain/interfaces/IApiKeyDetailService";
import type {
  ApiKeyDetailDto,
  ApiKeyStatsDto,
  ApiKeyChartDataPointDto,
  ApiKeyActivityEntryDto,
} from "../models/ApiKeyDetailDto";
import type { ApiKeyInsightsDto } from "../models/ApiKeyInsightsDto";
import type { ApiKeyInsights, ApiKeyInsightsParams } from "../../domain/entities/ApiKeyInsights";
import {
  API_KEY_DEFAULT_ERROR_REFERENCE,
  API_KEY_DEFAULT_OPENAPI_PATH,
  API_KEY_DEFAULT_WHOAMI_PATH,
  resolveSafeApiRelativePath,
  type ApiKeyUnlockedEndpoints,
} from "../../domain/entities/ApiKeyEndpoints";
import { ApiKeyDetailMapper } from "../mappers/ApiKeyDetailMapper";
import { ApiKeyInsightsMapper } from "../mappers/ApiKeyInsightsMapper";
import type {
  ApiKeyDetailData,
  UpdateApiKeyDetailRequest,
} from "../../domain/entities/ApiKeyDetail";
import type { CreateApiKeyResult } from "../../domain/entities/ApiKey";
import { API_KEYS_ENDPOINTS } from "./apikeys.endpoints";

function clampDays(days?: number): number {
  if (typeof days !== "number" || !Number.isFinite(days)) return 30;
  return Math.min(90, Math.max(1, Math.round(days)));
}

/**
 * Documentation for module export
 */
export class ApiKeyDetailService implements IApiKeyDetailService {
  constructor(private readonly api: IApiService) {}

  async getById(id: string): Promise<ApiKeyDetailData> {
    const dto = await this.api.get<ApiKeyDetailDto>(API_KEYS_ENDPOINTS.GET_BY_ID(id));
    return ApiKeyDetailMapper.toDetailEntity(dto);
  }

  async update(
    id: string,
    request: UpdateApiKeyDetailRequest,
    idempotencyKey?: string,
  ): Promise<void> {
    await this.api.put(API_KEYS_ENDPOINTS.UPDATE(id), request, undefined, {
      idempotencyKey: idempotencyKey?.trim() || crypto.randomUUID(),
    });
  }

  async rotate(id: string, idempotencyKey?: string): Promise<CreateApiKeyResult> {
    return this.api.post(API_KEYS_ENDPOINTS.ROTATE(id), {}, undefined, {
      idempotencyKey: idempotencyKey?.trim() || crypto.randomUUID(),
    });
  }

  async getStats(id: string): Promise<ApiKeyStatsDto> {
    return this.api.get(API_KEYS_ENDPOINTS.STATS(id));
  }

  async getChartData(id: string, params: ChartParams): Promise<ApiKeyChartDataPointDto[]> {
    const url = buildUrl(
      API_KEYS_ENDPOINTS.CHART_DATA(id),
      params as unknown as Record<string, string | number | boolean | null | undefined>,
    );
    return this.api.get(url);
  }

  async getActivity(
    id: string,
    params: ActivityParams,
  ): Promise<{ items: ApiKeyActivityEntryDto[]; totalCount: number }> {
    const url = buildUrl(
      API_KEYS_ENDPOINTS.ACTIVITY(id),
      params as unknown as Record<string, string | number | boolean | null | undefined>,
    );
    return this.api.get(url);
  }

  async getInsights(id: string, params?: ApiKeyInsightsParams): Promise<ApiKeyInsights> {
    const url = buildUrl(API_KEYS_ENDPOINTS.INSIGHTS(id), {
      days: clampDays(params?.days),
    });
    const dto = await this.api.get<ApiKeyInsightsDto>(url);
    return ApiKeyInsightsMapper.toInsights(dto);
  }

  async getUnlockedEndpoints(id: string): Promise<ApiKeyUnlockedEndpoints> {
    const dto = await this.api.get<Partial<ApiKeyUnlockedEndpoints>>(
      API_KEYS_ENDPOINTS.ENDPOINTS(id),
    );
    const isScopesRestricted = Boolean(dto?.isScopesRestricted);
    const endpoints =
      !isScopesRestricted && Array.isArray(dto?.endpoints)
        ? dto.endpoints.map((ep) => ({
            method: String(ep.method ?? "GET").toUpperCase(),
            path: resolveSafeApiRelativePath(ep.path, API_KEY_DEFAULT_WHOAMI_PATH),
            module: String(ep.module ?? ""),
            requiredScope: ep.requiredScope ? String(ep.requiredScope) : null,
            summary: String(ep.summary ?? ""),
          }))
        : [];
    const errorReference =
      Array.isArray(dto?.errorReference) && dto.errorReference.length > 0
        ? dto.errorReference.map((entry) => ({
            status: Number(entry.status),
            code: String(entry.code ?? ""),
            meaning: String(entry.meaning ?? ""),
          }))
        : API_KEY_DEFAULT_ERROR_REFERENCE;
    return {
      canonicalApiBaseUrl: String(dto?.canonicalApiBaseUrl ?? "").trim(),
      whoamiPath: resolveSafeApiRelativePath(dto?.whoamiPath, API_KEY_DEFAULT_WHOAMI_PATH),
      openApiSpecPath: dto?.openApiSpecPath
        ? resolveSafeApiRelativePath(dto.openApiSpecPath, API_KEY_DEFAULT_OPENAPI_PATH)
        : API_KEY_DEFAULT_OPENAPI_PATH,
      isScopesRestricted,
      totalUnlockedCount: isScopesRestricted
        ? 0
        : typeof dto?.totalUnlockedCount === "number"
          ? Math.max(0, dto.totalUnlockedCount)
          : endpoints.length,
      endpoints,
      errorReference,
    };
  }

  async deletePermanently(id: string, idempotencyKey?: string): Promise<void> {
    await this.api.delete(API_KEYS_ENDPOINTS.DELETE_PERMANENT(id), undefined, {
      idempotencyKey: idempotencyKey?.trim() || crypto.randomUUID(),
    });
  }
}
