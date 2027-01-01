/**
 * Webhook Mapper
 *
 * Converts between Webhook Models (DTOs) and Entities (Domain).
 * Repository uses this to transform service responses.
 *
 * @module webhooks/data
 */
import {
  WebhookSubscription,
  WebhookSubscriptionListItem,
  WebhookDeliveryLog,
  WebhookEventType,
  WebhookTestResult,
  WebhookDeliveryStats,
  WebhookAnalytics,
  WebhookHealthSummary,
  type WebhookAuditEventItem,
  type WebhookRecentDeliveryItem,
  type WebhookSubscriptionData,
  type WebhookSubscriptionListItemData,
  type WebhookDeliveryLogData,
  type DeliveryStatus,
} from "../../domain/entities/Webhook";
import {
  WebhookSubscriptionModel,
  WebhookListItemModel,
  CreateWebhookModel,
  UpdateWebhookModel,
  type WebhookSubscriptionJson,
  type WebhookListItemJson,
  type WebhookDeliveryLogJson,
  type WebhookEventTypeJson,
  type WebhookRecentDeliveryJson,
  type WebhookAuditEventJson,
  type WebhookTestResultJson,
  type WebhookDeliveryStatsJson,
  type WebhookAnalyticsJson,
  type WebhookHealthSummaryJson,
} from "../models/WebhookModel";
import type {
  CreateWebhookRequest,
  UpdateWebhookRequest,
} from "../../domain/entities/WebhookRequests";
import {
  mapWebhookEnvironment,
  mapWebhookIconColor,
  mapWebhookIconKey,
  mapWebhookRetryStrategy,
  mapWebhookTags,
  mapWebhookUseCase,
} from "./WebhookDashboardMapper";
import { extractSafeWebhookHost } from "../../domain/entities/WebhookMetadata";
import { z } from "zod";
import {
  safeParseApiResponse,
  uuidField,
  optionalString,
  isoDateString,
} from "@core/common/zod-utils";

// ─── Webhook Subscription Schema ──────────────────────────────────────────────────

const WebhookSubscriptionModelSchema = z.object({
  id: uuidField(),
  scope: optionalString(),
  tenantId: optionalString(),
  tenantName: optionalString(),
  url: z.string().url().optional().nullable(),
  name: optionalString(),
  description: optionalString(),
  environment: z.union([z.string(), z.number()]).optional().nullable(),
  useCase: optionalString(),
  iconKey: optionalString(),
  iconColor: optionalString(),
  ownerUserId: optionalString(),
  ownerName: optionalString(),
  ownerEmail: optionalString(),
  ownerInitials: optionalString(),
  events: z.array(z.string()).optional().default([]),
  isActive: z.boolean().optional().default(true),
  secret: optionalString(),
  hasPreviousSecret: z.boolean().optional().default(false),
  previousSecretExpiresAt: z.string().optional().nullable(),
  maxRetries: z.number().int().optional().nullable(),
  consecutiveFailures: z.number().int().optional().default(0),
  maxConsecutiveFailures: z.number().int().optional().nullable(),
  timeoutSeconds: z.number().int().optional().nullable(),
  retryBackoffStrategy: z.union([z.string(), z.number()]).optional().nullable(),
  initialRetryDelaySeconds: z.number().int().optional().nullable(),
  maxRetryDelaySeconds: z.number().int().optional().nullable(),
  deadLetterEnabled: z.boolean().optional().nullable(),
  subscribeAllEvents: z.boolean().optional().nullable(),
  tags: z.array(z.string()).optional().nullable(),
  alertingEnabled: z.boolean().optional().nullable(),
  alertFailureRatePercent: z.number().int().optional().nullable(),
  alertWindowMinutes: z.number().int().optional().nullable(),
  lastDeliveryAt: z.string().optional().nullable(),
  lastDeliveryStatus: z.string().optional().nullable(),
  totalDeliveries: z.number().int().optional().default(0),
  successfulDeliveries: z.number().int().optional().default(0),
  failedDeliveries: z.number().int().optional().default(0),
  successRate: z.number().optional().default(0),
  createdAt: isoDateString().optional(),
  modifiedAt: z.string().optional().nullable(),
});

const WebhookListItemModelSchema = z.object({
  id: uuidField(),
  scope: optionalString(),
  tenantName: optionalString(),
  url: z.string().url().optional().nullable(),
  name: optionalString(),
  description: optionalString(),
  environment: z.union([z.string(), z.number()]).optional().nullable(),
  useCase: optionalString(),
  iconKey: optionalString(),
  iconColor: optionalString(),
  ownerUserId: optionalString(),
  ownerName: optionalString(),
  ownerInitials: optionalString(),
  events: z.array(z.string()).optional().default([]),
  isActive: z.boolean().optional().default(true),
  maxRetries: z.number().int().optional().nullable(),
  retryBackoffStrategy: z.union([z.string(), z.number()]).optional().nullable(),
  subscribeAllEvents: z.boolean().optional().nullable(),
  tags: z.array(z.string()).optional().nullable(),
  consecutiveFailures: z.number().int().optional().nullable(),
  maxConsecutiveFailures: z.number().int().optional().nullable(),
  lastDeliveryAt: z.string().optional().nullable(),
  lastDeliveryStatus: z.string().optional().nullable(),
  successRate: z.number().optional().default(0),
  totalDeliveries: z.number().int().optional().default(0),
  successfulDeliveries: z.number().int().optional().default(0),
  failedDeliveries: z.number().int().optional().default(0),
});

/**
 * Bidirectional data mapper orchestrating conversion between database DTO formats and frontend domain entities, enforcing null-safe defaults.
 */
export class WebhookMapper {
  /**
   * Convert WebhookSubscriptionModel → WebhookSubscription Entity
   */
  static toEntity(model: WebhookSubscriptionModel): WebhookSubscription {
    // Validate API response shape — logs warnings on contract drift
    const validated = safeParseApiResponse(
      WebhookSubscriptionModelSchema,
      model,
      "WebhookSubscription",
    );
    const data: WebhookSubscriptionData = {
      id: validated.id,
      scope: validated.scope ?? "",
      tenantId: validated.tenantId ?? null,
      tenantName: validated.tenantName ?? null,
      url: validated.url ?? "",
      name: validated.name ?? null,
      description: validated.description ?? null,
      environment: mapWebhookEnvironment(validated.environment),
      useCase: validated.useCase === null ? null : (mapWebhookUseCase(validated.useCase) ?? null),
      iconKey: validated.iconKey === null ? null : (mapWebhookIconKey(validated.iconKey) ?? null),
      iconColor:
        validated.iconColor === null ? null : (mapWebhookIconColor(validated.iconColor) ?? null),
      ownerUserId: validated.ownerUserId ?? null,
      ownerName: validated.ownerName ?? null,
      ownerEmail: validated.ownerEmail ?? null,
      ownerInitials: validated.ownerInitials ?? null,
      events: (validated.events as string[]) ?? [],
      isActive: validated.isActive,
      secret: validated.secret ?? "",
      hasPreviousSecret: validated.hasPreviousSecret,
      previousSecretExpiresAt: validated.previousSecretExpiresAt ?? null,
      maxRetries: validated.maxRetries ?? 3,
      consecutiveFailures: validated.consecutiveFailures,
      maxConsecutiveFailures: validated.maxConsecutiveFailures ?? 10,
      timeoutSeconds: validated.timeoutSeconds ?? 30,
      retryBackoffStrategy:
        mapWebhookRetryStrategy(validated.retryBackoffStrategy) ?? "Exponential",
      initialRetryDelaySeconds: validated.initialRetryDelaySeconds ?? 10,
      maxRetryDelaySeconds: validated.maxRetryDelaySeconds ?? 1800,
      deadLetterEnabled: validated.deadLetterEnabled ?? true,
      subscribeAllEvents: validated.subscribeAllEvents ?? false,
      tags: mapWebhookTags(validated.tags),
      alertingEnabled: validated.alertingEnabled ?? false,
      alertFailureRatePercent: validated.alertFailureRatePercent ?? 5,
      alertWindowMinutes: validated.alertWindowMinutes ?? 15,
      lastDeliveryAt: validated.lastDeliveryAt ?? null,
      lastDeliveryStatus: validated.lastDeliveryStatus ?? null,
      totalDeliveries: validated.totalDeliveries,
      successfulDeliveries: validated.successfulDeliveries,
      failedDeliveries: validated.failedDeliveries,
      successRate: validated.successRate,
      createdAt: validated.createdAt ?? "",
      modifiedAt: validated.modifiedAt ?? null,
    };
    return new WebhookSubscription(data);
  }

  /**
   * Convert raw subscription JSON → WebhookSubscription Entity
   * Shortcut: fromJson → toEntity
   */
  static fromJsonToEntity(json: WebhookSubscriptionJson): WebhookSubscription {
    const model = WebhookSubscriptionModel.fromJson(json);
    return WebhookMapper.toEntity(model);
  }

  /**
   * Convert WebhookListItemModel → WebhookSubscriptionListItem Entity
   */
  static toListItemEntity(model: WebhookListItemModel): WebhookSubscriptionListItem {
    // Validate API response shape — logs warnings on contract drift
    const validated = safeParseApiResponse(WebhookListItemModelSchema, model, "WebhookListItem");
    const data: WebhookSubscriptionListItemData = {
      id: validated.id,
      scope: validated.scope ?? "",
      tenantName: validated.tenantName ?? null,
      url: validated.url ?? "",
      name: validated.name ?? null,
      description: validated.description ?? null,
      environment: mapWebhookEnvironment(validated.environment),
      useCase: validated.useCase === null ? null : (mapWebhookUseCase(validated.useCase) ?? null),
      iconKey: validated.iconKey === null ? null : (mapWebhookIconKey(validated.iconKey) ?? null),
      iconColor:
        validated.iconColor === null ? null : (mapWebhookIconColor(validated.iconColor) ?? null),
      ownerUserId: validated.ownerUserId ?? null,
      ownerName: validated.ownerName ?? null,
      ownerInitials: validated.ownerInitials ?? null,
      events: (validated.events as string[]) ?? [],
      isActive: validated.isActive,
      maxRetries: validated.maxRetries ?? 3,
      retryBackoffStrategy:
        mapWebhookRetryStrategy(validated.retryBackoffStrategy) ?? "Exponential",
      subscribeAllEvents: validated.subscribeAllEvents ?? false,
      tags: mapWebhookTags(validated.tags),
      consecutiveFailures: validated.consecutiveFailures ?? 0,
      maxConsecutiveFailures: validated.maxConsecutiveFailures ?? 10,
      lastDeliveryAt: validated.lastDeliveryAt ?? null,
      lastDeliveryStatus: validated.lastDeliveryStatus ?? null,
      successRate: validated.successRate,
      totalDeliveries: validated.totalDeliveries,
      successfulDeliveries: validated.successfulDeliveries,
      failedDeliveries: validated.failedDeliveries,
    };
    return new WebhookSubscriptionListItem(data);
  }

  /**
   * Convert raw list item JSON → Entity
   */
  static fromListItemJsonToEntity(json: WebhookListItemJson): WebhookSubscriptionListItem {
    const model = WebhookListItemModel.fromJson(json);
    return WebhookMapper.toListItemEntity(model);
  }

  /**
   * Convert delivery log JSON → WebhookDeliveryLog Entity
   */
  static toDeliveryLogEntity(json: WebhookDeliveryLogJson): WebhookDeliveryLog {
    const data: WebhookDeliveryLogData = {
      id: json.id,
      eventDeliveryId: json.eventDeliveryId ?? "",
      eventType: json.eventType,
      payloadJson: json.payloadJson,
      requestUrl: json.requestUrl,
      requestHeaders: json.requestHeaders,
      httpStatusCode: json.httpStatusCode,
      responseBody: json.responseBody,
      errorMessage: json.errorMessage,
      status: (json.status as DeliveryStatus) ?? "Pending",
      nextRetryAt: json.nextRetryAt ?? null,
      maxAttempts: json.maxAttempts ?? 1,
      attemptNumber: json.attemptNumber,
      latencyMs: json.latencyMs,
      isSuccess: json.isSuccess,
      createdAt: json.createdAt,
    };
    return new WebhookDeliveryLog(data);
  }

  /**
   * Convert event type JSON → WebhookEventType Entity
   */
  static toEventTypeEntity(json: WebhookEventTypeJson): WebhookEventType {
    return new WebhookEventType(
      json.key,
      json.category,
      json.description,
      typeof json.samplePayloadJson === "string" ? json.samplePayloadJson : null,
    );
  }

  /**
   * Convert cross-endpoint recent delivery JSON → WebhookRecentDeliveryItem
   * (strictly omits secrets, payloads, and raw request headers).
   */
  static toRecentDeliveryEntity(json: WebhookRecentDeliveryJson): WebhookRecentDeliveryItem {
    const statusRaw = typeof json.status === "string" ? json.status : "Pending";
    const status: DeliveryStatus =
      statusRaw === "Delivered" ||
      statusRaw === "Retrying" ||
      statusRaw === "DeadLettered" ||
      statusRaw === "Failed" ||
      statusRaw === "Pending"
        ? statusRaw
        : json.isSuccess
          ? "Delivered"
          : "Pending";
    return {
      id: typeof json.id === "string" ? json.id : "",
      subscriptionId: typeof json.subscriptionId === "string" ? json.subscriptionId : "",
      endpointName:
        typeof json.endpointName === "string" && json.endpointName.trim()
          ? json.endpointName.trim()
          : null,
      endpointUrlHost: extractSafeWebhookHost(json.endpointUrlHost),
      eventType: typeof json.eventType === "string" ? json.eventType : "",
      status,
      httpStatusCode:
        typeof json.httpStatusCode === "number" && Number.isFinite(json.httpStatusCode)
          ? json.httpStatusCode
          : 0,
      attemptNumber:
        typeof json.attemptNumber === "number" && Number.isFinite(json.attemptNumber)
          ? json.attemptNumber
          : 1,
      maxAttempts:
        typeof json.maxAttempts === "number" && Number.isFinite(json.maxAttempts)
          ? json.maxAttempts
          : 1,
      latencyMs:
        typeof json.latencyMs === "number" && Number.isFinite(json.latencyMs) ? json.latencyMs : 0,
      isSuccess: json.isSuccess === true,
      errorMessage: typeof json.errorMessage === "string" ? json.errorMessage : null,
      createdAt: typeof json.createdAt === "string" ? json.createdAt : "",
    };
  }

  /**
   * Convert tenant-scoped audit timeline event JSON → WebhookAuditEventItem.
   */
  static toAuditEventEntity(json: WebhookAuditEventJson): WebhookAuditEventItem {
    return {
      id: typeof json.id === "string" ? json.id : "",
      action: typeof json.action === "string" ? json.action : "",
      actorName:
        typeof json.actorName === "string" && json.actorName.trim() ? json.actorName.trim() : null,
      actorInitials:
        typeof json.actorInitials === "string" && json.actorInitials.trim()
          ? json.actorInitials.trim().slice(0, 3).toUpperCase()
          : null,
      summary: typeof json.summary === "string" ? json.summary : "",
      occurredAt: typeof json.occurredAt === "string" ? json.occurredAt : "",
      details: typeof json.details === "string" ? json.details : null,
    };
  }

  /**
   * Convert test result JSON → WebhookTestResult Entity
   */
  static toTestResultEntity(json: WebhookTestResultJson): WebhookTestResult {
    return new WebhookTestResult(
      json.isSuccess,
      json.statusCode,
      json.latencyMs,
      json.responsePreview,
      json.errorMessage,
    );
  }

  /**
   * Convert delivery stats JSON → WebhookDeliveryStats Entity
   */
  static toDeliveryStatsEntity(json: WebhookDeliveryStatsJson): WebhookDeliveryStats {
    return new WebhookDeliveryStats(
      json.totalDeliveries,
      json.successfulDeliveries,
      json.failedDeliveries,
      json.successRate,
      json.averageLatencyMs,
    );
  }

  /**
   * Convert analytics JSON → WebhookAnalytics Entity
   */
  static toAnalyticsEntity(json: WebhookAnalyticsJson): WebhookAnalytics {
    return new WebhookAnalytics({
      successRate: json.successRate ?? 0,
      avgLatencyMs: json.avgLatencyMs ?? 0,
      p95LatencyMs: json.p95LatencyMs ?? 0,
      totalEvents: json.totalEvents ?? 0,
      deliveredEvents: json.deliveredEvents ?? 0,
      failedEvents: json.failedEvents ?? 0,
      deadLetteredCount: json.deadLetteredCount ?? 0,
      retryingCount: json.retryingCount ?? 0,
      dailyStats: json.dailyStats ?? [],
    });
  }

  /**
   * Convert health summary JSON → WebhookHealthSummary Entity
   */
  static toHealthSummaryEntity(json: WebhookHealthSummaryJson): WebhookHealthSummary {
    return new WebhookHealthSummary({
      activeEndpoints: json.activeEndpoints ?? 0,
      disabledEndpoints: json.disabledEndpoints ?? 0,
      autoDisabledEndpoints: json.autoDisabledEndpoints ?? 0,
      systemSuccessRate: json.systemSuccessRate ?? 0,
      last24hTotal: json.last24hTotal ?? 0,
      last24hDelivered: json.last24hDelivered ?? 0,
      last24hFailed: json.last24hFailed ?? 0,
      totalDeadLettered: json.totalDeadLettered ?? 0,
      totalRetrying: json.totalRetrying ?? 0,
      avgLatencyMs: json.avgLatencyMs ?? 0,
    });
  }

  /**
   * Map CreateWebhookRequest → CreateWebhookModel
   */
  static toCreateModel(request: CreateWebhookRequest): CreateWebhookModel {
    return new CreateWebhookModel(
      request.url,
      request.events,
      request.description,
      request.scope,
      request.maxRetries,
      request.maxConsecutiveFailures,
      request.name,
      request.environment,
      request.useCase,
      request.iconKey,
      request.iconColor,
      request.ownerUserId,
      request.timeoutSeconds,
      request.retryBackoffStrategy,
      request.initialRetryDelaySeconds,
      request.maxRetryDelaySeconds,
      request.deadLetterEnabled,
      request.subscribeAllEvents,
      request.tags,
      request.alertingEnabled,
      request.alertFailureRatePercent,
      request.alertWindowMinutes,
    );
  }

  /**
   * Map UpdateWebhookRequest → UpdateWebhookModel
   */
  static toUpdateModel(request: UpdateWebhookRequest): UpdateWebhookModel {
    return new UpdateWebhookModel(
      request.url,
      request.description,
      request.events,
      request.scope,
      request.maxRetries,
      request.maxConsecutiveFailures,
      request.name,
      request.useCase,
      request.iconKey,
      request.iconColor,
      request.ownerUserId,
      request.timeoutSeconds,
      request.retryBackoffStrategy,
      request.initialRetryDelaySeconds,
      request.maxRetryDelaySeconds,
      request.deadLetterEnabled,
      request.subscribeAllEvents,
      request.tags,
      request.alertingEnabled,
      request.alertFailureRatePercent,
      request.alertWindowMinutes,
    );
  }
}
