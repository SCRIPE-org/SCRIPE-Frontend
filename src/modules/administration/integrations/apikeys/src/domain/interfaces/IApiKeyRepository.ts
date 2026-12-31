import type { ApiKey, CreateApiKeyRequest, CreateApiKeyResult } from "../entities/ApiKey";
import type {
  ApiKeyDashboardSummary,
  ApiKeyDashboardSummaryParams,
} from "../entities/ApiKeyInsights";

/**
 * Documentation for module export
 */
export interface IApiKeyRepository {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
  }): Promise<{ items: ApiKey[]; totalCount: number }>;

  create(request: CreateApiKeyRequest, idempotencyKey?: string): Promise<CreateApiKeyResult>;

  revoke(id: string, idempotencyKey?: string): Promise<void>;

  getDashboardSummary(params?: ApiKeyDashboardSummaryParams): Promise<ApiKeyDashboardSummary>;
}
