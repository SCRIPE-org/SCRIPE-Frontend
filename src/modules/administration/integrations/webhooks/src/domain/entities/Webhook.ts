// FILE-EXCEPTION: file length
/**
 * Webhook Entities — Domain types for the webhook management module.
 *
 * Classes with getters and domain logic.
 * Request payloads are in WebhookRequests.ts.
 *
 * @module webhooks/domain
 */

// ─── Delivery Status Type ──────────────────────────────────────
import type {
  WebhookEnvironment,
  WebhookIconColor,
  WebhookIconKey,
  WebhookRetryBackoffStrategy,
  WebhookUseCase,
} from "./WebhookMetadata";

/**
 * Domain model representing a Delivery Status structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export type DeliveryStatus = "Pending" | "Delivered" | "Retrying" | "DeadLettered" | "Failed";

// ─── Subscription Data ─────────────────────────────────────────

/**
 * Domain model representing a Webhook Subscription Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface WebhookSubscriptionData {
  id: string;
  scope: string;
  tenantId: string | null;
  tenantName: string | null;
  url: string;
  name?: string | null;
  description: string | null;
  environment?: WebhookEnvironment;
  useCase?: WebhookUseCase | null;
  iconKey?: WebhookIconKey | null;
  iconColor?: WebhookIconColor | null;
  ownerUserId?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  ownerInitials?: string | null;
  events: string[];
  isActive: boolean;
  secret: string;
  hasPreviousSecret: boolean;
  previousSecretExpiresAt: string | null;
  maxRetries: number;
  consecutiveFailures: number;
  maxConsecutiveFailures: number;
  timeoutSeconds?: number;
  retryBackoffStrategy?: WebhookRetryBackoffStrategy;
  initialRetryDelaySeconds?: number;
  maxRetryDelaySeconds?: number;
  deadLetterEnabled?: boolean;
  subscribeAllEvents?: boolean;
  tags?: string[];
  alertingEnabled?: boolean;
  alertFailureRatePercent?: number;
  alertWindowMinutes?: number;
  lastDeliveryAt: string | null;
  lastDeliveryStatus: string | null;
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
  successRate: number;
  createdAt: string;
  modifiedAt: string | null;
}

/**
 * Webhook Subscription Entity
 */
export class WebhookSubscription {
  constructor(private readonly data: WebhookSubscriptionData) {}

  get id(): string {
    return this.data.id;
  }
  get scope(): string {
    return this.data.scope;
  }
  get tenantId(): string | null {
    return this.data.tenantId;
  }
  get tenantName(): string | null {
    return this.data.tenantName;
  }
  get url(): string {
    return this.data.url;
  }
  get name(): string | null | undefined {
    return this.data.name;
  }
  get description(): string | null {
    return this.data.description;
  }
  get environment(): WebhookEnvironment | undefined {
    return this.data.environment;
  }
  get useCase(): WebhookUseCase | null | undefined {
    return this.data.useCase;
  }
  get iconKey(): WebhookIconKey | null | undefined {
    return this.data.iconKey;
  }
  get iconColor(): WebhookIconColor | null | undefined {
    return this.data.iconColor;
  }
  get ownerUserId(): string | null | undefined {
    return this.data.ownerUserId;
  }
  get ownerName(): string | null | undefined {
    return this.data.ownerName;
  }
  get ownerEmail(): string | null | undefined {
    return this.data.ownerEmail;
  }
  get ownerInitials(): string | null | undefined {
    return this.data.ownerInitials;
  }
  get events(): string[] {
    return this.data.events;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get secret(): string {
    return this.data.secret;
  }
  get hasPreviousSecret(): boolean {
    return this.data.hasPreviousSecret;
  }
  get previousSecretExpiresAt(): string | null {
    return this.data.previousSecretExpiresAt;
  }
  get maxRetries(): number {
    return this.data.maxRetries;
  }
  get consecutiveFailures(): number {
    return this.data.consecutiveFailures;
  }
  get maxConsecutiveFailures(): number {
    return this.data.maxConsecutiveFailures;
  }
  get timeoutSeconds(): number {
    return this.data.timeoutSeconds ?? 30;
  }
  get retryBackoffStrategy(): WebhookRetryBackoffStrategy {
    return this.data.retryBackoffStrategy ?? "Exponential";
  }
  get initialRetryDelaySeconds(): number {
    return this.data.initialRetryDelaySeconds ?? 10;
  }
  get maxRetryDelaySeconds(): number {
    return this.data.maxRetryDelaySeconds ?? 1800;
  }
  get deadLetterEnabled(): boolean {
    return this.data.deadLetterEnabled ?? true;
  }
  get subscribeAllEvents(): boolean {
    return this.data.subscribeAllEvents ?? false;
  }
  get tags(): string[] {
    return this.data.tags ?? [];
  }
  get alertingEnabled(): boolean {
    return this.data.alertingEnabled ?? false;
  }
  get alertFailureRatePercent(): number {
    return this.data.alertFailureRatePercent ?? 5;
  }
  get alertWindowMinutes(): number {
    return this.data.alertWindowMinutes ?? 15;
  }
  get lastDeliveryAt(): string | null {
    return this.data.lastDeliveryAt;
  }
  get lastDeliveryStatus(): string | null {
    return this.data.lastDeliveryStatus;
  }
  get totalDeliveries(): number {
    return this.data.totalDeliveries;
  }
  get successfulDeliveries(): number {
    return this.data.successfulDeliveries;
  }
  get failedDeliveries(): number {
    return this.data.failedDeliveries;
  }
  get successRate(): number {
    return this.data.successRate;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }
  get modifiedAt(): string | null {
    return this.data.modifiedAt;
  }

  // ===== Domain Logic =====

  /** Whether auto-disabled due to consecutive failures reaching the limit */
  get isAutoDisabled(): boolean {
    return this.consecutiveFailures >= this.maxConsecutiveFailures;
  }

  /** Display name: explicit name, else description if present, otherwise the URL */
  get displayName(): string {
    return this.data.name || this.description || this.url;
  }

  /** Number of subscribed events */
  get eventCount(): number {
    return this.events.length;
  }

  /** Whether the secret is being rotated (grace period active) */
  get isRotatingSecret(): boolean {
    return this.hasPreviousSecret && this.previousSecretExpiresAt !== null;
  }

  /** Human-readable scope label */
  get scopeLabel(): string {
    switch (this.scope) {
      case "platform_only":
        return "Platform Only";
      case "all_tenants":
        return "All Tenants";
      case "tenant_only":
        return "Tenant Only";
      case "tenant_with_children":
        return "Tenant + Children";
      default:
        return this.scope;
    }
  }

  copyWith(updates: Partial<WebhookSubscriptionData>): WebhookSubscription {
    return new WebhookSubscription({
      ...this.data,
      ...updates,
    } as WebhookSubscriptionData);
  }
}

// ─── Subscription List Item ─────────────────────────────────────

/**
 * Domain model representing a Webhook Subscription List Item Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface WebhookSubscriptionListItemData {
  id: string;
  scope: string;
  tenantName: string | null;
  url: string;
  name?: string | null;
  description: string | null;
  environment?: WebhookEnvironment;
  useCase?: WebhookUseCase | null;
  iconKey?: WebhookIconKey | null;
  iconColor?: WebhookIconColor | null;
  ownerUserId?: string | null;
  ownerName?: string | null;
  ownerInitials?: string | null;
  events: string[];
  isActive: boolean;
  maxRetries?: number;
  retryBackoffStrategy?: WebhookRetryBackoffStrategy;
  subscribeAllEvents?: boolean;
  tags?: string[];
  consecutiveFailures?: number;
  maxConsecutiveFailures?: number;
  lastDeliveryAt: string | null;
  lastDeliveryStatus: string | null;
  successRate: number;
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
}

/**
 * Webhook Subscription List Item Entity
 */
export class WebhookSubscriptionListItem {
  constructor(private readonly data: WebhookSubscriptionListItemData) {}

  get id(): string {
    return this.data.id;
  }
  get scope(): string {
    return this.data.scope;
  }
  get tenantName(): string | null {
    return this.data.tenantName;
  }
  get url(): string {
    return this.data.url;
  }
  get name(): string | null | undefined {
    return this.data.name;
  }
  get description(): string | null {
    return this.data.description;
  }
  get environment(): WebhookEnvironment | undefined {
    return this.data.environment;
  }
  get useCase(): WebhookUseCase | null | undefined {
    return this.data.useCase;
  }
  get iconKey(): WebhookIconKey | null | undefined {
    return this.data.iconKey;
  }
  get iconColor(): WebhookIconColor | null | undefined {
    return this.data.iconColor;
  }
  get ownerUserId(): string | null | undefined {
    return this.data.ownerUserId;
  }
  get ownerName(): string | null | undefined {
    return this.data.ownerName;
  }
  get ownerInitials(): string | null | undefined {
    return this.data.ownerInitials;
  }
  get events(): string[] {
    return this.data.events;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get maxRetries(): number {
    return this.data.maxRetries ?? 3;
  }
  get retryBackoffStrategy(): WebhookRetryBackoffStrategy {
    return this.data.retryBackoffStrategy ?? "Exponential";
  }
  get subscribeAllEvents(): boolean {
    return this.data.subscribeAllEvents ?? false;
  }
  get tags(): string[] {
    return this.data.tags ?? [];
  }
  get consecutiveFailures(): number {
    return this.data.consecutiveFailures ?? 0;
  }
  get maxConsecutiveFailures(): number {
    return this.data.maxConsecutiveFailures ?? 10;
  }
  get lastDeliveryAt(): string | null {
    return this.data.lastDeliveryAt;
  }
  get lastDeliveryStatus(): string | null {
    return this.data.lastDeliveryStatus;
  }
  get successRate(): number {
    return this.data.successRate;
  }
  get totalDeliveries(): number {
    return this.data.totalDeliveries;
  }
  get successfulDeliveries(): number {
    return this.data.successfulDeliveries;
  }
  get failedDeliveries(): number {
    return this.data.failedDeliveries;
  }

  // ===== Domain Logic =====

  get displayName(): string {
    return this.data.name || this.description || this.url;
  }

  get isAutoDisabled(): boolean {
    return !this.isActive && this.lastDeliveryStatus === "Auto-disabled";
  }

  /** Human-readable scope label */
  get scopeLabel(): string {
    switch (this.scope) {
      case "platform_only":
        return "Platform Only";
      case "all_tenants":
        return "All Tenants";
      case "tenant_only":
        return "Tenant Only";
      case "tenant_with_children":
        return "Tenant + Children";
      default:
        return this.scope;
    }
  }
}

// ─── Delivery Log ──────────────────────────────────────────────

/**
 * Domain model representing a Webhook Delivery Log Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface WebhookDeliveryLogData {
  id: string;
  eventDeliveryId: string;
  eventType: string;
  payloadJson: string;
  requestUrl: string;
  requestHeaders: string | null;
  httpStatusCode: number;
  responseBody: string | null;
  errorMessage: string | null;
  status: DeliveryStatus;
  nextRetryAt: string | null;
  maxAttempts: number;
  attemptNumber: number;
  latencyMs: number;
  isSuccess: boolean;
  createdAt: string;
}

/**
 * Webhook Delivery Log Entity — enhanced with persistent retry fields
 */
export class WebhookDeliveryLog {
  constructor(private readonly data: WebhookDeliveryLogData) {}

  get id(): string {
    return this.data.id;
  }
  get eventDeliveryId(): string {
    return this.data.eventDeliveryId;
  }
  get eventType(): string {
    return this.data.eventType;
  }
  get payloadJson(): string {
    return this.data.payloadJson;
  }
  get requestUrl(): string {
    return this.data.requestUrl;
  }
  get requestHeaders(): string | null {
    return this.data.requestHeaders;
  }
  get httpStatusCode(): number {
    return this.data.httpStatusCode;
  }
  get responseBody(): string | null {
    return this.data.responseBody;
  }
  get errorMessage(): string | null {
    return this.data.errorMessage;
  }
  get status(): DeliveryStatus {
    return this.data.status;
  }
  get nextRetryAt(): string | null {
    return this.data.nextRetryAt;
  }
  get maxAttempts(): number {
    return this.data.maxAttempts;
  }
  get attemptNumber(): number {
    return this.data.attemptNumber;
  }
  get latencyMs(): number {
    return this.data.latencyMs;
  }
  get isSuccess(): boolean {
    return this.data.isSuccess;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }

  // ===== Domain Logic =====

  /** Whether this delivery is waiting for retry */
  get isPendingRetry(): boolean {
    return this.status === "Retrying" && this.nextRetryAt !== null;
  }

  /** Whether this delivery has been permanently failed */
  get isDeadLettered(): boolean {
    return this.status === "DeadLettered";
  }

  /** Whether this can be replayed (only dead-lettered items) */
  get canReplay(): boolean {
    return this.status === "DeadLettered";
  }

  /** Status color for UI badges */
  get statusColor(): "success" | "warning" | "error" | "default" {
    switch (this.status) {
      case "Delivered":
        return "success";
      case "Retrying":
        return "warning";
      case "DeadLettered":
      case "Failed":
        return "error";
      default:
        return "default";
    }
  }
}

// ─── Stats ─────────────────────────────────────────────────────

/**
 * Webhook Delivery Stats Entity
 */
export class WebhookDeliveryStats {
  constructor(
    public readonly totalDeliveries: number,
    public readonly successfulDeliveries: number,
    public readonly failedDeliveries: number,
    public readonly successRate: number,
    public readonly averageLatencyMs: number,
  ) {}
}

// ─── Analytics ─────────────────────────────────────────────────

/**
 * Domain model representing a Daily Delivery Stats structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface DailyDeliveryStats {
  date: string;
  total: number;
  delivered: number;
  failed: number;
  avgLatencyMs: number;
}

/**
 * Domain model representing a Webhook Analytics Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface WebhookAnalyticsData {
  successRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalEvents: number;
  deliveredEvents: number;
  failedEvents: number;
  deadLetteredCount: number;
  retryingCount: number;
  dailyStats: DailyDeliveryStats[];
}

/**
 * Webhook Analytics Entity — delivery performance metrics for a subscription
 */
export class WebhookAnalytics {
  constructor(private readonly data: WebhookAnalyticsData) {}

  get successRate(): number {
    return this.data.successRate;
  }
  get avgLatencyMs(): number {
    return this.data.avgLatencyMs;
  }
  get p95LatencyMs(): number {
    return this.data.p95LatencyMs;
  }
  get totalEvents(): number {
    return this.data.totalEvents;
  }
  get deliveredEvents(): number {
    return this.data.deliveredEvents;
  }
  get failedEvents(): number {
    return this.data.failedEvents;
  }
  get deadLetteredCount(): number {
    return this.data.deadLetteredCount;
  }
  get retryingCount(): number {
    return this.data.retryingCount;
  }
  get dailyStats(): DailyDeliveryStats[] {
    return this.data.dailyStats;
  }
}

// ─── Health Summary ────────────────────────────────────────────

/**
 * Domain model representing a Webhook Health Summary Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface WebhookHealthSummaryData {
  activeEndpoints: number;
  disabledEndpoints: number;
  autoDisabledEndpoints: number;
  systemSuccessRate: number;
  last24hTotal: number;
  last24hDelivered: number;
  last24hFailed: number;
  totalDeadLettered: number;
  totalRetrying: number;
  avgLatencyMs: number;
}

/**
 * Webhook Health Summary Entity — system-wide webhook dashboard data
 */
export class WebhookHealthSummary {
  constructor(private readonly data: WebhookHealthSummaryData) {}

  get activeEndpoints(): number {
    return this.data.activeEndpoints;
  }
  get disabledEndpoints(): number {
    return this.data.disabledEndpoints;
  }
  get autoDisabledEndpoints(): number {
    return this.data.autoDisabledEndpoints;
  }
  get systemSuccessRate(): number {
    return this.data.systemSuccessRate;
  }
  get last24hTotal(): number {
    return this.data.last24hTotal;
  }
  get last24hDelivered(): number {
    return this.data.last24hDelivered;
  }
  get last24hFailed(): number {
    return this.data.last24hFailed;
  }
  get totalDeadLettered(): number {
    return this.data.totalDeadLettered;
  }
  get totalRetrying(): number {
    return this.data.totalRetrying;
  }
  get avgLatencyMs(): number {
    return this.data.avgLatencyMs;
  }

  /** Total endpoints (active + disabled) */
  get totalEndpoints(): number {
    return this.activeEndpoints + this.disabledEndpoints;
  }

  /** Whether there are entries needing attention */
  get hasAlerts(): boolean {
    return this.totalDeadLettered > 0 || this.autoDisabledEndpoints > 0;
  }
}

// ─── Event Catalog ─────────────────────────────────────────────

/**
 * Webhook Event Type Entity
 */
export class WebhookEventType {
  constructor(
    public readonly key: string,
    public readonly category: string,
    public readonly description: string,
    public readonly samplePayloadJson?: string | null,
  ) {}
}

/**
 * Cross-endpoint recent delivery record (zero signing secrets or raw headers).
 */
export interface WebhookRecentDeliveryItem {
  readonly id: string;
  readonly subscriptionId: string;
  readonly endpointName: string | null;
  readonly endpointUrlHost: string;
  readonly eventType: string;
  readonly status: DeliveryStatus;
  readonly httpStatusCode: number;
  readonly attemptNumber: number;
  readonly maxAttempts: number;
  readonly latencyMs: number;
  readonly isSuccess: boolean;
  readonly errorMessage: string | null;
  readonly createdAt: string;
}

/**
 * Tenant-scoped webhook lifecycle audit timeline record.
 */
export interface WebhookAuditEventItem {
  readonly id: string;
  readonly action: string;
  readonly actorName: string | null;
  readonly actorInitials: string | null;
  readonly summary: string;
  readonly occurredAt: string;
  readonly details: string | null;
}

// ─── Test Result ───────────────────────────────────────────────

/**
 * Webhook Test Result Entity
 */
export class WebhookTestResult {
  constructor(
    public readonly isSuccess: boolean,
    public readonly statusCode: number,
    public readonly latencyMs: number,
    public readonly responsePreview: string | null,
    public readonly errorMessage: string | null,
  ) {}
}

// ─── List Response ─────────────────────────────────────────────

/**
 * Domain model representing a Webhook List Response structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface WebhookListResponse {
  items: WebhookSubscriptionListItem[];
  totalCount: number;
}
