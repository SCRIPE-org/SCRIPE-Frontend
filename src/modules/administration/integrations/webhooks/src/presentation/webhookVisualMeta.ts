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
