"use client";

import { Activity, AlertTriangle, CheckCircle2, Pencil, RefreshCw, XCircle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { DetailRow } from "@core/ui/detail-row";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import type { WebhookAnalytics, WebhookSubscription } from "../../domain/entities/Webhook";
import {
  computeRetryScheduleSeconds,
  computeTotalRetryDurationSeconds,
} from "../../domain/entities/WebhookMetadata";
import { computeWebhookSecurityPosture } from "../../domain/entities/WebhookSecurityPosture";
import {
  formatLatencyDisplay,
  formatRetryDelayCompact,
  mapWebhookPostureToCardProps,
} from "../webhookVisualMeta";
import { WebhookSetupGuideLink } from "./WebhookSetupGuideLink";

interface WebhookDetailRailProps {
  webhook: WebhookSubscription;
  analytics: WebhookAnalytics | null;
  canUpdate: boolean;
  onEdit: () => void;
  isFieldRestricted: (field: string) => boolean;
}

/**
 * Sticky right rail for Webhook Detail Observability (CN-VR-29):
 * Retry Policy card, Operational Health SLA card, and compact Security Posture gauge.
 */
export function WebhookDetailRail({
  webhook,
  analytics,
  canUpdate,
  onEdit,
  isFieldRestricted,
}: WebhookDetailRailProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));

  const maxRetriesRestricted = isFieldRestricted("maxRetries");
  const strategyRestricted = isFieldRestricted("retryBackoffStrategy");
  const initialDelayRestricted = isFieldRestricted("initialRetryDelaySeconds");
  const maxDelayRestricted = isFieldRestricted("maxRetryDelaySeconds");
  const timeoutRestricted = isFieldRestricted("timeoutSeconds");
  const dlqRestricted = isFieldRestricted("deadLetterEnabled");
  const scheduleRestricted =
    maxRetriesRestricted || strategyRestricted || initialDelayRestricted || maxDelayRestricted;

  const totalRestricted = isFieldRestricted("totalDeliveries");
  const failedRestricted = isFieldRestricted("failedDeliveries");
  const rateRestricted = isFieldRestricted("successRate");
  const healthMetricsRestricted = totalRestricted || failedRestricted || rateRestricted;
  const p95Restricted = isFieldRestricted("p95LatencyMs") || totalRestricted;

  const restrictedLabel = t("webhooks.flagship.posture.restricted");

  const scheduleSeconds = computeRetryScheduleSeconds(
    webhook.maxRetries,
    webhook.initialRetryDelaySeconds,
    webhook.maxRetryDelaySeconds,
    webhook.retryBackoffStrategy,
  );
  const totalDurationSec = computeTotalRetryDurationSeconds(scheduleSeconds);
  const stepsLabel = scheduleSeconds
    .slice(0, 5)
    .map((sec) => formatRetryDelayCompact(sec, t))
    .join(", ");

  const hasTraffic = !totalRestricted && webhook.totalDeliveries > 0;
  const errorRatePct = hasTraffic ? (webhook.failedDeliveries / webhook.totalDeliveries) * 100 : 0;
  const hasP95 = !p95Restricted && analytics !== null && analytics.p95LatencyMs > 0;

  const slaItems = [
    {
      key: "reachable",
      label: t("webhooks.flagship.detail.slaReachable"),
      pass: webhook.isActive && !webhook.isAutoDisabled,
      pending: false,
      detail: t(
        webhook.isActive && !webhook.isAutoDisabled
          ? "webhooks.status.active"
          : webhook.isAutoDisabled
            ? "webhooks.status.autoDisabled"
            : "webhooks.status.inactive",
      ),
    },
    {
      key: "success",
      label: t("webhooks.flagship.detail.slaSuccess"),
      pass: hasTraffic && webhook.successRate >= 99.9,
      pending: !hasTraffic || isFieldRestricted("successRate"),
      detail:
        hasTraffic && !isFieldRestricted("successRate")
          ? `${webhook.successRate.toFixed(1)}%`
          : undefined,
    },
    {
      key: "error",
      label: t("webhooks.flagship.detail.slaError"),
      pass: hasTraffic && errorRatePct <= 0.1,
      pending: !hasTraffic || isFieldRestricted("failedDeliveries"),
      detail:
        hasTraffic && !isFieldRestricted("failedDeliveries")
          ? `${errorRatePct.toFixed(2)}%`
          : undefined,
    },
    {
      key: "p95",
      label: t("webhooks.flagship.detail.slaP95"),
      pass: hasP95 && analytics.p95LatencyMs <= 2000,
      pending: !hasP95,
      detail: hasP95 ? formatLatencyDisplay(analytics.p95LatencyMs, t) : undefined,
    },
  ];

  const allMeasuredSlaPassing = slaItems.every((item) => item.pending || item.pass);
  const isHealthy =
    webhook.isActive &&
    !webhook.isAutoDisabled &&
    (healthMetricsRestricted || allMeasuredSlaPassing);

  const healthBadgeVariant = healthMetricsRestricted
    ? "secondary"
    : !webhook.isActive
      ? "secondary"
      : webhook.isAutoDisabled
        ? "danger"
        : isHealthy
          ? "success"
          : "warning";
  const healthLabelKey = healthMetricsRestricted
    ? "webhooks.flagship.posture.restricted"
    : !webhook.isActive
      ? "webhooks.flagship.edit.deliveryPaused"
      : isHealthy
        ? "webhooks.flagship.edit.deliveryHealthy"
        : "webhooks.flagship.edit.deliveryDegraded";
  const healthHintKey = healthMetricsRestricted
    ? "webhooks.flagship.detail.slaPending"
    : !webhook.isActive
      ? "webhooks.flagship.edit.deliveryPausedHint"
      : isHealthy
        ? "webhooks.flagship.edit.deliveryHealthyHint"
        : "webhooks.flagship.edit.deliveryDegradedHint";

  const posture = computeWebhookSecurityPosture({
    url: webhook.url,
    events: webhook.events,
    maxRetries: webhook.maxRetries,
    maxConsecutiveFailures: webhook.maxConsecutiveFailures,
    isActive: webhook.isActive,
    consecutiveFailures: webhook.consecutiveFailures,
    totalDeliveries: webhook.totalDeliveries,
    successRatePct: webhook.successRate,
    isFieldRestricted,
  });
  const postureProps = mapWebhookPostureToCardProps(posture, t, {
    actionLabel: canUpdate ? t("webhooks.flagship.posture.fixAction") : undefined,
    onAction: canUpdate ? onEdit : undefined,
  });

  return (
    <aside className="min-w-0 space-y-4 self-start xl:sticky xl:top-6 xl:col-span-4">
      {/* Retry Policy Card */}
      <Card className="min-w-0 rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <RefreshCw className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
            {t("webhooks.flagship.detail.retryPolicyTitle")}
          </CardTitle>
          {canUpdate && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={onEdit}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              {t("webhooks.flagship.detail.editPolicyAction")}
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DetailRow
              layout="stacked"
              label={t("webhooks.flagship.retry.strategyLabel")}
              value={
                strategyRestricted
                  ? restrictedLabel
                  : t(`webhooks.flagship.retry.${webhook.retryBackoffStrategy}`)
              }
            />
            <DetailRow
              layout="stacked"
              label={t("webhooks.maxRetries")}
              value={
                maxRetriesRestricted ? (
                  restrictedLabel
                ) : (
                  <span className="tabular-nums">{numbers.format(webhook.maxRetries)}</span>
                )
              }
            />
            <DetailRow
              layout="stacked"
              label={t("webhooks.flagship.wizard.retryInitialDelayTile")}
              value={
                initialDelayRestricted ? (
                  restrictedLabel
                ) : (
                  <bdi>{formatRetryDelayCompact(webhook.initialRetryDelaySeconds, t)}</bdi>
                )
              }
            />
            <DetailRow
              layout="stacked"
              label={t("webhooks.flagship.detail.maxDelayLabel")}
              value={
                maxDelayRestricted ? (
                  restrictedLabel
                ) : (
                  <bdi>{formatRetryDelayCompact(webhook.maxRetryDelaySeconds, t)}</bdi>
                )
              }
            />
            <DetailRow
              layout="stacked"
              label={t("webhooks.flagship.detail.timeoutLabel")}
              value={
                timeoutRestricted ? (
                  restrictedLabel
                ) : (
                  <bdi>{formatRetryDelayCompact(webhook.timeoutSeconds, t)}</bdi>
                )
              }
            />
            <DetailRow
              layout="stacked"
              label={t("webhooks.flagship.detail.dlqLabel")}
              value={
                dlqRestricted
                  ? restrictedLabel
                  : t(
                      webhook.deadLetterEnabled
                        ? "webhooks.flagship.detail.dlqEnabled"
                        : "webhooks.flagship.detail.dlqDisabled",
                    )
              }
            />
          </div>
          {scheduleRestricted ? (
            <p className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] px-3 py-2 text-xs leading-relaxed text-nx-ink-3">
              {restrictedLabel}
            </p>
          ) : (
            <p className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] px-3 py-2 text-xs leading-relaxed text-nx-ink-2">
              {scheduleSeconds.length === 0
                ? t("webhooks.flagship.retry.noRetries")
                : t("webhooks.flagship.retry.schedulePreview", {
                    total: formatRetryDelayCompact(totalDurationSec, t),
                    steps: `${stepsLabel}${scheduleSeconds.length > 5 ? ", …" : ""}`,
                  })}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Operational Health SLA Card */}
      <Card className="min-w-0 rounded-2xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
              {t("webhooks.flagship.detail.operationalHealthTitle")}
            </CardTitle>
            <Badge variant={healthBadgeVariant} className="text-xs">
              {t(healthLabelKey)}
            </Badge>
          </div>
          <p className="text-xs text-nx-ink-3">{t(healthHintKey)}</p>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <ul className="space-y-2">
            {slaItems.map((item) => (
              <li key={item.key} className="flex items-start justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-start gap-2">
                  {item.pending ? (
                    <AlertTriangle
                      className="mt-0.5 size-3.5 shrink-0 text-nx-ink-3"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : item.pass ? (
                    <CheckCircle2
                      className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 size-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-nx-ink-2">{item.label}</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums text-nx-ink">
                  {item.pending ? (
                    <span className="text-nx-ink-3">
                      {t("webhooks.flagship.detail.slaPending")}
                    </span>
                  ) : (
                    <bdi dir={item.key === "success" || item.key === "error" ? "ltr" : undefined}>
                      {item.detail ?? "—"}
                    </bdi>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pt-2.5">
            <WebhookSetupGuideLink hash="payload" />
          </div>
        </CardContent>
      </Card>

      {/* Compact Collapsible Security Posture Gauge */}
      {posture.maxScore > 0 && (
        <SecurityPostureCard
          visual="gauge"
          compact
          collapsibleFactors
          toggleFactorsLabel={t("webhooks.flagship.posture.viewFactors")}
          eyebrow={t("webhooks.flagship.posture.eyebrow")}
          title={t("webhooks.flagship.posture.title")}
          gaugeAriaLabel={t("webhooks.flagship.posture.title")}
          recommendationsTitle={t("webhooks.flagship.posture.recommendationsTitle")}
          className="rounded-2xl"
          {...postureProps}
        />
      )}
    </aside>
  );
}
