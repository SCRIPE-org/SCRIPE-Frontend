import type { ApiKeyLifecycleFields } from "../../domain/entities/ApiKeyLifecycle";

/**
 * Documentation for module export
 */
export interface ApiKeyDto extends ApiKeyLifecycleFields {
  id: string;
  name: string;
  description?: string | null;
  prefix: string;
  scopes?: string | null;
  createdAt: string;
  lastUsedAt?: string | null;
  environment?: string | number | null;
  useCase?: string | null;
  iconKey?: string | null;
  iconColor?: string | null;
  ownerUserId?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  ownerInitials?: string | null;
  notifyOnExpiry?: boolean;
  notifyOnUnusualActivity?: boolean;
}
