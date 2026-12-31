import type {
  ApiKeyDetailDto,
  ApiKeyStatsDto,
  ApiKeyChartDataPointDto,
  ApiKeyActivityEntryDto,
} from "../models/ApiKeyDetailDto";
import type { ApiKeyDetailData } from "../../domain/entities/ApiKeyDetail";
import type { ApiKeyStatsData } from "../../domain/entities/ApiKeyStats";
import type { ApiKeyChartDataPoint } from "../../domain/entities/ApiKeyChartData";
import type { ApiKeyActivityEntry } from "../../domain/entities/ApiKeyActivity";
import {
  mapApiKeyEnvironment,
  mapApiKeyIconColor,
  mapApiKeyIconKey,
  mapApiKeyUseCase,
} from "./ApiKeyInsightsMapper";

function measurement(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function count(value: unknown): number | null {
  const number = measurement(value);
  return Number.isSafeInteger(number) ? number : null;
}

// Only an explicit null clears a nullable limit. A projection can omit it entirely.
function optionalLimit(value: unknown) {
  return value === null ? null : (count(value) ?? undefined);
}

function optionalMeasurement(value: unknown) {
  return value === null ? null : (measurement(value) ?? undefined);
}

export class ApiKeyDetailMapper {
  static toDetailEntity(dto: ApiKeyDetailDto): ApiKeyDetailData {
    return {
      id: dto.id ?? "",
      name: dto.name ?? "",
      description: typeof dto.description === "string" ? dto.description : undefined,
      prefix: dto.prefix ?? "",
      scopes: typeof dto.scopes === "string" ? dto.scopes : undefined,
      expiresAt: dto.expiresAt,
      revokedAt: dto.revokedAt,
      isActive: dto.isActive,
      createdAt: dto.createdAt ?? "",
      rateLimitPerMinute: optionalLimit(dto.rateLimitPerMinute),
      burstAllowancePercent: optionalMeasurement(dto.burstAllowancePercent),
      monthlyQuota: optionalLimit(dto.monthlyQuota),
      quotaResetDay: count(dto.quotaResetDay) ?? undefined,
      alertThresholdPercent: count(dto.alertThresholdPercent) ?? undefined,
      totalHits: optionalLimit(dto.totalHits),
      totalSuccessHits: optionalLimit(dto.totalSuccessHits),
      totalFailureHits: optionalLimit(dto.totalFailureHits),
      lastUsedAt: dto.lastUsedAt ?? null,
      lastUsedFromIp: dto.lastUsedFromIp ?? null,
      ipWhitelist:
        dto.ipWhitelist === null || typeof dto.ipWhitelist === "string"
          ? dto.ipWhitelist
          : undefined,
      allowedOrigins:
        dto.allowedOrigins === null || typeof dto.allowedOrigins === "string"
          ? dto.allowedOrigins
          : undefined,
      environment: mapApiKeyEnvironment(dto.environment),
      useCase: dto.useCase === null ? null : mapApiKeyUseCase(dto.useCase),
      iconKey: dto.iconKey === null ? null : mapApiKeyIconKey(dto.iconKey),
      iconColor: dto.iconColor === null ? null : mapApiKeyIconColor(dto.iconColor),
      ownerUserId:
        dto.ownerUserId === null || typeof dto.ownerUserId === "string"
          ? dto.ownerUserId
          : undefined,
      ownerName:
        dto.ownerName === null || typeof dto.ownerName === "string" ? dto.ownerName : undefined,
      ownerEmail:
        dto.ownerEmail === null || typeof dto.ownerEmail === "string" ? dto.ownerEmail : undefined,
      ownerInitials:
        dto.ownerInitials === null || typeof dto.ownerInitials === "string"
          ? dto.ownerInitials
          : undefined,
      notifyOnExpiry: typeof dto.notifyOnExpiry === "boolean" ? dto.notifyOnExpiry : undefined,
      notifyOnUnusualActivity:
        typeof dto.notifyOnUnusualActivity === "boolean" ? dto.notifyOnUnusualActivity : undefined,
      // Omitted fields are not proof of an empty audit history.
      scopeChanges: Array.isArray(dto.scopeChanges)
        ? dto.scopeChanges
            .filter(
              (event) =>
                typeof event?.previousScopes === "string" &&
                typeof event.newScopes === "string" &&
                !!event.changedAt,
            )
            .map((s) => ({
              previousScopes: s.previousScopes ?? "",
              newScopes: s.newScopes ?? "",
              changedAt: s.changedAt ?? "",
              changedByUserName: s.changedByUserName ?? "",
            }))
        : undefined,
    };
  }

  static toStatsEntity(dto: ApiKeyStatsDto): ApiKeyStatsData {
    const successRate = measurement(dto.successRatePercent);
    return {
      totalHits: count(dto.totalHits),
      totalSuccessHits: count(dto.totalSuccessHits),
      totalFailureHits: count(dto.totalFailureHits),
      blockedHits: count(dto.blockedHits),
      successRatePercent: successRate !== null && successRate <= 100 ? successRate : null,
      avgResponseTimeMs: measurement(dto.avgResponseTimeMs),
      lastUsedAt: dto.lastUsedAt ?? null,
      lastUsedFromIp: dto.lastUsedFromIp ?? null,
      currentMonthHits: count(dto.currentMonthHits),
      monthlyQuota: count(dto.monthlyQuota),
      monthlyQuotaUsedPercent: measurement(dto.monthlyQuotaUsedPercent),
      currentMinuteHits: count(dto.currentMinuteHits),
      effectiveRateLimitPerMinute: count(dto.effectiveRateLimitPerMinute),
      rateLimitUsedPercent: measurement(dto.rateLimitUsedPercent),
    };
  }
  static toChartPoint(dto: ApiKeyChartDataPointDto): ApiKeyChartDataPoint {
    return {
      period: dto.period ?? "",
      totalHits: count(dto.totalHits) ?? 0,
      successHits: count(dto.successHits) ?? 0,
      failureHits: count(dto.failureHits) ?? 0,
      avgResponseTimeMs: measurement(dto.avgResponseTimeMs) ?? 0,
    };
  }

  static toActivityEntry(dto: ApiKeyActivityEntryDto): ApiKeyActivityEntry {
    return {
      id: dto.id ?? "",
      endpoint: dto.endpoint ?? "",
      method: dto.method ?? "",
      statusCode: count(dto.statusCode) ?? 0,
      responseTimeMs: measurement(dto.responseTimeMs) ?? 0,
      ipAddress: dto.ipAddress ?? null,
      requestedAt: dto.requestedAt ?? "",
    };
  }
}
