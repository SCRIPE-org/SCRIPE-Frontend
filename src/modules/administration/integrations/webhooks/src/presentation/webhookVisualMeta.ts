/**
 * Visual metadata resolvers mapping closed Webhook allowlist tokens to
 * governed Lucide icons, Nexus semantic tones, compact numerals, and posture props.
 */
import {
  BarChart3,
  Code2,
  Cpu,
  Database,
  FlaskConical,
  Globe,
  KeyRound,
  Layers,
  Plug,
  Server,
  Shield,
  Smartphone,
  Webhook,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import type { EntityIconTone } from "@core/ui/entity-icon-tile";
import type {
  SecurityPostureCheckItem,
  SecurityPostureRecommendation,
} from "@core/ui/security-posture-card";
import {
  WEBHOOK_USE_CASE_DEFAULTS,
  isWebhookIconColor,
  isWebhookIconKey,
  isWebhookUseCase,
  type WebhookEnvironment,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookUseCase,
} from "../domain/entities/WebhookMetadata";
import type {
  WebhookPostureActionTarget,
  WebhookSecurityPosture,
} from "../domain/entities/WebhookSecurityPosture";

export const WEBHOOK_ICON_MAP: Record<WebhookIconKey, LucideIcon> = {
  server: Server,
  smartphone: Smartphone,
  "bar-chart-3": BarChart3,
  zap: Zap,
  plug: Plug,
  "flask-conical": FlaskConical,
  "key-round": KeyRound,
  shield: Shield,
  globe: Globe,
  database: Database,
  webhook: Webhook,
  "code-2": Code2,
  cpu: Cpu,
  layers: Layers,
};

export function resolveWebhookIcon(
  iconKey?: WebhookIconKey | string | null,
  useCase?: WebhookUseCase | string | null,
): LucideIcon {
  if (isWebhookIconKey(iconKey)) {
    return WEBHOOK_ICON_MAP[iconKey];
  }
  if (isWebhookUseCase(useCase)) {
    return WEBHOOK_ICON_MAP[WEBHOOK_USE_CASE_DEFAULTS[useCase].iconKey];
  }
  return Webhook;
}

export function resolveWebhookIconTone(
  iconColor?: WebhookIconColor | string | null,
  useCase?: WebhookUseCase | string | null,
): EntityIconTone {
  if (isWebhookIconColor(iconColor)) {
    return iconColor;
  }
  if (isWebhookUseCase(useCase)) {
    return WEBHOOK_USE_CASE_DEFAULTS[useCase].iconColor;
  }
  return "slate";
}

export function resolveWebhookEnvironmentBadgeVariant(
  environment?: WebhookEnvironment | string | null,
): "info" | "warning" | "success" {
  switch (environment) {
    case "Staging":
      return "warning";
    case "Development":
      return "success";
    case "Production":
    default:
      return "info";
  }
}

export function formatCompactCount(value: number, language: string): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs < 1000) {
    return new Intl.NumberFormat(resolveIntlLocale(language)).format(Math.round(value));
  }
  const formatted = new Intl.NumberFormat(resolveIntlLocale(language), {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
  return /[\u0590-\u08FF]/.test(formatted) ? `\u2067${formatted}\u2069` : formatted;
}

function resolveChartLocale(language: string): string {
  return language.toLowerCase().startsWith("ar") ? "ar-EG-u-nu-latn" : resolveIntlLocale(language);
}

function parseIsoDateSafe(raw: string): Date | null {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00Z` : raw;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatChartDayTick(value: string, language: string): string {
  const date = parseIsoDateSafe(value);
  if (!date) return value;
  try {
    return new Intl.DateTimeFormat(resolveChartLocale(language), {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return value;
  }
}

export function formatChartFullDate(value: string, language: string): string {
  const date = parseIsoDateSafe(value);
  if (!date) return value;
  try {
    return new Intl.DateTimeFormat(resolveChartLocale(language), {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return value;
  }
}

export function formatChartWeekdayTick(value: string, language: string): string {
  const date = parseIsoDateSafe(value);
  if (!date) return value;
  try {
    return new Intl.DateTimeFormat(resolveChartLocale(language), {
      weekday: "short",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return value;
  }
}

export function getOwnerInitials(displayName: string, fallback?: string | null): string {
  if (fallback && fallback.trim().length > 0) return fallback.trim().slice(0, 2).toUpperCase();
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function formatRetryDelayCompact(
  seconds: number,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) {
    return t("webhooks.flagship.retry.secondsShort", { value: safe });
  }
  if (safe < 3600) {
    return t("webhooks.flagship.retry.minutesShort", { value: Math.round(safe / 60) });
  }
  return t("webhooks.flagship.retry.hoursShort", {
    value: Number((safe / 3600).toFixed(safe % 3600 === 0 ? 0 : 1)),
  });
}

export function formatRelativeTimeCompact(
  isoDate: string | null | undefined,
  language: string,
): string {
  if (!isoDate) return "—";
  const parsed = parseIsoDateSafe(isoDate);
  if (!parsed) return isoDate;
  const diffSec = Math.round((parsed.getTime() - Date.now()) / 1000);
  const absSec = Math.abs(diffSec);
  if (absSec > 7 * 86400) return formatChartDayTick(isoDate, language);
  try {
    const rtf = new Intl.RelativeTimeFormat(resolveChartLocale(language), { numeric: "auto" });
    if (absSec < 60) return rtf.format(diffSec, "second");
    if (absSec < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
    if (absSec < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
    return rtf.format(Math.round(diffSec / 86400), "day");
  } catch {
    return formatChartDayTick(isoDate, language);
  }
}

export function formatLatencyDisplay(
  ms: number | null | undefined,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "—";
  if (ms >= 1000) {
    return t("webhooks.flagship.retry.secondsShort", { value: (ms / 1000).toFixed(1) });
  }
  return `${Math.round(ms)} ${t("webhooks.flagship.kpi.msUnit")}`;
}

export interface MapWebhookPostureOptions {
  readonly actionLabel?: string;
  readonly onAction?: (target: WebhookPostureActionTarget) => void;
}

type WebhookTranslator = (key: string, params?: Record<string, string | number>) => string;

function formatPostureCheckDetail(
  check: WebhookSecurityPosture["checks"][number],
  t: WebhookTranslator,
): string | undefined {
  if (check.status === "restricted") {
    return t("webhooks.flagship.posture.restricted");
  }
  if (check.detailValue == null) return undefined;
  switch (check.id) {
    case "scoped_events":
      return t("webhooks.flagship.posture.units.eventsCount", {
        count: String(check.detailValue),
      });
    case "retry_and_circuit_breaker": {
      const [retries = "", breaker = ""] = String(check.detailValue).split("/");
      return t("webhooks.flagship.posture.units.retriesBreaker", { retries, breaker });
    }
    case "delivery_health":
      return typeof check.detailValue === "number"
        ? t("webhooks.flagship.posture.units.successPct", {
            pct: Number.isInteger(check.detailValue)
              ? check.detailValue
              : check.detailValue.toFixed(1),
          })
        : String(check.detailValue);
    default:
      return String(check.detailValue);
  }
}

export function mapWebhookPostureToCardProps(
  posture: WebhookSecurityPosture,
  t: WebhookTranslator,
  options?: MapWebhookPostureOptions,
) {
  const checks: SecurityPostureCheckItem[] = posture.checks.map((check) => ({
    id: check.id,
    label: t(`webhooks.flagship.posture.checks.${check.id}`),
    status: check.status,
    detail: formatPostureCheckDetail(check, t),
    pointsLabel:
      check.status === "restricted"
        ? undefined
        : t("webhooks.flagship.posture.scoreOf", {
            score: check.earnedPoints,
            max: check.weight,
          }),
  }));

  const scopedEventsCheck = posture.checks.find((c) => c.id === "scoped_events");
  const recommendations: SecurityPostureRecommendation[] = posture.recommendations.map((rec) => {
    const label =
      rec.code === "NARROW_EVENTS" && scopedEventsCheck?.detailValue === 0
        ? t("webhooks.eventsRequired")
        : t(`webhooks.flagship.posture.recommendations.${rec.code}.title`);
    return {
      id: rec.code,
      severity: rec.severity,
      severityLabel: t(`webhooks.flagship.posture.severity.${rec.severity}`),
      label,
      actionLabel: options?.onAction ? options.actionLabel : undefined,
      onAction: options?.onAction ? () => options.onAction?.(rec.actionTarget) : undefined,
    };
  });

  return {
    score: posture.score,
    maxScore: posture.maxScore,
    grade: posture.grade,
    gradeLabel: t(`webhooks.flagship.posture.grades.${posture.grade}`),
    checks,
    recommendations,
  };
}
