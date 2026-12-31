// FILE-EXCEPTION: file length
/**
 * Webhook Model (DTO)
 *
 * Represents the raw API response/request shapes for webhooks.
 * Service returns these; Mapper converts them to domain Entities.
 *
 * @module webhooks/data
 */

// ===== JSON Shapes (API contracts) =====

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook subscription json.
 */
export interface WebhookSubscriptionJson {
  id: string;
  scope: string;
  tenantId: string | null;
  tenantName: string | null;
  url: string;
  name?: string | null;
  description: string | null;
  environment?: string | number | null;
  useCase?: string | null;
  iconKey?: string | null;
  iconColor?: string | null;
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
  timeoutSeconds?: number | null;
  retryBackoffStrategy?: string | number | null;
  initialRetryDelaySeconds?: number | null;
  maxRetryDelaySeconds?: number | null;
  deadLetterEnabled?: boolean | null;
  subscribeAllEvents?: boolean | null;
  tags?: string[] | null;
  alertingEnabled?: boolean | null;
  alertFailureRatePercent?: number | null;
  alertWindowMinutes?: number | null;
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
 * Interface defining property specifications, keys types, and structural contract rules for webhook list item json.
 */
export interface WebhookListItemJson {
  id: string;
  scope: string;
  tenantName: string | null;
  url: string;
  name?: string | null;
  description: string | null;
  environment?: string | number | null;
  useCase?: string | null;
  iconKey?: string | null;
  iconColor?: string | null;
  ownerUserId?: string | null;
  ownerName?: string | null;
  ownerInitials?: string | null;
  events: string[];
  isActive: boolean;
  maxRetries?: number | null;
  retryBackoffStrategy?: string | number | null;
  subscribeAllEvents?: boolean | null;
  tags?: string[] | null;
  consecutiveFailures?: number | null;
  maxConsecutiveFailures?: number | null;
  lastDeliveryAt: string | null;
  lastDeliveryStatus: string | null;
  successRate: number;
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook list response json.
 */
export interface WebhookListResponseJson {
  items: WebhookListItemJson[];
  totalCount: number;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook delivery log json.
 */
export interface WebhookDeliveryLogJson {
  id: string;
  eventDeliveryId: string;
  eventType: string;
  payloadJson: string;
  requestUrl: string;
  requestHeaders: string | null;
  httpStatusCode: number;
  responseBody: string | null;
  errorMessage: string | null;
  status: string;
  nextRetryAt: string | null;
  maxAttempts: number;
  attemptNumber: number;
  latencyMs: number;
  isSuccess: boolean;
  createdAt: string;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook delivery log list response json.
 */
export interface WebhookDeliveryLogListResponseJson {
  items: WebhookDeliveryLogJson[];
  totalCount: number;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook delivery stats json.
 */
export interface WebhookDeliveryStatsJson {
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
  successRate: number;
  averageLatencyMs: number;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook event type json.
 */
export interface WebhookEventTypeJson {
  key: string;
  category: string;
  description: string;
  samplePayloadJson?: string | null;
}

export interface WebhookRecentDeliveryJson {
  id?: string | null;
  subscriptionId?: string | null;
  endpointName?: string | null;
  endpointUrlHost?: string | null;
  eventType?: string | null;
  status?: string | null;
  httpStatusCode?: number | null;
  attemptNumber?: number | null;
  maxAttempts?: number | null;
  latencyMs?: number | null;
  isSuccess?: boolean | null;
  errorMessage?: string | null;
  createdAt?: string | null;
}

export interface WebhookRecentDeliveryListResponseJson {
  items?: WebhookRecentDeliveryJson[] | null;
  totalCount?: number | null;
}

export interface WebhookAuditEventJson {
  id?: string | null;
  action?: string | null;
  actorName?: string | null;
  actorInitials?: string | null;
  summary?: string | null;
  occurredAt?: string | null;
  details?: string | null;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook test result json.
 */
export interface WebhookTestResultJson {
  isSuccess: boolean;
  statusCode: number;
  latencyMs: number;
  responsePreview: string | null;
  errorMessage: string | null;
}

// ===== Analytics & Health JSON Shapes =====

/**
 * Interface defining property specifications, keys types, and structural contract rules for daily delivery stats json.
 */
export interface DailyDeliveryStatsJson {
  date: string;
  total: number;
  delivered: number;
  failed: number;
  avgLatencyMs: number;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook analytics json.
 */
export interface WebhookAnalyticsJson {
  successRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalEvents: number;
  deliveredEvents: number;
  failedEvents: number;
  deadLetteredCount: number;
  retryingCount: number;
  dailyStats: DailyDeliveryStatsJson[];
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for webhook health summary json.
 */
export interface WebhookHealthSummaryJson {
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

export interface WebhookOwnerOptionJson {
  userId?: string | null;
  displayName?: string | null;
  initials?: string | null;
}

export interface WebhookDailyDeliveryTrendPointJson {
  date?: string | null;
  total?: number | null;
  delivered?: number | null;
  failed?: number | null;
  avgLatencyMs?: number | null;
}

export interface WebhookTopEndpointItemJson {
  id?: string | null;
  name?: string | null;
  urlHost?: string | null;
  description?: string | null;
  environment?: string | number | null;
  useCase?: string | null;
  iconKey?: string | null;
  iconColor?: string | null;
  deliveriesInPeriod?: number | null;
  deliveredCount?: number | null;
  failedCount?: number | null;
  successRatePct?: number | null;
  sharePct?: number | null;
  isAutoDisabled?: boolean | null;
}

export interface WebhookEndpointUsageItemJson {
  subscriptionId?: string | null;
  deliveriesInPeriod?: number | null;
  successRatePct?: number | null;
  failedCount?: number | null;
  consecutiveFailures?: number | null;
  isAutoDisabled?: boolean | null;
}

export interface WebhookDashboardSummaryJson {
  days?: number | null;
  totalEndpoints?: number | null;
  activeEndpoints?: number | null;
  disabledEndpoints?: number | null;
  autoDisabledEndpoints?: number | null;
  totalDeliveriesPeriod?: number | null;
  previousPeriodDeliveries?: number | null;
  deltaPct?: number | null;
  deliveredCount?: number | null;
  failedCount?: number | null;
  deadLetteredCount?: number | null;
  retryingCount?: number | null;
  successRatePct?: number | null;
  avgLatencyMs?: number | null;
  totalEventSubscriptions?: number | null;
  p95LatencyMs?: number | null;
  successRateDeltaPp?: number | null;
  failedDeltaPct?: number | null;
  activeEndpointsDelta?: number | null;
  dailyTrend?: WebhookDailyDeliveryTrendPointJson[] | null;
  topEndpoints?: WebhookTopEndpointItemJson[] | null;
  perEndpointUsage?: WebhookEndpointUsageItemJson[] | null;
  autoDisabledIds?: string[] | null;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for create webhook json.
 */
export interface CreateWebhookJson {
  url: string;
  name?: string | null;
  description?: string;
  environment?: string;
  useCase?: string | null;
  iconKey?: string | null;
  iconColor?: string | null;
  ownerUserId?: string | null;
  events: string[];
  scope?: string;
  maxRetries?: number;
  maxConsecutiveFailures?: number;
  timeoutSeconds?: number;
  retryBackoffStrategy?: string;
  initialRetryDelaySeconds?: number;
  maxRetryDelaySeconds?: number;
  deadLetterEnabled?: boolean;
  subscribeAllEvents?: boolean;
  tags?: string[];
  alertingEnabled?: boolean;
  alertFailureRatePercent?: number;
  alertWindowMinutes?: number;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for update webhook json.
 * Pass `""` (empty string) to clear optional fields (`useCase`, `iconKey`, `iconColor`, `ownerUserId`)
 * to `null` on the server; `null` or `undefined` omits/leaves unchanged.
 */
export interface UpdateWebhookJson {
  url?: string;
  name?: string | null;
  description?: string;
  useCase?: string | null;
  iconKey?: string | null;
  iconColor?: string | null;
  ownerUserId?: string | null;
  events?: string[];
  scope?: string;
  maxRetries?: number;
  maxConsecutiveFailures?: number;
  timeoutSeconds?: number;
  retryBackoffStrategy?: string;
  initialRetryDelaySeconds?: number;
  maxRetryDelaySeconds?: number;
  deadLetterEnabled?: boolean;
  subscribeAllEvents?: boolean;
  tags?: string[];
  alertingEnabled?: boolean;
  alertFailureRatePercent?: number;
  alertWindowMinutes?: number;
}

// ===== Model Classes =====

/**
 * Webhook Subscription Model
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class WebhookSubscriptionModel {
  constructor(
    public readonly id: string,
    public readonly scope: string,
    public readonly tenantId: string | null,
    public readonly tenantName: string | null,
    public readonly url: string,
    public readonly description: string | null,
    public readonly events: string[],
    public readonly isActive: boolean,
    public readonly secret: string,
    public readonly hasPreviousSecret: boolean,
    public readonly previousSecretExpiresAt: string | null,
    public readonly maxRetries: number,
    public readonly consecutiveFailures: number,
    public readonly maxConsecutiveFailures: number,
    public readonly lastDeliveryAt: string | null,
    public readonly lastDeliveryStatus: string | null,
    public readonly totalDeliveries: number,
    public readonly successfulDeliveries: number,
    public readonly failedDeliveries: number,
    public readonly successRate: number,
    public readonly createdAt: string,
    public readonly modifiedAt: string | null,
    public readonly name?: string | null,
    public readonly environment?: string | number | null,
    public readonly useCase?: string | null,
    public readonly iconKey?: string | null,
    public readonly iconColor?: string | null,
    public readonly ownerUserId?: string | null,
    public readonly ownerName?: string | null,
    public readonly ownerEmail?: string | null,
    public readonly ownerInitials?: string | null,
    public readonly timeoutSeconds?: number | null,
    public readonly retryBackoffStrategy?: string | number | null,
    public readonly initialRetryDelaySeconds?: number | null,
    public readonly maxRetryDelaySeconds?: number | null,
    public readonly deadLetterEnabled?: boolean | null,
    public readonly subscribeAllEvents?: boolean | null,
    public readonly tags?: string[] | null,
    public readonly alertingEnabled?: boolean | null,
    public readonly alertFailureRatePercent?: number | null,
    public readonly alertWindowMinutes?: number | null,
  ) {}

  static fromJson(json: WebhookSubscriptionJson): WebhookSubscriptionModel {
    return new WebhookSubscriptionModel(
      json.id,
      json.scope,
      json.tenantId,
      json.tenantName,
      json.url,
      json.description,
      json.events,
      json.isActive,
      json.secret,
      json.hasPreviousSecret,
      json.previousSecretExpiresAt,
      json.maxRetries,
      json.consecutiveFailures,
      json.maxConsecutiveFailures,
      json.lastDeliveryAt,
      json.lastDeliveryStatus,
      json.totalDeliveries,
      json.successfulDeliveries,
      json.failedDeliveries,
      json.successRate,
      json.createdAt,
      json.modifiedAt,
      json.name,
      json.environment,
      json.useCase,
      json.iconKey,
      json.iconColor,
      json.ownerUserId,
      json.ownerName,
      json.ownerEmail,
      json.ownerInitials,
      json.timeoutSeconds,
      json.retryBackoffStrategy,
      json.initialRetryDelaySeconds,
      json.maxRetryDelaySeconds,
      json.deadLetterEnabled,
      json.subscribeAllEvents,
      json.tags,
      json.alertingEnabled,
      json.alertFailureRatePercent,
      json.alertWindowMinutes,
    );
  }

  toJson(): WebhookSubscriptionJson {
    return {
      id: this.id,
      scope: this.scope,
      tenantId: this.tenantId,
      tenantName: this.tenantName,
      url: this.url,
      name: this.name,
      description: this.description,
      environment: this.environment,
      useCase: this.useCase,
      iconKey: this.iconKey,
      iconColor: this.iconColor,
      ownerUserId: this.ownerUserId,
      ownerName: this.ownerName,
      ownerEmail: this.ownerEmail,
      ownerInitials: this.ownerInitials,
      events: this.events,
      isActive: this.isActive,
      secret: this.secret,
      hasPreviousSecret: this.hasPreviousSecret,
      previousSecretExpiresAt: this.previousSecretExpiresAt,
      maxRetries: this.maxRetries,
      consecutiveFailures: this.consecutiveFailures,
      maxConsecutiveFailures: this.maxConsecutiveFailures,
      timeoutSeconds: this.timeoutSeconds,
      retryBackoffStrategy: this.retryBackoffStrategy,
      initialRetryDelaySeconds: this.initialRetryDelaySeconds,
      maxRetryDelaySeconds: this.maxRetryDelaySeconds,
      deadLetterEnabled: this.deadLetterEnabled,
      subscribeAllEvents: this.subscribeAllEvents,
      tags: this.tags,
      alertingEnabled: this.alertingEnabled,
      alertFailureRatePercent: this.alertFailureRatePercent,
      alertWindowMinutes: this.alertWindowMinutes,
      lastDeliveryAt: this.lastDeliveryAt,
      lastDeliveryStatus: this.lastDeliveryStatus,
      totalDeliveries: this.totalDeliveries,
      successfulDeliveries: this.successfulDeliveries,
      failedDeliveries: this.failedDeliveries,
      successRate: this.successRate,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}

/**
 * Webhook List Item Model
 */
export class WebhookListItemModel {
  constructor(
    public readonly id: string,
    public readonly scope: string,
    public readonly tenantName: string | null,
    public readonly url: string,
    public readonly description: string | null,
    public readonly events: string[],
    public readonly isActive: boolean,
    public readonly lastDeliveryAt: string | null,
    public readonly lastDeliveryStatus: string | null,
    public readonly successRate: number,
    public readonly totalDeliveries: number,
    public readonly successfulDeliveries: number,
    public readonly failedDeliveries: number,
    public readonly name?: string | null,
    public readonly environment?: string | number | null,
    public readonly useCase?: string | null,
    public readonly iconKey?: string | null,
    public readonly iconColor?: string | null,
    public readonly ownerUserId?: string | null,
    public readonly ownerName?: string | null,
    public readonly ownerInitials?: string | null,
    public readonly maxRetries?: number | null,
    public readonly retryBackoffStrategy?: string | number | null,
    public readonly subscribeAllEvents?: boolean | null,
    public readonly tags?: string[] | null,
    public readonly consecutiveFailures?: number | null,
    public readonly maxConsecutiveFailures?: number | null,
  ) {}

  static fromJson(json: WebhookListItemJson): WebhookListItemModel {
    return new WebhookListItemModel(
      json.id,
      json.scope,
      json.tenantName ?? null,
      json.url ?? "",
      json.description,
      json.events,
      json.isActive,
      json.lastDeliveryAt,
      json.lastDeliveryStatus,
      json.successRate,
      json.totalDeliveries,
      json.successfulDeliveries,
      json.failedDeliveries,
      json.name,
      json.environment,
      json.useCase,
      json.iconKey,
      json.iconColor,
      json.ownerUserId,
      json.ownerName,
      json.ownerInitials,
      json.maxRetries,
      json.retryBackoffStrategy,
      json.subscribeAllEvents,
      json.tags,
      json.consecutiveFailures,
      json.maxConsecutiveFailures,
    );
  }
}

/**
 * Create webhook request model
 */
export class CreateWebhookModel {
  constructor(
    public readonly url: string,
    public readonly events: string[],
    public readonly description?: string,
    public readonly scope?: string,
    public readonly maxRetries?: number,
    public readonly maxConsecutiveFailures?: number,
    public readonly name?: string | null,
    public readonly environment?: string,
    public readonly useCase?: string | null,
    public readonly iconKey?: string | null,
    public readonly iconColor?: string | null,
    public readonly ownerUserId?: string | null,
    public readonly timeoutSeconds?: number,
    public readonly retryBackoffStrategy?: string,
    public readonly initialRetryDelaySeconds?: number,
    public readonly maxRetryDelaySeconds?: number,
    public readonly deadLetterEnabled?: boolean,
    public readonly subscribeAllEvents?: boolean,
    public readonly tags?: string[],
    public readonly alertingEnabled?: boolean,
    public readonly alertFailureRatePercent?: number,
    public readonly alertWindowMinutes?: number,
  ) {}

  toJson(): CreateWebhookJson {
    return {
      url: this.url,
      name: this.name,
      description: this.description,
      environment: this.environment,
      useCase: this.useCase,
      iconKey: this.iconKey,
      iconColor: this.iconColor,
      ownerUserId: this.ownerUserId,
      events: this.events,
      scope: this.scope,
      maxRetries: this.maxRetries,
      maxConsecutiveFailures: this.maxConsecutiveFailures,
      timeoutSeconds: this.timeoutSeconds,
      retryBackoffStrategy: this.retryBackoffStrategy,
      initialRetryDelaySeconds: this.initialRetryDelaySeconds,
      maxRetryDelaySeconds: this.maxRetryDelaySeconds,
      deadLetterEnabled: this.deadLetterEnabled,
      subscribeAllEvents: this.subscribeAllEvents,
      tags: this.tags,
      alertingEnabled: this.alertingEnabled,
      alertFailureRatePercent: this.alertFailureRatePercent,
      alertWindowMinutes: this.alertWindowMinutes,
    };
  }
}

/**
 * Update webhook request model
 */
export class UpdateWebhookModel {
  constructor(
    public readonly url?: string,
    public readonly description?: string,
    public readonly events?: string[],
    public readonly scope?: string,
    public readonly maxRetries?: number,
    public readonly maxConsecutiveFailures?: number,
    public readonly name?: string | null,
    public readonly useCase?: string | null,
    public readonly iconKey?: string | null,
    public readonly iconColor?: string | null,
    public readonly ownerUserId?: string | null,
    public readonly timeoutSeconds?: number,
    public readonly retryBackoffStrategy?: string,
    public readonly initialRetryDelaySeconds?: number,
    public readonly maxRetryDelaySeconds?: number,
    public readonly deadLetterEnabled?: boolean,
    public readonly subscribeAllEvents?: boolean,
    public readonly tags?: string[],
    public readonly alertingEnabled?: boolean,
    public readonly alertFailureRatePercent?: number,
    public readonly alertWindowMinutes?: number,
  ) {}

  toJson(): UpdateWebhookJson {
    return {
      url: this.url,
      name: this.name,
      description: this.description,
      useCase: this.useCase,
      iconKey: this.iconKey,
      iconColor: this.iconColor,
      ownerUserId: this.ownerUserId,
      events: this.events,
      scope: this.scope,
      maxRetries: this.maxRetries,
      maxConsecutiveFailures: this.maxConsecutiveFailures,
      timeoutSeconds: this.timeoutSeconds,
      retryBackoffStrategy: this.retryBackoffStrategy,
      initialRetryDelaySeconds: this.initialRetryDelaySeconds,
      maxRetryDelaySeconds: this.maxRetryDelaySeconds,
      deadLetterEnabled: this.deadLetterEnabled,
      subscribeAllEvents: this.subscribeAllEvents,
      tags: this.tags,
      alertingEnabled: this.alertingEnabled,
      alertFailureRatePercent: this.alertFailureRatePercent,
      alertWindowMinutes: this.alertWindowMinutes,
    };
  }
}
