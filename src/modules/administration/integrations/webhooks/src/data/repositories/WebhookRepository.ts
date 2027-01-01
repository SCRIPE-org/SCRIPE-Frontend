/**
 * Webhook Repository Implementation
 *
 * Implements IWebhookRepository using WebhookService.
 * Uses WebhookMapper to convert between Models (DTOs) and Entities.
 *
 * Clean Architecture Pattern:
 * - Service handles API calls, returns JSON/Models
 * - Repository uses Mapper to convert to Entities
 * - ViewModel uses Repository, works with Entities
 *
 * @module webhooks/data
 */
import type { IWebhookRepository } from "../../domain/interfaces/IWebhookRepository";
import type { IWebhookService } from "../../domain/interfaces/IWebhookService";
import type {
  WebhookSubscription,
  WebhookSubscriptionListItem,
  WebhookDeliveryLog,
  WebhookDeliveryStats,
  WebhookEventType,
  WebhookRecentDeliveryItem,
  WebhookAuditEventItem,
  WebhookTestResult,
  WebhookAnalytics,
  WebhookHealthSummary,
} from "../../domain/entities/Webhook";
import type { RecentDeliveryStatusFilter } from "../../domain/interfaces/IWebhookService";
import type {
  CreateWebhookRequest,
  UpdateWebhookRequest,
} from "../../domain/entities/WebhookRequests";
import type {
  WebhookDashboardSummary,
  WebhookDashboardSummaryParams,
  WebhookOwnerOption,
} from "../../domain/entities/WebhookDashboard";
import type { WebhookEnvironment } from "../../domain/entities/WebhookMetadata";
import { WebhookMapper } from "../mappers/WebhookMapper";
import { WebhookDashboardMapper } from "../mappers/WebhookDashboardMapper";

/**
 * Repository layer implementing client request queries for webhook.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export class WebhookRepository implements IWebhookRepository {
  constructor(private readonly service: IWebhookService) {}

  // ─── Subscriptions ─────────────────────────────────────────

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    isActive?: boolean;
    environment?: WebhookEnvironment;
  }): Promise<{ items: WebhookSubscriptionListItem[]; totalCount: number }> {
    const result = await this.service.getAll(params);
    return {
      items: result.items.map((json) => WebhookMapper.fromListItemJsonToEntity(json)),
      totalCount: result.totalCount,
    };
  }

  async getById(id: string): Promise<WebhookSubscription> {
    const json = await this.service.getById(id);
    return WebhookMapper.fromJsonToEntity(json);
  }

  async create(data: CreateWebhookRequest): Promise<WebhookSubscription> {
    const model = WebhookMapper.toCreateModel(data);
    const json = await this.service.create(model.toJson());
    return WebhookMapper.fromJsonToEntity(json);
  }

  async update(id: string, data: UpdateWebhookRequest): Promise<void> {
    const model = WebhookMapper.toUpdateModel(data);
    await this.service.update(id, model.toJson());
  }

  async remove(id: string): Promise<void> {
    await this.service.remove(id);
  }

  async toggle(id: string): Promise<void> {
    await this.service.toggle(id);
  }

  async rotateSecret(id: string): Promise<WebhookSubscription> {
    const json = await this.service.rotateSecret(id);
    return WebhookMapper.fromJsonToEntity(json);
  }

  async test(id: string, eventType?: string): Promise<WebhookTestResult> {
    const json =
      eventType !== undefined
        ? await this.service.test(id, eventType)
        : await this.service.test(id);
    return WebhookMapper.toTestResultEntity(json);
  }

  // ─── Delivery Logs ─────────────────────────────────────────

  async getDeliveryLogs(params: {
    subscriptionId: string;
    page: number;
    pageSize: number;
    isSuccess?: boolean;
    status?: string;
  }): Promise<{ items: WebhookDeliveryLog[]; totalCount: number }> {
    const result = await this.service.getDeliveryLogs(params);
    return {
      items: result.items.map((json) => WebhookMapper.toDeliveryLogEntity(json)),
      totalCount: result.totalCount,
    };
  }

  async getRecentDeliveries(params?: {
    status?: RecentDeliveryStatusFilter;
    limit?: number;
  }): Promise<{ items: WebhookRecentDeliveryItem[]; totalCount: number }> {
    const result = await this.service.getRecentDeliveries(params);
    const rawItems = Array.isArray(result)
      ? result
      : Array.isArray(result?.items)
        ? result.items
        : [];
    const items = rawItems.map((json) => WebhookMapper.toRecentDeliveryEntity(json));
    const totalCount =
      !Array.isArray(result) && typeof result?.totalCount === "number"
        ? result.totalCount
        : items.length;
    return { items, totalCount };
  }

  async getAuditTimeline(subscriptionId: string, limit = 20): Promise<WebhookAuditEventItem[]> {
    const jsonList = await this.service.getAuditTimeline(subscriptionId, limit);
    return Array.isArray(jsonList)
      ? jsonList.map((json) => WebhookMapper.toAuditEventEntity(json))
      : [];
  }

  // ─── Event Catalog ─────────────────────────────────────────

  async getAvailableEvents(): Promise<WebhookEventType[]> {
    const jsonList = await this.service.getAvailableEvents();
    return jsonList.map((json) => WebhookMapper.toEventTypeEntity(json));
  }

  // ─── Stats ─────────────────────────────────────────────────

  async getDeliveryStats(subscriptionId: string): Promise<WebhookDeliveryStats> {
    const json = await this.service.getDeliveryStats(subscriptionId);
    return WebhookMapper.toDeliveryStatsEntity(json);
  }

  // ─── Analytics & Health ────────────────────────────────────

  async getAnalytics(subscriptionId: string, days: number = 30): Promise<WebhookAnalytics> {
    const json = await this.service.getAnalytics(subscriptionId, days);
    return WebhookMapper.toAnalyticsEntity(json);
  }

  async getHealthSummary(): Promise<WebhookHealthSummary> {
    const json = await this.service.getHealthSummary();
    return WebhookMapper.toHealthSummaryEntity(json);
  }

  async getDashboardSummary(
    params?: WebhookDashboardSummaryParams,
  ): Promise<WebhookDashboardSummary> {
    const json = await this.service.getDashboardSummary(params);
    return WebhookDashboardMapper.toDashboardSummary(json);
  }

  async getOwnerOptions(): Promise<WebhookOwnerOption[]> {
    const json = await this.service.getOwnerOptions();
    return WebhookDashboardMapper.toOwnerOptions(json);
  }

  // ─── Dead Letter Queue ─────────────────────────────────────

  async getDeadLetters(params: {
    subscriptionId: string;
    page: number;
    pageSize: number;
  }): Promise<{ items: WebhookDeliveryLog[]; totalCount: number }> {
    const result = await this.service.getDeadLetters(params);
    return {
      items: result.items.map((json) => WebhookMapper.toDeliveryLogEntity(json)),
      totalCount: result.totalCount,
    };
  }

  async replayDeadLetter(logId: string): Promise<void> {
    await this.service.replayDeadLetter(logId);
  }

  async replayAllDeadLetters(subscriptionId: string): Promise<void> {
    await this.service.replayAllDeadLetters(subscriptionId);
  }

  // ─── Bulk Operations ───────────────────────────────────────

  async bulkToggle(isActive: boolean): Promise<void> {
    await this.service.bulkToggle(isActive);
  }
}
