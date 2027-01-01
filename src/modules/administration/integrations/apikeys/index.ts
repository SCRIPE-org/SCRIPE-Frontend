/**
 * API Keys module — public API exports
 */

// Domain entities
export { ApiKey } from "./src/domain/entities/ApiKey";
export type {
  ApiKeyData,
  CreateApiKeyRequest,
  CreateApiKeyResult,
} from "./src/domain/entities/ApiKey";

// Domain interfaces
export type { IApiKeyRepository } from "./src/domain/interfaces/IApiKeyRepository";
export type { IApiKeyService } from "./src/domain/interfaces/IApiKeyService";

// Views (for TanStack routes)
export { ApiKeysView } from "./src/presentation/views/ApiKeysView";
export { default as ApiKeyDetailView } from "./src/presentation/views/ApiKeyDetailView";
export { default as ApiKeyEditView } from "./src/presentation/views/ApiKeyEditView";
