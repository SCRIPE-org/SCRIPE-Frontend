/**
 * Webhook Service Implementation
 *
 * Handles all webhook API calls. Returns raw JSON / Model types.
 * Repository uses Mapper to convert to domain entities.
 *
 * @module webhooks/data
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type {
  IWebhookService,
  ServiceWebhookListParams,
  ServiceDeliveryLogParams,
  ServiceDeadLetterParams,
  ServiceRecentDeliveriesParams,
  ServiceWebhookDashboardParams,
} from "../../domain/interfaces/IWebhookService";
import type {
  WebhookSubscriptionJson,
  WebhookListResponseJson,
  WebhookDeliveryLogListResponseJson,
  WebhookRecentDeliveryJson,
  WebhookRecentDeliveryListResponseJson,
  WebhookAuditEventJson,
  WebhookEventTypeJson,
  WebhookTestResultJson,
  WebhookAnalyticsJson,
  WebhookHealthSummaryJson,
  WebhookDashboardSummaryJson,
  WebhookOwnerOptionJson,
  CreateWebhookJson,
  UpdateWebhookJson,
} from "../models/WebhookModel";
import { WEBHOOKS_ENDPOINTS } from "./webhooks.endpoints";

function clampDays(days?: number): number {
  if (typeof days !== "number" || !Number.isFinite(days)) return 30;
  return Math.min(90, Math.max(1, Math.round(days)));
}

/**
 * Http API network service for webhook.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export class WebhookService implements IWebhookService {
  constructor(private readonly api: IApiService) {}

  // ─── CRUD ─────────────────────────────────────────

  async getAll(params: ServiceWebhookListParams): Promise<WebhookListResponseJson> {
    const url = buildUrl(
      WEBHOOKS_ENDPOINTS.LIST,
      params as unknown as Record<string, string | number | boolean | null | undefined>,
    );
    return this.api.get(url);
  }

  async getById(id: string): Promise<WebhookSubscriptionJson> {
    return this.api.get(WEBHOOKS_ENDPOINTS.BY_ID(id));
  }

  async create(data: CreateWebhookJson): Promise<WebhookSubscriptionJson> {
    return this.api.post(WEBHOOKS_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: UpdateWebhookJson): Promise<void> {
    await this.api.put(WEBHOOKS_ENDPOINTS.UPDATE(id), data);
  }

  async remove(id: string): Promise<void> {
    await this.api.delete(WEBHOOKS_ENDPOINTS.DELETE(id));
  }

  async toggle(id: string): Promise<void> {
    await this.api.patch(WEBHOOKS_ENDPOINTS.TOGGLE(id), {});
  }

  async rotateSecret(id: string): Promise<WebhookSubscriptionJson> {
    return this.api.post(WEBHOOKS_ENDPOINTS.ROTATE_SECRET(id), {});
  }

  async test(id: string, eventType?: string): Promise<WebhookTestResultJson> {
    const trimmed = eventType?.trim();
    return this.api.post(WEBHOOKS_ENDPOINTS.TEST(id), trimmed ? { eventType: trimmed } : {});
  }

  // ─── Delivery Logs ────────────────────────────────

  async getDeliveryLogs(
    params: ServiceDeliveryLogParams,
  ): Promise<WebhookDeliveryLogListResponseJson> {
    const { subscriptionId, ...rest } = params;
    const url = buildUrl(WEBHOOKS_ENDPOINTS.DELIVERY_LOGS(subscriptionId), rest);
    return this.api.get(url);
  }

  async getRecentDeliveries(
    params?: ServiceRecentDeliveriesParams,
  ): Promise<WebhookRecentDeliveryListResponseJson | WebhookRecentDeliveryJson[]> {
    const limit =
      typeof params?.limit === "number" && Number.isFinite(params.limit)
        ? Math.min(50, Math.max(1, Math.round(params.limit)))
        : 20;
    const url = buildUrl(WEBHOOKS_ENDPOINTS.RECENT_DELIVERIES, {
      status: params?.status ?? "all",
      limit,
    });
    return this.api.get(url);
  }

  async getAuditTimeline(
    subscriptionId: string,
    limit: number = 20,
  ): Promise<WebhookAuditEventJson[]> {
    const safeLimit = Number.isFinite(limit) ? Math.min(50, Math.max(1, Math.round(limit))) : 20;
    const url = buildUrl(WEBHOOKS_ENDPOINTS.AUDIT(subscriptionId), { limit: safeLimit });
    return this.api.get(url);
  }

  async getAvailableEvents(): Promise<WebhookEventTypeJson[]> {
    return this.api.get(WEBHOOKS_ENDPOINTS.EVENTS);
  }

  async getDeliveryStats(subscriptionId: string): Promise<{
    totalDeliveries: number;
    successfulDeliveries: number;
    failedDeliveries: number;
    successRate: number;
    averageLatencyMs: number;
  }> {
    // Stats are embedded in the subscription detail response
    const detail = await this.api.get<WebhookSubscriptionJson>(
      WEBHOOKS_ENDPOINTS.BY_ID(subscriptionId),
    );
    return {
      totalDeliveries: detail.totalDeliveries,
      successfulDeliveries: detail.successfulDeliveries,
      failedDeliveries: detail.failedDeliveries,
      successRate: detail.successRate,
      averageLatencyMs: 0, // Not available from detail endpoint
    };
  }

  // ─── Analytics & Health ───────────────────────────

  async getAnalytics(subscriptionId: string, days: number = 30): Promise<WebhookAnalyticsJson> {
    const url = buildUrl(WEBHOOKS_ENDPOINTS.ANALYTICS(subscriptionId), { days });
    return this.api.get(url);
  }

  async getHealthSummary(): Promise<WebhookHealthSummaryJson> {
    return this.api.get(WEBHOOKS_ENDPOINTS.HEALTH);
  }

  async getDashboardSummary(
    params?: ServiceWebhookDashboardParams,
  ): Promise<WebhookDashboardSummaryJson> {
    const url = buildUrl(WEBHOOKS_ENDPOINTS.DASHBOARD_SUMMARY, {
      days: clampDays(params?.days),
      environment: params?.environment,
    });
    return this.api.get(url);
  }

  async getOwnerOptions(): Promise<WebhookOwnerOptionJson[]> {
    return this.api.get(WEBHOOKS_ENDPOINTS.OWNER_OPTIONS);
  }

  // ─── Dead Letter Queue ────────────────────────────

  async getDeadLetters(
    params: ServiceDeadLetterParams,
  ): Promise<WebhookDeliveryLogListResponseJson> {
    const { subscriptionId, ...rest } = params;
    const url = buildUrl(WEBHOOKS_ENDPOINTS.DEAD_LETTERS(subscriptionId), rest);
    return this.api.get(url);
  }

  async replayDeadLetter(logId: string): Promise<void> {
    await this.api.post(WEBHOOKS_ENDPOINTS.REPLAY_DEAD_LETTER(logId), {});
  }

  async replayAllDeadLetters(subscriptionId: string): Promise<void> {
    await this.api.post(WEBHOOKS_ENDPOINTS.REPLAY_ALL_DEAD_LETTERS(subscriptionId), {});
  }

  // ─── Bulk Operations ──────────────────────────────

  async bulkToggle(isActive: boolean): Promise<void> {
    await this.api.post(WEBHOOKS_ENDPOINTS.BULK_TOGGLE, { isActive });
  }
}
