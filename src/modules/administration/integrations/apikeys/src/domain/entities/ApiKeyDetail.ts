import { apiKeyStatus, type ApiKeyLifecycleFields } from "./ApiKeyLifecycle";
import type {
  ApiKeyEnvironment,
  ApiKeyIconColor,
  ApiKeyIconKey,
  ApiKeyUseCase,
} from "./ApiKeyMetadata";

/**
 * Documentation for module export
 */
export interface ApiKeyScopeChangeData {
  previousScopes: string;
  newScopes: string;
  changedAt: string;
  changedByUserName: string;
}

/**
 * Documentation for module export
 */
export interface ApiKeyDetailData extends ApiKeyLifecycleFields {
  id: string;
  name: string;
  description?: string;
  prefix: string;
  scopes?: string;
  createdAt: string;
  // Rate Limiting
  rateLimitPerMinute?: number | null;
  burstAllowancePercent?: number | null;
  // Quota
  monthlyQuota?: number | null;
  quotaResetDay?: number;
  alertThresholdPercent?: number;
  // Usage
  totalHits?: number | null;
  totalSuccessHits?: number | null;
  totalFailureHits?: number | null;
  lastUsedAt: string | null;
  lastUsedFromIp: string | null;
  // Security
  ipWhitelist?: string | null;
  allowedOrigins?: string | null;
  // Flagship identity & governance metadata
  environment?: ApiKeyEnvironment;
  useCase?: ApiKeyUseCase | null;
  iconKey?: ApiKeyIconKey | null;
  iconColor?: ApiKeyIconColor | null;
  ownerUserId?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  ownerInitials?: string | null;
  notifyOnExpiry?: boolean;
  notifyOnUnusualActivity?: boolean;
  // Audit
  scopeChanges?: ApiKeyScopeChangeData[];
}

/**
 * Documentation for module export
 */
export class ApiKeyDetail {
  constructor(private readonly data: ApiKeyDetailData) {}

  get id() {
    return this.data.id;
  }
  get name() {
    return this.data.name;
  }
  get description() {
    return this.data.description;
  }
  get prefix() {
    return this.data.prefix;
  }
  get scopes() {
    return this.data.scopes;
  }
  get expiresAt() {
    return this.data.expiresAt;
  }
  get revokedAt() {
    return this.data.revokedAt;
  }
  get isActive() {
    return this.data.isActive;
  }
  get createdAt() {
    return this.data.createdAt;
  }
  get rateLimitPerMinute() {
    return this.data.rateLimitPerMinute;
  }
  get burstAllowancePercent() {
    return this.data.burstAllowancePercent;
  }
  get monthlyQuota() {
    return this.data.monthlyQuota;
  }
  get quotaResetDay() {
    return this.data.quotaResetDay;
  }
  get alertThresholdPercent() {
    return this.data.alertThresholdPercent;
  }
  get totalHits() {
    return this.data.totalHits;
  }
  get totalSuccessHits() {
    return this.data.totalSuccessHits;
  }
  get totalFailureHits() {
    return this.data.totalFailureHits;
  }
  get lastUsedAt() {
    return this.data.lastUsedAt;
  }
  get lastUsedFromIp() {
    return this.data.lastUsedFromIp;
  }
  get ipWhitelist() {
    return this.data.ipWhitelist;
  }
  get allowedOrigins() {
    return this.data.allowedOrigins;
  }
  get environment() {
    return this.data.environment;
  }
  get useCase() {
    return this.data.useCase;
  }
  get iconKey() {
    return this.data.iconKey;
  }
  get iconColor() {
    return this.data.iconColor;
  }
  get ownerUserId() {
    return this.data.ownerUserId;
  }
  get ownerName() {
    return this.data.ownerName;
  }
  get ownerEmail() {
    return this.data.ownerEmail;
  }
  get ownerInitials() {
    return this.data.ownerInitials;
  }
  get notifyOnExpiry() {
    return this.data.notifyOnExpiry;
  }
  get notifyOnUnusualActivity() {
    return this.data.notifyOnUnusualActivity;
  }
  get scopeChanges() {
    return this.data.scopeChanges;
  }

  get scopesList(): string[] {
    return this.data.scopes
      ? this.data.scopes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  }

  get isExpired(): boolean {
    return this.status === "expired";
  }
  get isRevoked(): boolean {
    return this.status === "revoked";
  }
  get status() {
    return apiKeyStatus(this.data);
  }

  get successRate(): number | null {
    if (this.data.totalHits == null || this.data.totalSuccessHits == null) return null;
    if (this.data.totalHits === 0) return 0;
    return Math.round((this.data.totalSuccessHits / this.data.totalHits) * 100 * 10) / 10;
  }

  get ipWhitelistArray(): string[] {
    return this.data.ipWhitelist
      ? this.data.ipWhitelist
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  }

  get allowedOriginsArray(): string[] {
    return this.data.allowedOrigins
      ? this.data.allowedOrigins
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  }

  copyWith(updates: Partial<ApiKeyDetailData>): ApiKeyDetail {
    return new ApiKeyDetail({ ...this.data, ...updates });
  }
}

/**
 * Documentation for module export
 */
export interface UpdateApiKeyDetailRequest {
  name?: string;
  description?: string;
  scopes?: string;
  useCase?: ApiKeyUseCase | "" | null;
  iconKey?: ApiKeyIconKey | "" | null;
  iconColor?: ApiKeyIconColor | "" | null;
  rateLimitPerMinute?: number | null;
  burstAllowancePercent?: number | null;
  monthlyQuota?: number | null;
  quotaResetDay?: number;
  alertThresholdPercent?: number;
  ipWhitelist?: string | null;
  allowedOrigins?: string | null;
  ownerUserId?: string | null;
  notifyOnExpiry?: boolean;
  notifyOnUnusualActivity?: boolean;
  expiresAt?: string | null;
  clearExpiration?: boolean;
}
