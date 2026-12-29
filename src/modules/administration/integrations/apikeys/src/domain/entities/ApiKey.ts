/**
 * ApiKey Domain Entity and interfaces.
 *
 * @module apikeys/domain
 */

import { parseUtcDate } from "@core/common/utils";

export interface ApiKeyData {
  id: string;
  name: string;
  prefix: string;
  scopes: string;
  expiresAt: string | null | undefined;
  revokedAt: string | null | undefined;
  isActive: boolean | undefined;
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
  get scopes(): string {
    return this.data.scopes;
  }
  get expiresAt(): string | null | undefined {
    return this.data.expiresAt;
  }
  get revokedAt(): string | null | undefined {
    return this.data.revokedAt;
  }
  get isActive(): boolean | undefined {
    return this.data.isActive;
  }
  get createdAt(): string | undefined {
    return this.data.createdAt;
  }

  // Computed properties
  get isExpired(): boolean {
    if (!this.data.expiresAt) return false;
    const expiry = parseUtcDate(this.data.expiresAt);
    return expiry !== null && expiry.getTime() < Date.now();
  }

  get isRevoked(): boolean {
    return parseUtcDate(this.data.revokedAt) !== null;
  }

  get status(): "active" | "revoked" | "expired" | "unknown" {
    if (this.isRevoked) return "revoked";
    if (this.revokedAt !== null || (this.expiresAt !== null && !parseUtcDate(this.expiresAt)))
      return "unknown";
    if (this.isExpired) return "expired";
    return this.isActive === true ? "active" : "unknown";
  }

  get scopesList(): string[] {
    return [
      ...new Set(
        this.data.scopes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ];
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
