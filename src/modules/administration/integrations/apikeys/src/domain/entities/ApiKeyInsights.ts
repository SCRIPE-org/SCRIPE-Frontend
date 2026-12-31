/**
 * Domain models for API Key Dashboard Summary and per-key Insights endpoints.
 *
 * Strictly zero secrets, zero raw GUIDs, and zero raw audit JSON payloads.
 */

import type {
  ApiKeyEnvironment,
  ApiKeyIconColor,
  ApiKeyIconKey,
  ApiKeyUseCase,
} from "./ApiKeyMetadata";
import type { ApiKeySecurityPosture } from "./ApiKeySecurityPosture";

export interface ApiKeyPrincipalSummary {
  /** Encrypted user identifier — never a raw database GUID. */
  readonly userId: string;
  readonly displayName: string;
  /** Suppressed by backend and frontend when email is FLS-restricted. */
  readonly email?: string | null;
  readonly initials: string;
}

export interface ApiKeyDailyTrendPoint {
  readonly date: string;
  readonly requests: number;
  readonly success: number;
  readonly errors: number;
  readonly avgLatencyMs: number;
}

export interface ApiKeyTopUsageItem {
  readonly id: string;
  readonly name: string;
  readonly prefix: string;
  readonly environment: ApiKeyEnvironment;
  readonly useCase?: ApiKeyUseCase;
  readonly iconKey?: ApiKeyIconKey;
  readonly iconColor?: ApiKeyIconColor;
  readonly requestsInPeriod: number;
  readonly sharePct: number;
  readonly isNearLimit: boolean;
  readonly quotaUsedPercent: number;
}

export interface ApiKeyPeriodUsageItem {
  readonly keyId: string;
  readonly requestsInPeriod: number;
  readonly currentCycleHits: number;
  readonly monthlyQuota: number | null;
  readonly quotaUsedPercent: number;
  readonly alertThresholdPercent: number;
  readonly isNearLimit: boolean;
}

export interface ApiKeyDashboardSummary {
  readonly days: number;
  readonly totalKeys: number;
  readonly activeKeys: number;
  readonly activeSharePct: number;
  readonly nearLimitCount: number;
  readonly expiredKeys: number;
  readonly revokedKeys: number;
  readonly totalRequestsPeriod: number;
  readonly previousPeriodRequests: number;
  /** Null when previous period had 0 requests (prevents fake +100% or Infinity deltas). */
  readonly deltaPct: number | null;
  readonly dailyTrend: ApiKeyDailyTrendPoint[];
  readonly topKeys: ApiKeyTopUsageItem[];
  readonly perKeyUsage: ApiKeyPeriodUsageItem[];
  readonly nearLimitKeyIds: string[];
}

export interface ApiKeyRecentActivityItem {
  readonly id: string;
  readonly endpoint: string;
  readonly method: string;
  readonly statusCode: number;
  readonly responseTimeMs: number;
  readonly ipAddress: string | null;
  readonly requestedAt: string;
}

export interface ApiKeyAuditTimelineItem {
  readonly encryptedEventId: string;
  readonly occurredAtUtc: string;
  readonly action: string;
  readonly actorDisplayName: string;
  readonly summary: string;
  readonly changedFieldNames: string[];
}

export interface ApiKeyInsights {
  readonly keyId: string;
  readonly days: number;
  readonly totalRequests: number;
  readonly previousPeriodRequests: number;
  readonly deltaPct: number | null;
  readonly successRatePct: number | null;
  readonly errorRatePct: number | null;
  readonly blockedHits: number;
  readonly avgLatencyMs: number | null;
  readonly monthlyQuota: number | null;
  readonly currentMonthHits: number;
  readonly quotaUsedPercent: number | null;
  readonly quotaResetDay: number | null;
  readonly cycleStartUtc: string | null;
  readonly cycleEndUtc: string | null;
  readonly dailyVolume: ApiKeyDailyTrendPoint[];
  readonly recentActivity: ApiKeyRecentActivityItem[];
  readonly auditTimeline: ApiKeyAuditTimelineItem[];
  readonly owner: ApiKeyPrincipalSummary | null;
  readonly creator: ApiKeyPrincipalSummary | null;
  readonly securityPosture: ApiKeySecurityPosture;
}

export interface ApiKeyDashboardSummaryParams {
  readonly days?: number;
  readonly environment?: ApiKeyEnvironment;
}

export interface ApiKeyInsightsParams {
  readonly days?: number;
}

export interface ApiKeyOwnerOption {
  readonly userId: string;
  readonly displayName: string;
  readonly email?: string | null;
  readonly initials: string;
}
