/**
 * Closed Webhook flagship metadata allowlists, environment helpers, and safe host utilities.
 *
 * Mirrors the locked backend allowlists so UI selections and live validation match
 * server-side enforcement without exposing arbitrary CSS, SVG, or URL/token leaks.
 */

export const WEBHOOK_ENVIRONMENTS = ["Production", "Staging", "Development"] as const;
export type WebhookEnvironment = (typeof WEBHOOK_ENVIRONMENTS)[number];

export const WEBHOOK_USE_CASES = [
  "system_integration",
  "mobile_app",
  "analytics",
  "automation",
  "connector",
  "testing",
  "custom",
] as const;
export type WebhookUseCase = (typeof WEBHOOK_USE_CASES)[number];

export const WEBHOOK_ICON_KEYS = [
  "server",
  "smartphone",
  "bar-chart-3",
  "zap",
  "plug",
  "flask-conical",
  "key-round",
  "shield",
  "globe",
  "database",
  "webhook",
  "code-2",
  "cpu",
  "layers",
] as const;
export type WebhookIconKey = (typeof WEBHOOK_ICON_KEYS)[number];

export const WEBHOOK_ICON_COLORS = [
  "lime",
  "sky",
  "violet",
  "amber",
  "emerald",
  "rose",
  "slate",
] as const;
export type WebhookIconColor = (typeof WEBHOOK_ICON_COLORS)[number];

export interface WebhookUseCaseDefault {
  readonly iconKey: WebhookIconKey;
  readonly iconColor: WebhookIconColor;
}

export const WEBHOOK_USE_CASE_DEFAULTS: Record<WebhookUseCase, WebhookUseCaseDefault> = {
  system_integration: { iconKey: "webhook", iconColor: "sky" },
  automation: { iconKey: "zap", iconColor: "lime" },
  mobile_app: { iconKey: "smartphone", iconColor: "emerald" },
  analytics: { iconKey: "bar-chart-3", iconColor: "amber" },
  connector: { iconKey: "plug", iconColor: "violet" },
  testing: { iconKey: "flask-conical", iconColor: "slate" },
  custom: { iconKey: "globe", iconColor: "slate" },
};

export const WEBHOOK_SIGNATURE_HEADER = "X-Webhook-Signature";
export const WEBHOOK_TIMESTAMP_HEADER = "X-Webhook-Timestamp";

export const WEBHOOK_RETRY_STRATEGIES = ["Exponential", "Linear", "Fixed"] as const;
export type WebhookRetryBackoffStrategy = (typeof WEBHOOK_RETRY_STRATEGIES)[number];

export const WEBHOOK_TAG_PATTERN = /^[a-z0-9][a-z0-9._-]*$/;
export const MAX_WEBHOOK_TAGS = 10;
export const MAX_WEBHOOK_TAG_LENGTH = 32;

const RETRY_STRATEGY_SET: ReadonlySet<string> = new Set(WEBHOOK_RETRY_STRATEGIES);

export function isWebhookRetryStrategy(value: unknown): value is WebhookRetryBackoffStrategy {
  return typeof value === "string" && RETRY_STRATEGY_SET.has(value);
}

export function normalizeWebhookTag(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidWebhookTag(tag: string): boolean {
  return tag.length > 0 && tag.length <= MAX_WEBHOOK_TAG_LENGTH && WEBHOOK_TAG_PATTERN.test(tag);
}

/**
 * Computes deterministic per-retry delay offsets (in seconds) matching the backend
 * `WebhookDeliveryEngine` backoff schedule.
 */
export function computeRetryScheduleSeconds(
  maxRetries: number,
  initialDelaySeconds: number,
  maxDelaySeconds: number,
  strategy: WebhookRetryBackoffStrategy,
): number[] {
  if (
    !Number.isFinite(maxRetries) ||
    !Number.isFinite(initialDelaySeconds) ||
    !Number.isFinite(maxDelaySeconds)
  ) {
    return [];
  }
  const safeMaxRetries = Math.min(10, Math.max(0, Math.round(maxRetries)));
  const safeInitial = Math.min(300, Math.max(1, Math.round(initialDelaySeconds)));
  const safeMaxDelay = Math.min(86400, Math.max(safeInitial, Math.round(maxDelaySeconds)));
  const delays: number[] = [];
  for (let attempt = 0; attempt < safeMaxRetries; attempt += 1) {
    let delay = safeInitial;
    if (strategy === "Exponential") {
      delay = safeInitial * 2 ** attempt;
    } else if (strategy === "Linear") {
      delay = safeInitial * (attempt + 1);
    }
    delays.push(Math.min(safeMaxDelay, Math.round(delay)));
  }
  return delays;
}

export function computeTotalRetryDurationSeconds(delays: readonly number[]): number {
  return delays.reduce((sum, sec) => sum + (Number.isFinite(sec) && sec > 0 ? sec : 0), 0);
}

const ENVIRONMENT_SET: ReadonlySet<string> = new Set(WEBHOOK_ENVIRONMENTS);
const USE_CASE_SET: ReadonlySet<string> = new Set(WEBHOOK_USE_CASES);
const ICON_KEY_SET: ReadonlySet<string> = new Set(WEBHOOK_ICON_KEYS);
const ICON_COLOR_SET: ReadonlySet<string> = new Set(WEBHOOK_ICON_COLORS);

export function isWebhookEnvironment(value: unknown): value is WebhookEnvironment {
  return typeof value === "string" && ENVIRONMENT_SET.has(value);
}

export function isWebhookUseCase(value: unknown): value is WebhookUseCase {
  return typeof value === "string" && USE_CASE_SET.has(value);
}

export function isWebhookIconKey(value: unknown): value is WebhookIconKey {
  return typeof value === "string" && ICON_KEY_SET.has(value);
}

export function isWebhookIconColor(value: unknown): value is WebhookIconColor {
  return typeof value === "string" && ICON_COLOR_SET.has(value);
}

export function resolveWebhookOwnerInitials(displayName?: string | null): string {
  const trimmed = displayName?.trim() ?? "";
  if (!trimmed) return "";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

/**
 * Extracts strictly `scheme://host[:port]` (zero path, query string, token, userinfo, or fragment)
 * for dashboard summaries and top-endpoint rankings.
 */
export function extractSafeWebhookHost(rawUrl: string | null | undefined): string {
  const trimmed = rawUrl?.trim() ?? "";
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol !== "https:" && protocol !== "http:") return "";
    if (!parsed.hostname) return "";
    return `${protocol}//${parsed.host.toLowerCase()}`;
  } catch {
    return "";
  }
}
