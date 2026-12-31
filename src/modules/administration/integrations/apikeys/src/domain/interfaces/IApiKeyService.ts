import type { ApiKeyLifecycleFields } from "../entities/ApiKeyLifecycle";
import type { CreateApiKeyRequest, CreateApiKeyResult } from "../entities/ApiKey";

/** Domain-layer projection returned by the API keys list service contract. */
export interface ApiKeyRecord extends ApiKeyLifecycleFields {
  id: string;
  name: string;
  prefix: string;
  scopes?: string | null;
  createdAt: string;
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
}
