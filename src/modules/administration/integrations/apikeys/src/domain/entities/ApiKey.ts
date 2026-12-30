/**
 * ApiKey Domain Entity and interfaces.
 *
 * @module apikeys/domain
 */

import { apiKeyStatus, type ApiKeyLifecycleFields } from "./ApiKeyLifecycle";
import { parseUtcDate } from "@core/common/utils";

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
  prefix: string;
  scopes?: string;
  createdAt: string | undefined;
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

  // Computed properties
  get isExpired(): boolean {
    if (!this.data.expiresAt) return false;
    const expiry = parseUtcDate(this.data.expiresAt);
    return expiry !== null && expiry.getTime() <= Date.now();
  }

  get isRevoked(): boolean {
    return parseUtcDate(this.data.revokedAt) !== null;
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
  rateLimitPerMinute?: number | null;
  monthlyQuota?: number | null;
  ipWhitelist?: string;
}

/**
 * Documentation for module export
 */
export interface CreateApiKeyResult {
  plainTextKey: string;
  id: string;
}
