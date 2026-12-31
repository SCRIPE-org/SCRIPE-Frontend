/**
 * Domain models for Webhook Dashboard Summary and non-PII Owner Options endpoints.
 *
 * Strictly zero signing secrets, zero request headers/payloads, zero query-string URLs,
 * and zero raw database GUIDs.
 */

import type {
  WebhookEnvironment,
  WebhookIconColor,
  WebhookIconKey,
  WebhookUseCase,
} from "./WebhookMetadata";

export interface WebhookOwnerOption {
  /** Encrypted user identifier — never a raw database GUID. */
  readonly userId: string;
  readonly displayName: string;
  readonly initials: string;
}

export interface WebhookDailyDeliveryTrendPoint {
  readonly date: string;
  readonly total?: number;
  readonly delivered: number;
  readonly failed: number;
  readonly avgLatencyMs: number;
}

export interface WebhookTopEndpointItem {
  readonly id: string;
  readonly name?: string;
  /** Strictly `scheme://host[:port]` (zero path/query/token/userinfo). */
  readonly urlHost: string;
  readonly description?: string | null;
  readonly environment: WebhookEnvironment;
  readonly useCase?: WebhookUseCase;
  readonly iconKey?: WebhookIconKey;
  readonly iconColor?: WebhookIconColor;
  readonly deliveriesInPeriod: number;
  readonly deliveredCount: number;
  readonly failedCount: number;
  readonly successRatePct: number;
  readonly sharePct?: number;
  readonly isAutoDisabled: boolean;
}

export interface WebhookEndpointUsageItem {
  readonly subscriptionId: string;
  readonly deliveriesInPeriod: number;
  readonly successRatePct: number;
  readonly failedCount: number;
  readonly consecutiveFailures: number;
  readonly isAutoDisabled: boolean;
}

export interface WebhookDashboardSummary {
  readonly days: number;
  readonly totalEndpoints: number;
  readonly activeEndpoints: number;
  readonly disabledEndpoints: number;
  readonly autoDisabledEndpoints: number;
  readonly totalDeliveriesPeriod: number;
  readonly previousPeriodDeliveries: number;
  /** Null when previous period had 0 deliveries (avoids fake +100%/Infinity deltas). */
  readonly deltaPct: number | null;
  readonly deliveredCount: number;
  readonly failedCount: number;
  readonly deadLetteredCount: number;
  readonly retryingCount: number;
  readonly successRatePct: number;
  readonly avgLatencyMs: number;
  readonly totalEventSubscriptions?: number;
  readonly p95LatencyMs?: number | null;
  /** Percentage-point delta vs previous equal window; null when baseline absent. */
  readonly successRateDeltaPp?: number | null;
  /** Percent delta of failed deliveries vs previous equal window; null when baseline absent. */
  readonly failedDeltaPct?: number | null;
  /** Active endpoint count delta vs previous equal window; null when baseline absent. */
  readonly activeEndpointsDelta?: number | null;
  readonly dailyTrend: WebhookDailyDeliveryTrendPoint[];
  readonly topEndpoints: WebhookTopEndpointItem[];
  readonly perEndpointUsage: WebhookEndpointUsageItem[];
  readonly autoDisabledIds: string[];
}

export interface WebhookDashboardSummaryParams {
  readonly days?: number;
  readonly environment?: WebhookEnvironment;
}
