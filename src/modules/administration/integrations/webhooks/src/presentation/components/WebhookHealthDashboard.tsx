/**
 * WebhookHealthDashboard
 *
 * System-wide webhook health overview cards.
 * Shows endpoint status, 24h delivery metrics, DLQ/retry counts.
 * Uses flat-matte Nexus card anatomy with quiet monochrome chrome.
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Skeleton } from "@core/ui/skeleton";
import { resolveIntlLocale } from "@core/common/utils";
import type { WebhookHealthSummary } from "../../domain/entities/Webhook";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Radio,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";

interface WebhookHealthDashboardProps {
  summary: WebhookHealthSummary | null;
  isLoading: boolean;
}

const GRID_CLASS = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5";

function HealthMetric({
  label,
  value,
  hint,
  icon: Icon,
  badge,
  valueClassName,
}: {
  label: string;
  value: React.ReactNode;
  hint: React.ReactNode;
  icon: LucideIcon;
  badge?: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-2 rounded-nx-lg border border-nx-line bg-nx-surface p-4 transition-colors duration-nx-micro hover:border-nx-line-hi">
      <dt className="flex items-center justify-between gap-2 text-xs font-medium text-nx-ink-2">
        <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
        <Icon className="size-4 shrink-0 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
      </dt>
      <dd className="flex flex-1 flex-col justify-between gap-1.5">
        <div className="flex flex-wrap items-baseline gap-2">
          <span
            className={`text-2xl font-semibold leading-none tabular-nums ${valueClassName ?? "text-nx-ink"}`}
          >
            {value}
          </span>
          {badge}
        </div>
        <div className="min-h-4 text-xs text-nx-ink-3">{hint}</div>
      </dd>
    </div>
  );
}

/**
 * Presentation UI component rendering the webhook health dashboard.
 * Uses flat-matte Nexus cards with semantic accents reserved for actionable signals only.
 */
export function WebhookHealthDashboard({ summary, isLoading }: WebhookHealthDashboardProps) {
  const { t, language } = useI18n();
  const number = new Intl.NumberFormat(resolveIntlLocale(language));

  if (isLoading) {
    return (
      <div className={GRID_CLASS} aria-busy="true">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-[104px] rounded-nx-lg" />
        ))}
      </div>
    );
  }

  if (!summary) return null;

  const rateClass =
    summary.last24hTotal === 0
      ? "text-nx-ink-3"
      : summary.systemSuccessRate >= 95
        ? "bg-success/10 text-success"
        : summary.systemSuccessRate >= 80
          ? "bg-warning/10 text-nx-warning-strong"
          : "bg-destructive/10 text-destructive";

  const rateLabel = summary.last24hTotal > 0 ? `${summary.systemSuccessRate.toFixed(1)}%` : "—";

  return (
    <div className="space-y-3">
      {summary.autoDisabledEndpoints > 0 && (
        <Alert variant="warning">
          <AlertTriangle aria-hidden="true" />
          <AlertDescription>
            <span className="font-semibold tabular-nums text-nx-ink">
              {number.format(summary.autoDisabledEndpoints)}
            </span>{" "}
            {summary.autoDisabledEndpoints === 1
              ? t("webhooks.health.endpointAutoDisabled")
              : t("webhooks.health.endpointsAutoDisabled")}
          </AlertDescription>
        </Alert>
      )}

      <dl className={GRID_CLASS}>
        <HealthMetric
          label={t("webhooks.health.endpoints")}
          value={number.format(summary.activeEndpoints)}
          hint={t("webhooks.health.disabledCount", { count: summary.disabledEndpoints })}
          icon={Radio}
        />
        <HealthMetric
          label={t("webhooks.health.successRate")}
          value={<bdi dir="ltr">{rateLabel}</bdi>}
          hint={t("webhooks.health.system")}
          icon={CheckCircle2}
          badge={
            summary.last24hTotal > 0 ? (
              <span className={`rounded-nx-sm px-1.5 py-0.5 text-xs font-medium ${rateClass}`}>
                <bdi dir="ltr">
                  {summary.last24hDelivered}/{summary.last24hTotal}
                </bdi>
              </span>
            ) : undefined
          }
        />
        <HealthMetric
          label={t("webhooks.health.last24h")}
          value={number.format(summary.last24hTotal)}
          hint={t("webhooks.health.deliveredFailedBreakdown", {
            delivered: summary.last24hDelivered,
            failed: summary.last24hFailed,
          })}
          icon={Activity}
        />
        <HealthMetric
          label={t("webhooks.health.deadLettered")}
          value={number.format(summary.totalDeadLettered)}
          valueClassName={summary.totalDeadLettered > 0 ? "text-destructive" : "text-nx-ink"}
          hint={
            summary.totalDeadLettered > 0
              ? t("webhooks.health.needsAttention")
              : t("webhooks.health.allClear")
          }
          icon={AlertTriangle}
        />
        <HealthMetric
          label={t("webhooks.health.retrying")}
          value={number.format(summary.totalRetrying)}
          hint={
            summary.avgLatencyMs > 0 ? (
              <bdi dir="ltr">
                {t("webhooks.health.avgLatency", { ms: summary.avgLatencyMs.toFixed(0) })}
              </bdi>
            ) : (
              t("webhooks.health.idle")
            )
          }
          icon={RefreshCw}
        />
      </dl>
    </div>
  );
}
