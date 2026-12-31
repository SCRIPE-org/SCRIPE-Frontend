import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type { IApiKeyService } from "../../domain/interfaces/IApiKeyService";
import type { ApiKeyDto } from "../models/ApiKeyDto";
import type { ApiKeyDashboardSummaryDto, ApiKeyOwnerOptionDto } from "../models/ApiKeyInsightsDto";
import type { CreateApiKeyRequest, CreateApiKeyResult } from "../../domain/entities/ApiKey";
import type {
  ApiKeyDashboardSummary,
  ApiKeyDashboardSummaryParams,
  ApiKeyOwnerOption,
} from "../../domain/entities/ApiKeyInsights";
import { ApiKeyInsightsMapper } from "../mappers/ApiKeyInsightsMapper";
import { API_KEYS_ENDPOINTS } from "./apikeys.endpoints";

function clampDays(days?: number): number {
  if (typeof days !== "number" || !Number.isFinite(days)) return 30;
  return Math.min(90, Math.max(1, Math.round(days)));
}

/**
 * Documentation for module export
 */
export class ApiKeyService implements IApiKeyService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
  }): Promise<{ items: ApiKeyDto[]; totalCount: number }> {
    const url = buildUrl(
      API_KEYS_ENDPOINTS.LIST,
      params as unknown as Record<string, string | number | boolean | null | undefined>,
    );
    return this.api.get(url);
  }

  async create(request: CreateApiKeyRequest, idempotencyKey?: string): Promise<CreateApiKeyResult> {
    return this.api.post(API_KEYS_ENDPOINTS.CREATE, request, undefined, {
      idempotencyKey: idempotencyKey?.trim() || crypto.randomUUID(),
    });
  }

  async revoke(id: string, idempotencyKey?: string): Promise<void> {
    await this.api.delete(API_KEYS_ENDPOINTS.REVOKE(id), undefined, {
      idempotencyKey: idempotencyKey?.trim() || crypto.randomUUID(),
    });
  }

  async getDashboardSummary(
    params?: ApiKeyDashboardSummaryParams,
  ): Promise<ApiKeyDashboardSummary> {
    const url = buildUrl(API_KEYS_ENDPOINTS.DASHBOARD_SUMMARY, {
      days: clampDays(params?.days),
      environment: params?.environment,
    });
    const dto = await this.api.get<ApiKeyDashboardSummaryDto>(url);
    return ApiKeyInsightsMapper.toDashboardSummary(dto);
  }

  async getOwnerOptions(): Promise<ApiKeyOwnerOption[]> {
    const dtos = await this.api.get<ApiKeyOwnerOptionDto[]>(API_KEYS_ENDPOINTS.OWNER_OPTIONS);
    return ApiKeyInsightsMapper.toOwnerOptions(dtos);
  }
}
