/**
 * Wire DTOs for API Key Dashboard Summary and per-key Insights endpoints.
 *
 * Matches locked backend contracts (`connect-flagship-architecture-contract.md` §4.2–4.3).
 */

export interface ApiKeyPrincipalSummaryDto {
  userId?: string | null;
  displayName?: string | null;
  email?: string | null;
  initials?: string | null;
}

export interface ApiKeyOwnerOptionDto {
  userId?: string | null;
  displayName?: string | null;
  initials?: string | null;
}

export interface ApiKeyDailyTrendPointDto {
  date?: string | null;
  requests?: number | null;
  success?: number | null;
  errors?: number | null;
  avgLatencyMs?: number | null;
}

export interface ApiKeyTopUsageItemDto {
  id?: string | null;
  name?: string | null;
  prefix?: string | null;
  environment?: string | number | null;
  useCase?: string | null;
  iconKey?: string | null;
  iconColor?: string | null;
  requestsInPeriod?: number | null;
  sharePct?: number | null;
  isNearLimit?: boolean | null;
  quotaUsedPercent?: number | null;
}

export interface ApiKeyPeriodUsageItemDto {
  keyId?: string | null;
  requestsInPeriod?: number | null;
  currentCycleHits?: number | null;
  monthlyQuota?: number | null;
  quotaUsedPercent?: number | null;
  alertThresholdPercent?: number | null;
  isNearLimit?: boolean | null;
}

export interface ApiKeyDashboardSummaryDto {
  days?: number | null;
  totalKeys?: number | null;
  activeKeys?: number | null;
  activeSharePct?: number | null;
  nearLimitCount?: number | null;
  expiredKeys?: number | null;
  revokedKeys?: number | null;
  totalRequestsPeriod?: number | null;
  previousPeriodRequests?: number | null;
  deltaPct?: number | null;
  dailyTrend?: ApiKeyDailyTrendPointDto[] | null;
  topKeys?: ApiKeyTopUsageItemDto[] | null;
  perKeyUsage?: ApiKeyPeriodUsageItemDto[] | null;
  nearLimitKeyIds?: string[] | null;
}

export interface ApiKeyRecentActivityItemDto {
  id?: string | null;
  endpoint?: string | null;
  method?: string | null;
  statusCode?: number | null;
  responseTimeMs?: number | null;
  ipAddress?: string | null;
  requestedAt?: string | null;
}

export interface ApiKeyAuditTimelineItemDto {
  encryptedEventId?: string | null;
  occurredAtUtc?: string | null;
  action?: string | null;
  actorDisplayName?: string | null;
  summary?: string | null;
  changedFieldNames?: string[] | null;
}

export interface ApiKeySecurityPostureCheckDto {
  id?: string | null;
  status?: string | null;
  earnedPoints?: number | null;
  weight?: number | null;
  detailValue?: string | number | null;
}

export interface ApiKeySecurityPostureRecommendationDto {
  code?: string | null;
  severity?: string | null;
  actionTarget?: string | null;
}

export interface ApiKeySecurityPostureDto {
  score?: number | null;
  maxScore?: number | null;
  grade?: string | null;
  checks?: ApiKeySecurityPostureCheckDto[] | null;
  recommendations?: ApiKeySecurityPostureRecommendationDto[] | null;
}

export interface ApiKeyInsightsDto {
  keyId?: string | null;
  days?: number | null;
  totalRequests?: number | null;
  previousPeriodRequests?: number | null;
  deltaPct?: number | null;
  successRatePct?: number | null;
  errorRatePct?: number | null;
  blockedHits?: number | null;
  avgLatencyMs?: number | null;
  monthlyQuota?: number | null;
  currentMonthHits?: number | null;
  quotaUsedPercent?: number | null;
  quotaResetDay?: number | null;
  cycleStartUtc?: string | null;
  cycleEndUtc?: string | null;
  dailyVolume?: ApiKeyDailyTrendPointDto[] | null;
  recentActivity?: ApiKeyRecentActivityItemDto[] | null;
  auditTimeline?: ApiKeyAuditTimelineItemDto[] | null;
  owner?: ApiKeyPrincipalSummaryDto | null;
  creator?: ApiKeyPrincipalSummaryDto | null;
  securityPosture?: ApiKeySecurityPostureDto | null;
}
