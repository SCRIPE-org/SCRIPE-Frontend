/**
 * Webhook Request Payloads
 *
 * Domain-layer request types for webhook mutation operations.
 * Separated from entity definitions per clean architecture rules.
 *
 * @module webhooks/domain
 */

import type {
  WebhookEnvironment,
  WebhookIconColor,
  WebhookIconKey,
  WebhookRetryBackoffStrategy,
  WebhookUseCase,
} from "./WebhookMetadata";

export interface CreateWebhookRequest {
  url: string;
  name?: string | null;
  description?: string;
  environment?: WebhookEnvironment;
  useCase?: WebhookUseCase | null;
  iconKey?: WebhookIconKey | null;
  iconColor?: WebhookIconColor | null;
  ownerUserId?: string | null;
  events: string[];
  scope?: string;
  maxRetries?: number;
  maxConsecutiveFailures?: number;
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
}

/**
 * Domain model representing a Update Webhook Request structure.
 * `environment` is strictly immutable after creation and intentionally omitted.
 * Pass `""` (empty string) to clear `useCase`, `iconKey`, `iconColor`, or `ownerUserId`
 * to `null` on the server; `null` or `undefined` leaves the existing value unchanged.
 */
export interface UpdateWebhookRequest {
  url?: string;
  name?: string | null;
  description?: string;
  useCase?: WebhookUseCase | "" | null;
  iconKey?: WebhookIconKey | "" | null;
  iconColor?: WebhookIconColor | "" | null;
  ownerUserId?: string | null;
  events?: string[];
  scope?: string;
  maxRetries?: number;
  maxConsecutiveFailures?: number;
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
}
