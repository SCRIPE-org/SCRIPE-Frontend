/**
 * ApiKey Domain Entity and interfaces.
 *
 * @module apikeys/domain
 */

import { apiKeyStatus, type ApiKeyLifecycleFields } from "./ApiKeyLifecycle";
import type {
  ApiKeyEnvironment,
  ApiKeyIconColor,
  ApiKeyIconKey,
  ApiKeyUseCase,
} from "./ApiKeyMetadata";

/** Match grants case-insensitively, retaining the first spelling for display and edits. */
export function indexApiKeyScopes(codes: readonly string[]) {
  const index = new Map<string, string>();
  for (const value of codes) {
    const code = value.trim();
    const key = code.toLowerCase();
    if (code && !index.has(key)) index.set(key, code);
  }
  return index;
}

export interface ApiKeyData extends ApiKeyLifecycleFields {
  id: string;
  name: string;
  description?: string;
  prefix: string;
  scopes?: string;
  createdAt: string | undefined;
  lastUsedAt?: string | null;
  environment?: ApiKeyEnvironment;
  useCase?: ApiKeyUseCase;
  iconKey?: ApiKeyIconKey;
  iconColor?: ApiKeyIconColor;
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
export class ApiKey {
  constructor(private readonly data: ApiKeyData) {}

  get id(): string {
    return this.data.id;
  }
  get name(): string {
    return this.data.name;
  }
  get description(): string | undefined {
    return this.data.description;
  }
  get prefix(): string {
    return this.data.prefix;
  }
  get scopes(): string | undefined {
    return this.data.scopes;
  }
  get expiresAt(): string | null | undefined {
    return this.data.expiresAt;
  }
  get revokedAt(): string | null | undefined {
    return this.data.revokedAt;
  }
  get isActive(): boolean | null | undefined {
    return this.data.isActive;
  }
  get createdAt(): string | undefined {
    return this.data.createdAt;
  }
  get lastUsedAt(): string | null | undefined {
    return this.data.lastUsedAt;
  }
  get environment(): ApiKeyEnvironment | undefined {
    return this.data.environment;
  }
  get useCase(): ApiKeyUseCase | undefined {
    return this.data.useCase;
  }
  get iconKey(): ApiKeyIconKey | undefined {
    return this.data.iconKey;
  }
  get iconColor(): ApiKeyIconColor | undefined {
    return this.data.iconColor;
  }
  get ownerUserId(): string | null | undefined {
    return this.data.ownerUserId;
  }
  get ownerName(): string | null | undefined {
    return this.data.ownerName;
  }
  get ownerEmail(): string | null | undefined {
    return this.data.ownerEmail;
  }
  get ownerInitials(): string | null | undefined {
    return this.data.ownerInitials;
  }
  get notifyOnExpiry(): boolean | undefined {
    return this.data.notifyOnExpiry;
  }
  get notifyOnUnusualActivity(): boolean | undefined {
    return this.data.notifyOnUnusualActivity;
  }

  // Computed properties aligned with apiKeyStatus so omitted/unknown lifecycle fields stay false.
  get isExpired(): boolean {
    return this.status === "expired";
  }

  get isRevoked(): boolean {
    return this.status === "revoked";
  }

  get status() {
    return apiKeyStatus(this.data);
  }

  get scopesList(): string[] | undefined {
    if (this.data.scopes === undefined) return undefined;
    return [...indexApiKeyScopes(this.data.scopes.split(",")).values()];
  }

  copyWith(updates: Partial<ApiKeyData>): ApiKey {
    return new ApiKey({
      ...this.data,
      ...updates,
    });
  }
}

/**
 * Documentation for module export
 */
export interface CreateApiKeyRequest {
  name: string;
  scopes: string;
  expiryDays: number | null;
  description?: string;
  environment?: ApiKeyEnvironment;
  useCase?: ApiKeyUseCase | null;
  iconKey?: ApiKeyIconKey | null;
  iconColor?: ApiKeyIconColor | null;
  rateLimitPerMinute?: number | null;
  monthlyQuota?: number | null;
  ipWhitelist?: string;
  allowedOrigins?: string | null;
  ownerUserId?: string | null;
  notifyOnExpiry?: boolean;
  notifyOnUnusualActivity?: boolean;
}

/**
 * Documentation for module export
 */
export interface CreateApiKeyResult {
  plainTextKey: string;
  id: string;
}
