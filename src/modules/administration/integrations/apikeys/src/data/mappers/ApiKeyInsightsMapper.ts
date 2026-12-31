/**
 * Safe normalization mappers for API Key Dashboard Summary and per-key Insights DTOs.
 *
 * Enforces closed allowlists for metadata, drops non-finite metrics and fake deltas,
 * and projects strictly redacted AuditTimeline fields (never forwarding raw JSON blobs).
 */

import {
  isApiKeyEnvironment,
  isApiKeyIconColor,
  isApiKeyIconKey,
  isApiKeyUseCase,
  resolveApiKeyOwnerInitials,
  type ApiKeyEnvironment,
  type ApiKeyIconColor,
  type ApiKeyIconKey,
  type ApiKeyUseCase,
} from "../../domain/entities/ApiKeyMetadata";
import {
  resolveSecurityPostureGrade,
  type ApiKeySecurityPosture,
  type ApiKeySecurityPostureCheck,
  type ApiKeySecurityPostureRecommendation,
  type SecurityPostureActionTarget,
  type SecurityPostureCheckId,
  type SecurityPostureGrade,
  type SecurityPostureRecommendationCode,
  type SecurityPostureSeverity,
  type SecurityPostureStatus,
} from "../../domain/entities/ApiKeySecurityPosture";
import type {
  ApiKeyAuditTimelineItem,
  ApiKeyDailyTrendPoint,
  ApiKeyDashboardSummary,
  ApiKeyInsights,
  ApiKeyOwnerOption,
  ApiKeyPeriodUsageItem,
  ApiKeyPrincipalSummary,
  ApiKeyRecentActivityItem,
  ApiKeyTopUsageItem,
} from "../../domain/entities/ApiKeyInsights";
import type {
  ApiKeyAuditTimelineItemDto,
  ApiKeyDailyTrendPointDto,
  ApiKeyDashboardSummaryDto,
  ApiKeyInsightsDto,
  ApiKeyOwnerOptionDto,
  ApiKeyPeriodUsageItemDto,
  ApiKeyPrincipalSummaryDto,
  ApiKeyRecentActivityItemDto,
  ApiKeySecurityPostureCheckDto,
  ApiKeySecurityPostureDto,
  ApiKeySecurityPostureRecommendationDto,
  ApiKeyTopUsageItemDto,
} from "../models/ApiKeyInsightsDto";

const CHECK_IDS: ReadonlySet<string> = new Set<SecurityPostureCheckId>([
  "active_lifecycle",
  "expiration_bounded",
  "ip_allowlist",
  "least_privilege_scopes",
  "rate_limit_configured",
  "monthly_quota_configured",
  "rotation_freshness",
  "allowed_origins",
]);

const CHECK_STATUSES: ReadonlySet<string> = new Set<SecurityPostureStatus>([
  "pass",
  "warn",
  "fail",
  "info",
  "restricted",
]);

const GRADES: ReadonlySet<string> = new Set<SecurityPostureGrade>([
  "strong",
  "good",
  "fair",
  "weak",
]);

const SEVERITIES: ReadonlySet<string> = new Set<SecurityPostureSeverity>(["high", "medium", "low"]);

const ACTION_TARGETS: ReadonlySet<string> = new Set<SecurityPostureActionTarget>([
  "lifecycle",
  "expiration",
  "ip_allowlist",
  "scopes",
  "limits",
  "allowed_origins",
]);

const RECOMMENDATION_CODES: ReadonlySet<string> = new Set<SecurityPostureRecommendationCode>([
  "KEY_INACTIVE",
  "SET_EXPIRATION",
  "EXPIRING_SOON",
  "ADD_IP_ALLOWLIST",
  "TIGHTEN_SCOPES",
  "SET_RATE_LIMIT",
  "SET_MONTHLY_QUOTA",
  "ROTATE_KEY",
  "SET_ALLOWED_ORIGINS",
]);

const REDACTED_AUDIT_FIELDS: ReadonlySet<string> = new Set([
  "keyhash",
  "key_hash",
  "secret",
  "previoussecret",
  "ipwhitelist",
  "ip_whitelist",
  "allowedorigins",
  "allowed_origins",
  "owner_email",
  "prefix",
]);

export function mapApiKeyEnvironment(value: unknown): ApiKeyEnvironment | undefined {
  if (isApiKeyEnvironment(value)) return value;
  if (value === 0) return "Production";
  if (value === 1) return "Staging";
  if (value === 2) return "Development";
  return undefined;
}

export function mapApiKeyUseCase(value: unknown): ApiKeyUseCase | undefined {
  return isApiKeyUseCase(value) ? value : undefined;
}

export function mapApiKeyIconKey(value: unknown): ApiKeyIconKey | undefined {
  return isApiKeyIconKey(value) ? value : undefined;
}

export function mapApiKeyIconColor(value: unknown): ApiKeyIconColor | undefined {
  return isApiKeyIconColor(value) ? value : undefined;
}

function nonNegativeNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function nonNegativeInt(value: unknown): number | null {
  const num = nonNegativeNumber(value);
  return num !== null && Number.isSafeInteger(num) ? num : null;
}

function signedFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function mapPercentage(value: unknown): number | null {
  const num = nonNegativeNumber(value);
  return num !== null && num <= 100 ? num : null;
}

function mapPrincipal(
  dto: ApiKeyPrincipalSummaryDto | null | undefined,
): ApiKeyPrincipalSummary | null {
  if (!dto || typeof dto.userId !== "string" || !dto.userId.trim()) return null;
  const displayName = typeof dto.displayName === "string" ? dto.displayName.trim() : "";
  const initials =
    typeof dto.initials === "string" && dto.initials.trim()
      ? dto.initials.trim().slice(0, 3).toUpperCase()
      : resolveApiKeyOwnerInitials(displayName);
  return {
    userId: dto.userId.trim(),
    displayName,
    email: typeof dto.email === "string" && dto.email.trim() ? dto.email.trim() : null,
    initials,
  };
}

function mapDailyPoint(dto: ApiKeyDailyTrendPointDto): ApiKeyDailyTrendPoint {
  return {
    date: typeof dto.date === "string" ? dto.date : "",
    requests: nonNegativeInt(dto.requests) ?? 0,
    success: nonNegativeInt(dto.success) ?? 0,
    errors: nonNegativeInt(dto.errors) ?? 0,
    avgLatencyMs: nonNegativeNumber(dto.avgLatencyMs) ?? 0,
  };
}

function mapTopUsage(dto: ApiKeyTopUsageItemDto): ApiKeyTopUsageItem {
  return {
    id: typeof dto.id === "string" ? dto.id : "",
    name: typeof dto.name === "string" ? dto.name : "",
    prefix: typeof dto.prefix === "string" ? dto.prefix : "",
    environment: mapApiKeyEnvironment(dto.environment) ?? "Production",
    useCase: mapApiKeyUseCase(dto.useCase),
    iconKey: mapApiKeyIconKey(dto.iconKey),
    iconColor: mapApiKeyIconColor(dto.iconColor),
    requestsInPeriod: nonNegativeInt(dto.requestsInPeriod) ?? 0,
    sharePct: mapPercentage(dto.sharePct) ?? 0,
    isNearLimit: dto.isNearLimit === true,
    quotaUsedPercent: nonNegativeNumber(dto.quotaUsedPercent) ?? 0,
  };
}

function mapPeriodUsage(dto: ApiKeyPeriodUsageItemDto): ApiKeyPeriodUsageItem {
  return {
    keyId: typeof dto.keyId === "string" ? dto.keyId : "",
    requestsInPeriod: nonNegativeInt(dto.requestsInPeriod) ?? 0,
    currentCycleHits: nonNegativeInt(dto.currentCycleHits) ?? 0,
    monthlyQuota: dto.monthlyQuota === null ? null : (nonNegativeInt(dto.monthlyQuota) ?? null),
    quotaUsedPercent: nonNegativeNumber(dto.quotaUsedPercent) ?? 0,
    alertThresholdPercent: mapPercentage(dto.alertThresholdPercent) ?? 80,
    isNearLimit: dto.isNearLimit === true,
  };
}

function mapRecentActivity(dto: ApiKeyRecentActivityItemDto): ApiKeyRecentActivityItem {
  return {
    id: typeof dto.id === "string" ? dto.id : "",
    endpoint: typeof dto.endpoint === "string" ? dto.endpoint : "",
    method: typeof dto.method === "string" ? dto.method : "",
    statusCode: nonNegativeInt(dto.statusCode) ?? 0,
    responseTimeMs: nonNegativeNumber(dto.responseTimeMs) ?? 0,
    ipAddress: typeof dto.ipAddress === "string" && dto.ipAddress.trim() ? dto.ipAddress : null,
    requestedAt: typeof dto.requestedAt === "string" ? dto.requestedAt : "",
  };
}

function mapAuditItem(dto: ApiKeyAuditTimelineItemDto): ApiKeyAuditTimelineItem {
  const changedFieldNames = Array.isArray(dto.changedFieldNames)
    ? dto.changedFieldNames
        .filter((name): name is string => typeof name === "string" && name.trim().length > 0)
        .filter((name) => !REDACTED_AUDIT_FIELDS.has(name.trim().toLowerCase()))
    : [];
  // Explicitly pick allowlisted safe fields only so raw audit blobs can never pass through.
  return {
    encryptedEventId: typeof dto.encryptedEventId === "string" ? dto.encryptedEventId : "",
    occurredAtUtc: typeof dto.occurredAtUtc === "string" ? dto.occurredAtUtc : "",
    action: typeof dto.action === "string" ? dto.action : "",
    actorDisplayName: typeof dto.actorDisplayName === "string" ? dto.actorDisplayName : "",
    summary: typeof dto.summary === "string" ? dto.summary : "",
    changedFieldNames,
  };
}

function mapPostureCheck(dto: ApiKeySecurityPostureCheckDto): ApiKeySecurityPostureCheck | null {
  if (typeof dto.id !== "string" || !CHECK_IDS.has(dto.id)) return null;
  if (typeof dto.status !== "string" || !CHECK_STATUSES.has(dto.status)) return null;
  const status = dto.status as SecurityPostureStatus;
  if (status === "restricted") {
    // Defense-in-depth: never preserve points or detail hints on FLS-restricted checks.
    return {
      id: dto.id as SecurityPostureCheckId,
      status: "restricted",
      earnedPoints: 0,
      weight: 0,
      detailValue: null,
    };
  }
  return {
    id: dto.id as SecurityPostureCheckId,
    status,
    earnedPoints: nonNegativeInt(dto.earnedPoints) ?? 0,
    weight: nonNegativeInt(dto.weight) ?? 0,
    detailValue:
      typeof dto.detailValue === "string" || typeof dto.detailValue === "number"
        ? dto.detailValue
        : null,
  };
}

function mapRecommendation(
  dto: ApiKeySecurityPostureRecommendationDto,
): ApiKeySecurityPostureRecommendation | null {
  if (typeof dto.code !== "string" || !RECOMMENDATION_CODES.has(dto.code)) return null;
  const severity =
    typeof dto.severity === "string" && SEVERITIES.has(dto.severity)
      ? (dto.severity as SecurityPostureSeverity)
      : "low";
  const actionTarget =
    typeof dto.actionTarget === "string" && ACTION_TARGETS.has(dto.actionTarget)
      ? (dto.actionTarget as SecurityPostureActionTarget)
      : "lifecycle";
  return {
    code: dto.code as SecurityPostureRecommendationCode,
    severity,
    actionTarget,
  };
}

function mapSecurityPosture(
  dto: ApiKeySecurityPostureDto | null | undefined,
): ApiKeySecurityPosture {
  const checks = Array.isArray(dto?.checks)
    ? dto.checks
        .map(mapPostureCheck)
        .filter((item): item is ApiKeySecurityPostureCheck => item !== null)
    : [];
  const recommendations = Array.isArray(dto?.recommendations)
    ? dto.recommendations
        .map(mapRecommendation)
        .filter((item): item is ApiKeySecurityPostureRecommendation => item !== null)
    : [];
  const scoreFromChecks = checks.reduce((sum, check) => sum + check.earnedPoints, 0);
  const maxFromChecks = checks.reduce((sum, check) => sum + check.weight, 0);
  const score = checks.length > 0 ? scoreFromChecks : (nonNegativeInt(dto?.score) ?? 0);
  const maxScore = checks.length > 0 ? maxFromChecks : (nonNegativeInt(dto?.maxScore) ?? 0);
  const grade =
    typeof dto?.grade === "string" && GRADES.has(dto.grade)
      ? (dto.grade as SecurityPostureGrade)
      : resolveSecurityPostureGrade(score, maxScore);
  return { score, maxScore, grade, checks, recommendations };
}

export class ApiKeyInsightsMapper {
  static toDashboardSummary(dto: ApiKeyDashboardSummaryDto): ApiKeyDashboardSummary {
    return {
      days: nonNegativeInt(dto.days) ?? 30,
      totalKeys: nonNegativeInt(dto.totalKeys) ?? 0,
      activeKeys: nonNegativeInt(dto.activeKeys) ?? 0,
      activeSharePct: mapPercentage(dto.activeSharePct) ?? 0,
      nearLimitCount: nonNegativeInt(dto.nearLimitCount) ?? 0,
      expiredKeys: nonNegativeInt(dto.expiredKeys) ?? 0,
      revokedKeys: nonNegativeInt(dto.revokedKeys) ?? 0,
      totalRequestsPeriod: nonNegativeInt(dto.totalRequestsPeriod) ?? 0,
      previousPeriodRequests: nonNegativeInt(dto.previousPeriodRequests) ?? 0,
      deltaPct: signedFiniteNumber(dto.deltaPct),
      dailyTrend: Array.isArray(dto.dailyTrend) ? dto.dailyTrend.map(mapDailyPoint) : [],
      topKeys: Array.isArray(dto.topKeys) ? dto.topKeys.map(mapTopUsage) : [],
      perKeyUsage: Array.isArray(dto.perKeyUsage) ? dto.perKeyUsage.map(mapPeriodUsage) : [],
      nearLimitKeyIds: Array.isArray(dto.nearLimitKeyIds)
        ? dto.nearLimitKeyIds.filter((id): id is string => typeof id === "string" && id.length > 0)
        : [],
    };
  }

  static toInsights(dto: ApiKeyInsightsDto): ApiKeyInsights {
    return {
      keyId: typeof dto.keyId === "string" ? dto.keyId : "",
      days: nonNegativeInt(dto.days) ?? 30,
      totalRequests: nonNegativeInt(dto.totalRequests) ?? 0,
      previousPeriodRequests: nonNegativeInt(dto.previousPeriodRequests) ?? 0,
      deltaPct: signedFiniteNumber(dto.deltaPct),
      successRatePct: mapPercentage(dto.successRatePct),
      errorRatePct: mapPercentage(dto.errorRatePct),
      blockedHits: nonNegativeInt(dto.blockedHits) ?? 0,
      avgLatencyMs: nonNegativeNumber(dto.avgLatencyMs),
      monthlyQuota: dto.monthlyQuota === null ? null : (nonNegativeInt(dto.monthlyQuota) ?? null),
      currentMonthHits: nonNegativeInt(dto.currentMonthHits) ?? 0,
      quotaUsedPercent: nonNegativeNumber(dto.quotaUsedPercent),
      quotaResetDay: nonNegativeInt(dto.quotaResetDay),
      cycleStartUtc: typeof dto.cycleStartUtc === "string" ? dto.cycleStartUtc : null,
      cycleEndUtc: typeof dto.cycleEndUtc === "string" ? dto.cycleEndUtc : null,
      dailyVolume: Array.isArray(dto.dailyVolume) ? dto.dailyVolume.map(mapDailyPoint) : [],
      recentActivity: Array.isArray(dto.recentActivity)
        ? dto.recentActivity.map(mapRecentActivity)
        : [],
      auditTimeline: Array.isArray(dto.auditTimeline) ? dto.auditTimeline.map(mapAuditItem) : [],
      owner: mapPrincipal(dto.owner),
      creator: mapPrincipal(dto.creator),
      securityPosture: mapSecurityPosture(dto.securityPosture),
    };
  }

  static toOwnerOptions(dtos: ApiKeyOwnerOptionDto[] | null | undefined): ApiKeyOwnerOption[] {
    if (!Array.isArray(dtos)) return [];
    const options: ApiKeyOwnerOption[] = [];
    for (const dto of dtos) {
      if (!dto || typeof dto.userId !== "string" || !dto.userId.trim()) continue;
      const displayName = typeof dto.displayName === "string" ? dto.displayName.trim() : "";
      const initials =
        typeof dto.initials === "string" && dto.initials.trim()
          ? dto.initials.trim().slice(0, 3).toUpperCase()
          : resolveApiKeyOwnerInitials(displayName);
      // Explicitly omit email — owner-options picker projects strictly non-PII identity.
      options.push({
        userId: dto.userId.trim(),
        displayName,
        initials,
      });
    }
    return options;
  }
}
