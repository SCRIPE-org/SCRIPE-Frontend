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

function measurement(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function count(value: unknown): number | null {
  const number = measurement(value);
  return Number.isSafeInteger(number) ? number : null;
}

export class ApiKeyDetailMapper {
  static toDetailEntity(dto: ApiKeyDetailDto): ApiKeyDetailData {
    return {
      id: dto.id ?? "",
      name: dto.name ?? "",
      description: dto.description ?? "",
      prefix: dto.prefix ?? "",
      scopes: dto.scopes ?? "",
      expiresAt: dto.expiresAt,
      revokedAt: dto.revokedAt,
      isActive: dto.isActive,
      createdAt: dto.createdAt ?? "",
      rateLimitPerMinute: dto.rateLimitPerMinute ?? null,
      burstAllowancePercent: dto.burstAllowancePercent ?? null,
      monthlyQuota: dto.monthlyQuota ?? null,
      quotaResetDay: dto.quotaResetDay ?? 1,
      alertThresholdPercent: dto.alertThresholdPercent ?? 80,
      totalHits: dto.totalHits ?? 0,
      totalSuccessHits: dto.totalSuccessHits ?? 0,
      totalFailureHits: dto.totalFailureHits ?? 0,
      lastUsedAt: dto.lastUsedAt ?? null,
      lastUsedFromIp: dto.lastUsedFromIp ?? null,
      ipWhitelist: dto.ipWhitelist ?? null,
      // Omitted fields are not proof of an empty grant set.
      scopeChanges: (dto.scopeChanges ?? [])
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
        })),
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
      totalHits: dto.totalHits ?? 0,
      successHits: dto.successHits ?? 0,
      failureHits: dto.failureHits ?? 0,
      avgResponseTimeMs: dto.avgResponseTimeMs ?? 0,
    };
  }

  static toActivityEntry(dto: ApiKeyActivityEntryDto): ApiKeyActivityEntry {
    return {
      id: dto.id ?? "",
      endpoint: dto.endpoint ?? "",
      method: dto.method ?? "",
      statusCode: dto.statusCode ?? 0,
      responseTimeMs: dto.responseTimeMs ?? 0,
      ipAddress: dto.ipAddress ?? null,
      requestedAt: dto.requestedAt ?? "",
    };
  }
}
