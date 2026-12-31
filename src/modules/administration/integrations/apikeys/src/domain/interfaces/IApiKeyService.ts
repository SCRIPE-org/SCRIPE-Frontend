import type { ApiKeyLifecycleFields } from "../entities/ApiKeyLifecycle";
import type { CreateApiKeyRequest, CreateApiKeyResult } from "../entities/ApiKey";
import type {
  ApiKeyDashboardSummary,
  ApiKeyDashboardSummaryParams,
  ApiKeyOwnerOption,
} from "../entities/ApiKeyInsights";
import type {
  ApiKeyEnvironment,
  ApiKeyIconColor,
  ApiKeyIconKey,
  ApiKeyUseCase,
} from "../entities/ApiKeyMetadata";

/** Domain-layer projection returned by the API keys list service contract. */
export interface ApiKeyRecord extends ApiKeyLifecycleFields {
  id: string;
  name: string;
  description?: string | null;
  prefix: string;
  scopes?: string | null;
  createdAt: string;
  lastUsedAt?: string | null;
  environment?: ApiKeyEnvironment | string | number | null;
  useCase?: ApiKeyUseCase | string | null;
  iconKey?: ApiKeyIconKey | string | null;
  iconColor?: ApiKeyIconColor | string | null;
  ownerUserId?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  ownerInitials?: string | null;
  notifyOnExpiry?: boolean;
  notifyOnUnusualActivity?: boolean;
}

/**
 * Documentation for module export
 */
export interface IApiKeyService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
  }): Promise<{ items: ApiKeyRecord[]; totalCount: number }>;

  create(request: CreateApiKeyRequest, idempotencyKey?: string): Promise<CreateApiKeyResult>;

  revoke(id: string, idempotencyKey?: string): Promise<void>;

  getDashboardSummary(params?: ApiKeyDashboardSummaryParams): Promise<ApiKeyDashboardSummary>;

  getOwnerOptions(): Promise<ApiKeyOwnerOption[]>;
}
