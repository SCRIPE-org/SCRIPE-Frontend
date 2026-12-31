/**
 * Safe normalization mappers for Webhook Dashboard Summary and Owner Options DTOs.
 *
 * Enforces closed allowlists for metadata, strips URL paths/queries/tokens down to
 * canonical `scheme://host[:port]`, drops non-finite metrics/fake deltas, and strictly
 * omits signing secrets, request headers, payloads, response bodies, and user emails.
 */

import {
  MAX_WEBHOOK_TAGS,
  extractSafeWebhookHost,
  isWebhookEnvironment,
  isWebhookIconColor,
  isWebhookIconKey,
  isWebhookRetryStrategy,
  isWebhookUseCase,
  isValidWebhookTag,
  normalizeWebhookTag,
  resolveWebhookOwnerInitials,
  type WebhookEnvironment,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookRetryBackoffStrategy,
  type WebhookUseCase,
} from "../../domain/entities/WebhookMetadata";
import type {
  WebhookDailyDeliveryTrendPoint,
  WebhookDashboardSummary,
  WebhookEndpointUsageItem,
  WebhookOwnerOption,
  WebhookTopEndpointItem,
} from "../../domain/entities/WebhookDashboard";
import type {
  WebhookDailyDeliveryTrendPointJson,
  WebhookDashboardSummaryJson,
  WebhookEndpointUsageItemJson,
  WebhookOwnerOptionJson,
  WebhookTopEndpointItemJson,
} from "../models/WebhookModel";

export function mapWebhookEnvironment(value: unknown): WebhookEnvironment | undefined {
  if (isWebhookEnvironment(value)) return value;
  if (value === 0) return "Production";
  if (value === 1) return "Staging";
  if (value === 2) return "Development";
  return undefined;
}

export function mapWebhookUseCase(value: unknown): WebhookUseCase | undefined {
  return isWebhookUseCase(value) ? value : undefined;
}

export function mapWebhookIconKey(value: unknown): WebhookIconKey | undefined {
  return isWebhookIconKey(value) ? value : undefined;
}

export function mapWebhookIconColor(value: unknown): WebhookIconColor | undefined {
  return isWebhookIconColor(value) ? value : undefined;
}

export function mapWebhookRetryStrategy(value: unknown): WebhookRetryBackoffStrategy | undefined {
  if (isWebhookRetryStrategy(value)) return value;
  if (value === 0) return "Exponential";
  if (value === 1) return "Linear";
  if (value === 2) return "Fixed";
  return undefined;
}

export function mapWebhookTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const tag = normalizeWebhookTag(item);
    if (!isValidWebhookTag(tag)) continue;
    unique.add(tag);
    if (unique.size >= MAX_WEBHOOK_TAGS) break;
  }
  return [...unique];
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

function mapPercentage(value: unknown): number {
  const num = nonNegativeNumber(value);
  return num !== null && num <= 100 ? num : 0;
}

function mapDailyPoint(dto: WebhookDailyDeliveryTrendPointJson): WebhookDailyDeliveryTrendPoint {
  const delivered = nonNegativeInt(dto.delivered) ?? 0;
  const failed = nonNegativeInt(dto.failed) ?? 0;
  return {
    date: typeof dto.date === "string" ? dto.date : "",
    total: nonNegativeInt(dto.total) ?? delivered + failed,
    delivered,
    failed,
    avgLatencyMs: nonNegativeNumber(dto.avgLatencyMs) ?? 0,
  };
}

function mapTopEndpoint(dto: WebhookTopEndpointItemJson): WebhookTopEndpointItem {
  // Explicitly pick allowlisted safe fields only so secrets/headers/payloads never pass through.
  return {
    id: typeof dto.id === "string" ? dto.id : "",
    name: typeof dto.name === "string" && dto.name.trim() ? dto.name.trim() : undefined,
    urlHost: extractSafeWebhookHost(dto.urlHost),
    description: typeof dto.description === "string" ? dto.description : null,
    environment: mapWebhookEnvironment(dto.environment) ?? "Production",
    useCase: mapWebhookUseCase(dto.useCase),
    iconKey: mapWebhookIconKey(dto.iconKey),
    iconColor: mapWebhookIconColor(dto.iconColor),
    deliveriesInPeriod: nonNegativeInt(dto.deliveriesInPeriod) ?? 0,
    deliveredCount: nonNegativeInt(dto.deliveredCount) ?? 0,
    failedCount: nonNegativeInt(dto.failedCount) ?? 0,
    successRatePct: mapPercentage(dto.successRatePct),
    ...(dto.sharePct !== undefined && dto.sharePct !== null
      ? { sharePct: mapPercentage(dto.sharePct) }
      : {}),
    isAutoDisabled: dto.isAutoDisabled === true,
  };
}

function mapEndpointUsage(dto: WebhookEndpointUsageItemJson): WebhookEndpointUsageItem {
  return {
    subscriptionId: typeof dto.subscriptionId === "string" ? dto.subscriptionId : "",
    deliveriesInPeriod: nonNegativeInt(dto.deliveriesInPeriod) ?? 0,
    successRatePct: mapPercentage(dto.successRatePct),
    failedCount: nonNegativeInt(dto.failedCount) ?? 0,
    consecutiveFailures: nonNegativeInt(dto.consecutiveFailures) ?? 0,
    isAutoDisabled: dto.isAutoDisabled === true,
  };
}

export class WebhookDashboardMapper {
  static toDashboardSummary(dto: WebhookDashboardSummaryJson): WebhookDashboardSummary {
    return {
      days: nonNegativeInt(dto.days) ?? 30,
      totalEndpoints: nonNegativeInt(dto.totalEndpoints) ?? 0,
      activeEndpoints: nonNegativeInt(dto.activeEndpoints) ?? 0,
      disabledEndpoints: nonNegativeInt(dto.disabledEndpoints) ?? 0,
      autoDisabledEndpoints: nonNegativeInt(dto.autoDisabledEndpoints) ?? 0,
      totalDeliveriesPeriod: nonNegativeInt(dto.totalDeliveriesPeriod) ?? 0,
      previousPeriodDeliveries: nonNegativeInt(dto.previousPeriodDeliveries) ?? 0,
      deltaPct: signedFiniteNumber(dto.deltaPct),
      deliveredCount: nonNegativeInt(dto.deliveredCount) ?? 0,
      failedCount: nonNegativeInt(dto.failedCount) ?? 0,
      deadLetteredCount: nonNegativeInt(dto.deadLetteredCount) ?? 0,
      retryingCount: nonNegativeInt(dto.retryingCount) ?? 0,
      successRatePct: mapPercentage(dto.successRatePct),
      avgLatencyMs: nonNegativeNumber(dto.avgLatencyMs) ?? 0,
      ...(dto.totalEventSubscriptions !== undefined && dto.totalEventSubscriptions !== null
        ? { totalEventSubscriptions: nonNegativeInt(dto.totalEventSubscriptions) ?? 0 }
        : {}),
      p95LatencyMs:
        dto.p95LatencyMs !== undefined ? nonNegativeNumber(dto.p95LatencyMs) : undefined,
      successRateDeltaPp:
        dto.successRateDeltaPp !== undefined
          ? signedFiniteNumber(dto.successRateDeltaPp)
          : undefined,
      failedDeltaPct:
        dto.failedDeltaPct !== undefined ? signedFiniteNumber(dto.failedDeltaPct) : undefined,
      activeEndpointsDelta:
        dto.activeEndpointsDelta !== undefined
          ? signedFiniteNumber(dto.activeEndpointsDelta)
          : undefined,
      dailyTrend: Array.isArray(dto.dailyTrend) ? dto.dailyTrend.map(mapDailyPoint) : [],
      topEndpoints: Array.isArray(dto.topEndpoints) ? dto.topEndpoints.map(mapTopEndpoint) : [],
      perEndpointUsage: Array.isArray(dto.perEndpointUsage)
        ? dto.perEndpointUsage.map(mapEndpointUsage)
        : [],
      autoDisabledIds: Array.isArray(dto.autoDisabledIds)
        ? dto.autoDisabledIds.filter((id): id is string => typeof id === "string" && id.length > 0)
        : [],
    };
  }

  static toOwnerOptions(dtos: WebhookOwnerOptionJson[] | null | undefined): WebhookOwnerOption[] {
    if (!Array.isArray(dtos)) return [];
    const options: WebhookOwnerOption[] = [];
    for (const dto of dtos) {
      if (!dto || typeof dto.userId !== "string" || !dto.userId.trim()) continue;
      const displayName = typeof dto.displayName === "string" ? dto.displayName.trim() : "";
      const initials =
        typeof dto.initials === "string" && dto.initials.trim()
          ? dto.initials.trim().slice(0, 3).toUpperCase()
          : resolveWebhookOwnerInitials(displayName);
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
