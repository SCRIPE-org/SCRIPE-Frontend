import type { ApiKeyLifecycleFields } from "../../domain/entities/ApiKeyLifecycle";

/**
 * Documentation for module export
 */
export interface ApiKeyScopeChangeDto {
  previousScopes: string;
  newScopes: string;
  changedAt: string;
  changedByUserName: string;
}

/**
 * Documentation for module export
 */
export interface ApiKeyDetailDto extends ApiKeyLifecycleFields {
  id: string;
  name: string;
  description?: string;
  prefix: string;
  scopes?: string;
  createdAt: string;
  rateLimitPerMinute?: number | null;
  burstAllowancePercent?: number | null;
  monthlyQuota?: number | null;
  quotaResetDay?: number;
  alertThresholdPercent?: number;
  totalHits?: number | null;
  totalSuccessHits?: number | null;
  totalFailureHits?: number | null;
  lastUsedAt: string | null;
  lastUsedFromIp: string | null;
  ipWhitelist?: string | null;
  allowedOrigins?: string | null;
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
  scopeChanges?: ApiKeyScopeChangeDto[];
}

/**
 * Documentation for module export
 */
export interface ApiKeyStatsDto {
  totalHits?: number | null;
  totalSuccessHits?: number | null;
  totalFailureHits?: number | null;
  blockedHits?: number | null;
  successRatePercent?: number | null;
  avgResponseTimeMs?: number | null;
  lastUsedAt: string | null;
  lastUsedFromIp: string | null;
  currentMonthHits?: number | null;
  monthlyQuota?: number | null;
  monthlyQuotaUsedPercent?: number | null;
  currentMinuteHits?: number | null;
  effectiveRateLimitPerMinute?: number | null;
  rateLimitUsedPercent?: number | null;
}

/**
 * Documentation for module export
 */
export interface ApiKeyChartDataPointDto {
  period: string;
  totalHits: number;
  successHits: number;
  failureHits: number;
  avgResponseTimeMs: number;
}

/**
 * Documentation for module export
 */
export interface ApiKeyActivityEntryDto {
  id: string;
  endpoint: string;
  method: string;
  statusCode: number;
  responseTimeMs: number;
  ipAddress: string | null;
  requestedAt: string;
}
