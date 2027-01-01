"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowDownRight,
  CheckCircle2,
  Clock,
  History,
  Lock,
  RefreshCw,
  Shield,
  XCircle,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { ScripeBarChart } from "@core/ui/chart";
import { DetailRow } from "@core/ui/detail-row";
import { SectionState } from "@core/ui/section-state";
import { Skeleton } from "@core/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import type {
  WebhookAnalytics,
  WebhookAuditEventItem,
  WebhookDeliveryLog,
  WebhookSubscription,
} from "../../domain/entities/Webhook";
import { WEBHOOK_SIGNATURE_HEADER } from "../../domain/entities/WebhookMetadata";
import { webhookEventLabel } from "../webhookEventLabel";
import {
  formatChartDayTick,
  formatChartFullDate,
  formatCompactCount,
  formatLatencyDisplay,
  formatRelativeTimeCompact,
  formatRetryDelayCompact,
} from "../webhookVisualMeta";
import { DeliveryStatusBadge } from "./DeliveryStatusBadge";

const MASKED_SENTINEL = "••••••••••••••••";

type MetricsWindow = "24h" | "7d" | "30d";

interface WebhookDetailObservabilityCardsProps {
  webhook: WebhookSubscription;
  analytics: WebhookAnalytics | null;
  isLoadingAnalytics: boolean;
  deliveryLogs: WebhookDeliveryLog[];
  isLoadingDeliveries: boolean;
  auditItems: WebhookAuditEventItem[];
  isLoadingAudit: boolean;
  isAuditUnavailable: boolean;
  canUpdate: boolean;
  isRotating: boolean;
  onEdit: () => void;
  onViewAllDeliveries: () => void;
  onInspectLog: (logId: string) => void;
  onRequestRotate: () => void;
  isFieldRestricted: (field: string) => boolean;
}

/**
 * Main 8-col observability body for Webhook Detail (`CN-VR-29`):
 * Row 1: Endpoint Overview + Event Subscriptions (green-checked)
 * Row 2: Signature Verification (`Not exposed`, `X-Webhook-Signature`) + Stacked Bar `Delivery Metrics`
 * Row 3: Delivery Attempts table + Recent Failures + Audit Timeline
 */
export function WebhookDetailObservabilityCards({
  webhook,
  analytics,
  isLoadingAnalytics,
  deliveryLogs,
  isLoadingDeliveries,
  auditItems,
  isLoadingAudit,
  isAuditUnavailable,
  canUpdate,
  isRotating,
  onEdit,
  onViewAllDeliveries,
  onInspectLog,
  onRequestRotate,
  isFieldRestricted,
}: WebhookDetailObservabilityCardsProps) {
  const { t, language, direction } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const ViewAllArrow = direction === "rtl" ? ArrowDownLeft : ArrowDownRight;
  const [windowRange, setWindowRange] = useState<MetricsWindow>("30d");

  const timeoutRestricted = isFieldRestricted("timeoutSeconds");
  const tagsRestricted = isFieldRestricted("tags");
  const eventsRestricted = isFieldRestricted("events");
  const subscribeAllRestricted = isFieldRestricted("subscribeAllEvents");
  const metricsRestricted =
    isFieldRestricted("totalDeliveries") ||
    isFieldRestricted("successfulDeliveries") ||
    isFieldRestricted("failedDeliveries") ||
    isFieldRestricted("successRate");
  const restrictedLabel = t("webhooks.flagship.posture.restricted");

  const allDaily = metricsRestricted ? [] : (analytics?.dailyStats ?? []);
  const slicedDaily =
    windowRange === "24h"
      ? allDaily.slice(-2)
      : windowRange === "7d"
        ? allDaily.slice(-7)
        : allDaily;
  const windowDelivered = slicedDaily.reduce((sum, d) => sum + d.delivered, 0);
  const windowFailed = slicedDaily.reduce((sum, d) => sum + d.failed, 0);
  const windowTotal = windowDelivered + windowFailed;

  const recentAttempts = deliveryLogs.slice(0, 5);
  const recentFailures = deliveryLogs.filter((log) => !log.isSuccess).slice(0, 5);

  return (
    <div className="min-w-0 space-y-4 xl:col-span-8">
      {/* Row 1: Endpoint Overview | Event Subscriptions */}
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        <Card className="min-w-0 rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {t("webhooks.flagship.detail.endpointOverviewTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="col-span-2">
                <DetailRow
                  layout="stacked"
                  label={t("webhooks.flagship.detail.endpointPurpose")}
                  value={
                    isFieldRestricted("description")
                      ? t("webhooks.flagship.posture.restricted")
                      : webhook.description || "—"
                  }
                />
              </div>
              <DetailRow
                layout="stacked"
                label={t("webhooks.flagship.detail.endpointType")}
                value={t("webhooks.flagship.detail.endpointTypeHttpsPost")}
              />
              <DetailRow
                layout="stacked"
                label={t("webhooks.flagship.detail.payloadFormat")}
                value={t("webhooks.flagship.detail.payloadFormatJson")}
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
                label={t("webhooks.maxPayloadSize")}
                value={t("webhooks.maxPayloadSizeValue")}
              />
              <div className="col-span-2">
                <DetailRow
                  layout="stacked"
                  label={t("webhooks.flagship.detail.lastDeliveryLabel")}
                  value={
                    webhook.lastDeliveryAt
                      ? formatRelativeTimeCompact(webhook.lastDeliveryAt, language)
                      : t("webhooks.flagship.table.neverDelivered")
                  }
                />
              </div>
            </div>
            {!tagsRestricted && webhook.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] pt-3">
                {webhook.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="font-mono text-xs">
                    <bdi dir="ltr">{tag}</bdi>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="text-base">
              {t("webhooks.subscribedEvents")}{" "}
              {!eventsRestricted && (
                <span className="text-xs font-medium tabular-nums text-nx-ink-3">
                  ({numbers.format(webhook.events.length)})
                </span>
              )}
            </CardTitle>
            {canUpdate && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-nx-accent"
                onClick={onEdit}
              >
                {t("webhooks.flagship.detail.manageEvents")}
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-2">
            {!subscribeAllRestricted && !eventsRestricted && webhook.subscribeAllEvents && (
              <Badge variant="success" className="mb-1 text-xs">
                {t("webhooks.flagship.detail.subscribeAllActive")}
              </Badge>
            )}
            {eventsRestricted ? (
              <p className="text-xs text-nx-ink-3">{restrictedLabel}</p>
            ) : (
              <ul className="max-h-56 space-y-1.5 overflow-y-auto pe-1">
                {webhook.events.map((event) => (
                  <li
                    key={event}
                    className="flex items-start gap-2 rounded-lg bg-[color:color-mix(in_srgb,var(--nx-raised)_65%,var(--nx-surface))] px-2.5 py-2"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <bdi
                        dir="ltr"
                        className="block truncate font-mono text-xs font-medium text-nx-ink"
                      >
                        {event}
                      </bdi>
                      <span className="block truncate text-xs text-nx-ink-3">
                        {webhookEventLabel(t, event)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Signature Verification | Delivery Metrics Stacked Bar */}
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        <Card className="min-w-0 rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
              {t("webhooks.flagship.detail.signatureVerificationTitle")}
            </CardTitle>
            <Badge variant="success" className="text-xs">
              {t("webhooks.flagship.detail.signatureStatusActive")}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <dl className="grid grid-cols-2 gap-3">
              <DetailRow
                layout="stacked"
                label={t("webhooks.flagship.detail.signatureAlgorithmLabel")}
                value={<bdi dir="ltr">HMAC-SHA256</bdi>}
              />
              <DetailRow
                layout="stacked"
                label={t("webhooks.signatureHeaderLabel")}
                value={
                  <bdi dir="ltr" className="font-mono">
                    {WEBHOOK_SIGNATURE_HEADER}
                  </bdi>
                }
              />
            </dl>
            {/* Non-exposed static sentinel — zero Eye/Copy/slice on GET */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-raised px-3 py-2">
              <span
                dir="ltr"
                aria-label={t("webhooks.secret")}
                className="select-none font-mono text-xs tracking-widest text-nx-ink-2"
              >
                {MASKED_SENTINEL}
              </span>
              <Badge variant="secondary" className="gap-1 py-0.5 leading-normal">
                <Lock className="size-3" strokeWidth={1.75} aria-hidden="true" />
                {t("webhooks.secretNotExposed")}
              </Badge>
            </div>
            {webhook.hasPreviousSecret && webhook.previousSecretExpiresAt && (
              <div className="flex items-start gap-2 rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-xs text-nx-ink-2">
                <Clock className="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden="true" />
                <span>
                  {t("webhooks.previousSecretActive")}{" "}
                  <bdi className="font-mono text-nx-ink">
                    {new Intl.DateTimeFormat(
                      language.toLowerCase().startsWith("ar")
                        ? "ar-EG-u-nu-latn"
                        : resolveIntlLocale(language),
                      {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "UTC",
                      },
                    ).format(new Date(webhook.previousSecretExpiresAt))}{" "}
                    UTC
                  </bdi>
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="min-w-0 flex-1 text-xs leading-relaxed text-nx-ink-3">
                {t("webhooks.flagship.detail.signatureStatusNote")}
              </p>
              {canUpdate && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5 text-xs"
                  disabled={isRotating}
                  loading={isRotating}
                  onClick={onRequestRotate}
                >
                  {!isRotating && <RefreshCw className="size-3.5" aria-hidden="true" />}
                  {t("webhooks.rotateSecret")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-2xl">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base">
              {t("webhooks.flagship.detail.deliveryMetricsChartTitle")}
            </CardTitle>
            <fieldset
              aria-label={t("webhooks.flagship.detail.deliveryMetricsChartTitle")}
              className="m-0 inline-flex items-center gap-0.5 rounded-lg border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] p-0.5"
            >
              {(["24h", "7d", "30d"] as const).map((win) => (
                <Button
                  key={win}
                  type="button"
                  variant={windowRange === win ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={windowRange === win}
                  className="h-6 rounded-md px-2 text-xs"
                  onClick={() => setWindowRange(win)}
                >
                  {t(`webhooks.flagship.detail.timeframe${win}`)}
                </Button>
              ))}
            </fieldset>
          </CardHeader>
          <CardContent className="space-y-3">
            {metricsRestricted ? (
              <div className="flex h-[212px] items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
                {restrictedLabel}
              </div>
            ) : (
              <>
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-nx-ink-3">{t("webhooks.stats.successful")}</dt>
                    <dd className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {numbers.format(windowDelivered)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-nx-ink-3">{t("webhooks.stats.failed")}</dt>
                    <dd className="font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                      {numbers.format(windowFailed)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-nx-ink-3">
                      {t("webhooks.flagship.detail.totalSideLabel")}
                    </dt>
                    <dd className="font-semibold tabular-nums text-nx-ink">
                      {numbers.format(windowTotal)}
                    </dd>
                  </div>
                </dl>
                <SectionState
                  isLoading={isLoadingAnalytics}
                  isEmpty={!isLoadingAnalytics && slicedDaily.length === 0}
                  emptyMessage={t("webhooks.analytics.noData")}
                  height={168}
                  skeletonType="chart"
                >
                  <ScripeBarChart
                    ariaLabel={t("webhooks.flagship.detail.deliveryMetricsChartTitle")}
                    data={slicedDaily.map((d) => ({
                      date: d.date,
                      delivered: d.delivered,
                      failed: d.failed,
                    }))}
                    xKey="date"
                    height={168}
                    showLegend
                    yTickFormatter={(value) => formatCompactCount(value, language)}
                    xTickFormatter={(value) => formatChartDayTick(value, language)}
                    tooltipLabelFormatter={(value) => formatChartFullDate(value, language)}
                    series={[
                      {
                        key: "failed",
                        label: t("webhooks.flagship.intelligence.failedSeries"),
                        color: "var(--nx-danger)",
                        stack: "deliveries",
                        barMaxWidth: 16,
                        barRadius: [0, 0, 2, 2],
                      },
                      {
                        key: "delivered",
                        label: t("webhooks.flagship.intelligence.deliveredSeries"),
                        color: "var(--nx-accent-fill-border)",
                        stack: "deliveries",
                        barMaxWidth: 16,
                        barRadius: [3, 3, 0, 0],
                      },
                    ]}
                  />
                </SectionState>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 3a: Delivery Attempts Table */}
      <Card className="min-w-0 overflow-hidden rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
          <div>
            <CardTitle className="text-base">
              {t("webhooks.flagship.detail.deliveryAttemptsTitle")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("webhooks.flagship.detail.deliveryAttemptsSubtitle")}
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-nx-accent"
            onClick={onViewAllDeliveries}
          >
            <span>{t("webhooks.flagship.detail.viewAll")}</span>
            <ViewAllArrow className="size-3.5" aria-hidden="true" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoadingDeliveries ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          ) : recentAttempts.length === 0 ? (
            <p className="border-t border-nx-line px-4 py-8 text-center text-xs text-nx-ink-3">
              {t("webhooks.flagship.detail.recentDeliveriesEmpty")}
            </p>
          ) : (
            <div className="overflow-x-auto border-t border-nx-line">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("webhooks.flagship.detail.attemptColTime")}</TableHead>
                    <TableHead>{t("webhooks.flagship.detail.attemptColEvent")}</TableHead>
                    <TableHead>{t("webhooks.flagship.detail.attemptColId")}</TableHead>
                    <TableHead>{t("webhooks.flagship.detail.attemptColStatus")}</TableHead>
                    <TableHead>{t("webhooks.flagship.detail.attemptColHttp")}</TableHead>
                    <TableHead className="text-end">
                      {t("webhooks.flagship.detail.attemptColDuration")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentAttempts.map((log) => (
                    <TableRow
                      key={log.id}
                      className="cursor-pointer hover:bg-nx-hover"
                      onClick={() => onInspectLog(log.id)}
                    >
                      <TableCell className="whitespace-nowrap text-xs text-nx-ink-2">
                        {formatRelativeTimeCompact(log.createdAt, language)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-nx-ink">
                        <bdi dir="ltr">{log.eventType}</bdi>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-nx-ink-3">
                        <bdi dir="ltr">{log.id.slice(0, 12)}</bdi>
                      </TableCell>
                      <TableCell>
                        <DeliveryStatusBadge status={log.status} />
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-nx-ink">
                        <bdi dir="ltr">{log.httpStatusCode || "—"}</bdi>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-end font-mono text-xs tabular-nums text-nx-ink-2">
                        {formatLatencyDisplay(log.latencyMs, t)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Row 3b: Recent Failures | Audit Timeline */}
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
        <Card className="min-w-0 rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle
                className="size-4 text-nx-ink-3"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              {t("webhooks.flagship.detail.recentFailuresTitle", {
                count: numbers.format(recentFailures.length),
              })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentFailures.length === 0 ? (
              <p className="rounded-xl border border-dashed border-nx-line px-4 py-6 text-center text-xs text-nx-ink-3">
                {t("webhooks.flagship.detail.noFailures")}
              </p>
            ) : (
              <ul className="space-y-2">
                {recentFailures.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-start gap-2 rounded-lg bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] px-3 py-2 text-xs"
                  >
                    <XCircle
                      className="mt-0.5 size-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <bdi dir="ltr" className="truncate font-mono font-medium text-nx-ink">
                          {log.eventType}
                        </bdi>
                        <span className="shrink-0 text-nx-ink-3">
                          {formatRelativeTimeCompact(log.createdAt, language)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-nx-ink-3">
                        <bdi dir="ltr">
                          {log.httpStatusCode > 0 ? `HTTP ${log.httpStatusCode}` : "—"}
                        </bdi>
                        {log.errorMessage ? ` · ${log.errorMessage}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
              {t("webhooks.flagship.detail.auditTimeline")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingAudit ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }, (_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-lg" />
                ))}
              </div>
            ) : isAuditUnavailable ? (
              <p className="rounded-xl border border-dashed border-nx-line px-4 py-6 text-center text-xs text-nx-ink-3">
                {t("webhooks.flagship.detail.auditUnavailable")}
              </p>
            ) : auditItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-nx-line px-4 py-6 text-center text-xs text-nx-ink-3">
                {t("webhooks.flagship.detail.auditEmpty")}
              </p>
            ) : (
              <ol className="space-y-2.5 border-s border-nx-line ps-3.5">
                {auditItems.slice(0, 6).map((item) => (
                  <li key={item.id} className="relative space-y-0.5 text-xs">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute -start-[19px] top-1.5 size-2 rounded-full bg-nx-accent-fill-border",
                      )}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-nx-ink">{item.summary}</span>
                      <span className="shrink-0 text-nx-ink-3">
                        {formatRelativeTimeCompact(item.occurredAt, language)}
                      </span>
                    </div>
                    <p className="truncate text-nx-ink-3">
                      {item.actorName || item.action}
                      {item.details ? ` · ${item.details}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
