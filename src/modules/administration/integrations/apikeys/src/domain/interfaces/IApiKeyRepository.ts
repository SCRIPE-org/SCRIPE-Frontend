import type { ApiKey, CreateApiKeyRequest, CreateApiKeyResult } from "../entities/ApiKey";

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
}
