/**
 * Presentation helpers mapping closed API Key metadata allowlists and deterministic
 * Security Posture results to Lucide icons, Nexus EntityIconTile tones, Badge variants,
 * compact tabular numbers, and localized SecurityPostureCard items.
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
  API_KEY_USE_CASE_DEFAULTS,
  type ApiKeyEnvironment,
  type ApiKeyIconColor,
  type ApiKeyIconKey,
  type ApiKeyUseCase,
} from "../domain/entities/ApiKeyMetadata";
import type { ApiKeySecurityPosture } from "../domain/entities/ApiKeySecurityPosture";

const ICON_KEY_MAP: Record<ApiKeyIconKey, LucideIcon> = {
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

export function resolveApiKeyIcon(
  iconKey?: ApiKeyIconKey | null,
  useCase?: ApiKeyUseCase | null,
): LucideIcon {
  if (iconKey && Object.hasOwn(ICON_KEY_MAP, iconKey)) {
    return ICON_KEY_MAP[iconKey];
  }
  if (useCase && Object.hasOwn(API_KEY_USE_CASE_DEFAULTS, useCase)) {
    return ICON_KEY_MAP[API_KEY_USE_CASE_DEFAULTS[useCase].iconKey];
  }
  return KeyRound;
}

export function resolveApiKeyIconTone(
  iconColor?: ApiKeyIconColor | null,
  useCase?: ApiKeyUseCase | null,
  fallbackStatus?: "active" | "expired" | "revoked" | "unknown",
): EntityIconTone {
  if (iconColor) return iconColor;
  if (useCase && Object.hasOwn(API_KEY_USE_CASE_DEFAULTS, useCase)) {
    return API_KEY_USE_CASE_DEFAULTS[useCase].iconColor;
  }
  if (fallbackStatus === "expired") return "amber";
  if (fallbackStatus === "revoked") return "rose";
  return "slate";
}

export function resolveApiKeyEnvironmentBadgeVariant(
  environment?: ApiKeyEnvironment | null,
): "info" | "warning" | "success" {
  if (environment === "Staging") return "warning";
  if (environment === "Development") return "success";
  return "info";
}

export function formatCompactCount(value: number, language: string): string {
  if (!Number.isFinite(value)) return "—";
  if (Math.abs(value) < 1000) {
    return new Intl.NumberFormat(resolveIntlLocale(language)).format(Math.round(value));
  }
  const formatted = new Intl.NumberFormat(resolveIntlLocale(language), {
    notation: "compact",
    maximumFractionDigits: value >= 1_000_000 ? 1 : 0,
  }).format(value);
  // Isolate Arabic compact words (e.g. "2.4 مليون", "12 ألف") inside RLI/PDI so
  // outer `<bdi dir="ltr">` wrappers or Canvas `\u200E` prefixes never flip word order.
  return /[\u0590-\u08FF]/.test(formatted) ? `\u2067${formatted}\u2069` : formatted;
}

function chartDateLocale(language: string): string {
  return language.toLowerCase().startsWith("ar") ? "ar-EG-u-nu-latn" : "en-US";
}

export function formatLocalizedChartDate(isoDate: string, language: string): string {
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return isoDate;
  return new Intl.DateTimeFormat(chartDateLocale(language), {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(parsed));
}

export function formatLocalizedChartTooltipDate(isoDate: string, language: string): string {
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return isoDate;
  return new Intl.DateTimeFormat(chartDateLocale(language), {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(parsed));
}

export function formatShortHumanDate(date: Date, language: string): string {
  return new Intl.DateTimeFormat(chartDateLocale(language), {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatFullCount(value: number, language: string): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(resolveIntlLocale(language)).format(Math.round(value));
}

export function formatRelativeAge(
  isoDate: string | null | undefined,
  language: string,
  nowMs = Date.now(),
): string | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return null;
  const diffSec = Math.round((parsed - nowMs) / 1000);
  const rtf = new Intl.RelativeTimeFormat(resolveIntlLocale(language), { numeric: "auto" });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86_400 * 30) return rtf.format(Math.round(diffSec / 86_400), "day");
  if (abs < 86_400 * 365) return rtf.format(Math.round(diffSec / (86_400 * 30)), "month");
  return rtf.format(Math.round(diffSec / (86_400 * 365)), "year");
}

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export function mapPostureToCardProps(
  posture: ApiKeySecurityPosture,
  t: TranslateFn,
  options?: {
    onRecommendationAction?: (actionTarget: string) => void;
    severityLabels?: Record<"high" | "medium" | "low", string>;
  },
): {
  checks: SecurityPostureCheckItem[];
  recommendations: SecurityPostureRecommendation[];
  gradeLabel: string;
} {
  const checks: SecurityPostureCheckItem[] = posture.checks.map((check) => {
    let detail: string | undefined;
    if (check.status === "restricted") {
      detail = t("apikeys.flagship.posture.restricted");
    } else if (check.id === "allowed_origins") {
      detail =
        check.detailValue === "configured"
          ? t("apikeys.flagship.posture.configured")
          : t("apikeys.flagship.posture.notConfigured");
    } else if (
      check.detailValue !== null &&
      check.detailValue !== undefined &&
      Number.isFinite(Number(check.detailValue))
    ) {
      const count = Math.max(0, Math.round(Number(check.detailValue)));
      if (check.id === "expiration_bounded") {
        detail = t("apikeys.flagship.posture.details.daysRemaining", { count });
      } else if (check.id === "ip_allowlist") {
        detail = t("apikeys.flagship.posture.details.ipCount", { count });
      } else if (check.id === "least_privilege_scopes") {
        detail = t("apikeys.flagship.posture.details.scopeCount", { count });
      } else if (check.id === "rotation_freshness") {
        detail = t("apikeys.flagship.posture.details.daysOld", { count });
      }
    } else if (
      check.id !== "rate_limit_configured" &&
      check.id !== "monthly_quota_configured" &&
      check.detailValue !== null &&
      check.detailValue !== undefined
    ) {
      detail = String(check.detailValue);
    }

    return {
      id: check.id,
      label: t(`apikeys.flagship.posture.checks.${check.id}`),
      status: check.status,
      detail,
      pointsLabel:
        check.status === "restricted"
          ? t("apikeys.flagship.posture.restricted")
          : check.weight > 0
            ? `${check.earnedPoints}/${check.weight}`
            : undefined,
    };
  });

  const severityMap: Record<"high" | "medium" | "low", string> = options?.severityLabels ?? {
    high: t("apikeys.flagship.posture.severity.high"),
    medium: t("apikeys.flagship.posture.severity.medium"),
    low: t("apikeys.flagship.posture.severity.low"),
  };

  const recommendations: SecurityPostureRecommendation[] = posture.recommendations.map((rec) => ({
    id: rec.code,
    label: `${t(`apikeys.flagship.posture.recommendations.${rec.code}.title`)} — ${t(`apikeys.flagship.posture.recommendations.${rec.code}.desc`)}`,
    severity: rec.severity,
    severityLabel: severityMap[rec.severity],
    actionLabel: options?.onRecommendationAction
      ? t("apikeys.flagship.posture.fixAction")
      : undefined,
    onAction: options?.onRecommendationAction
      ? () => options.onRecommendationAction?.(rec.actionTarget)
      : undefined,
  }));

  return {
    checks,
    recommendations,
    gradeLabel: t(`apikeys.flagship.posture.grades.${posture.grade}`),
  };
}
