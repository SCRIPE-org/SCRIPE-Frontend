import type { ApiKeyLifecycleFields } from "../../domain/entities/ApiKeyLifecycle";

/**
 * Documentation for module export
 */
export interface ApiKeyDto extends ApiKeyLifecycleFields {
  id: string;
  name: string;
  prefix: string;
  scopes?: string | null;
  createdAt: string;
}
