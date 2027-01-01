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
} from "../entities/Webhook";
import type { RecentDeliveryStatusFilter } from "./IWebhookService";
import type {
  WebhookDashboardSummary,
  WebhookDashboardSummaryParams,
  WebhookOwnerOption,
} from "../entities/WebhookDashboard";
import type { WebhookEnvironment } from "../entities/WebhookMetadata";
import type { CreateWebhookRequest, UpdateWebhookRequest } from "../entities/WebhookRequests";

/**
 * Repository layer implementing client request queries for i webhook.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export interface IWebhookRepository {
  // ─── Subscriptions ─────────────────────────────────────────
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    isActive?: boolean;
    environment?: WebhookEnvironment;
  }): Promise<{ items: WebhookSubscriptionListItem[]; totalCount: number }>;

  getById(id: string): Promise<WebhookSubscription>;

  create(data: CreateWebhookRequest): Promise<WebhookSubscription>;

  update(id: string, data: UpdateWebhookRequest): Promise<void>;

  remove(id: string): Promise<void>;

  toggle(id: string): Promise<void>;

  rotateSecret(id: string): Promise<WebhookSubscription>;

  test(id: string, eventType?: string): Promise<WebhookTestResult>;

  // ─── Delivery Logs ─────────────────────────────────────────
  getDeliveryLogs(params: {
    subscriptionId: string;
    page: number;
    pageSize: number;
    isSuccess?: boolean;
    status?: string;
  }): Promise<{ items: WebhookDeliveryLog[]; totalCount: number }>;

  getRecentDeliveries(params?: {
    status?: RecentDeliveryStatusFilter;
    limit?: number;
  }): Promise<{ items: WebhookRecentDeliveryItem[]; totalCount: number }>;

  getAuditTimeline(subscriptionId: string, limit?: number): Promise<WebhookAuditEventItem[]>;

  // ─── Event Catalog ─────────────────────────────────────────
  getAvailableEvents(): Promise<WebhookEventType[]>;

  // ─── Stats ─────────────────────────────────────────────────
  getDeliveryStats(subscriptionId: string): Promise<WebhookDeliveryStats>;

  // ─── Analytics & Health ────────────────────────────────────
  getAnalytics(subscriptionId: string, days?: number): Promise<WebhookAnalytics>;
  getHealthSummary(): Promise<WebhookHealthSummary>;
  getDashboardSummary(params?: WebhookDashboardSummaryParams): Promise<WebhookDashboardSummary>;
  getOwnerOptions(): Promise<WebhookOwnerOption[]>;

  // ─── Dead Letter Queue ─────────────────────────────────────
  getDeadLetters(params: {
    subscriptionId: string;
    page: number;
    pageSize: number;
  }): Promise<{ items: WebhookDeliveryLog[]; totalCount: number }>;
  replayDeadLetter(logId: string): Promise<void>;
  replayAllDeadLetters(subscriptionId: string): Promise<void>;

  // ─── Bulk Operations ───────────────────────────────────────
  bulkToggle(isActive: boolean): Promise<void>;
}
