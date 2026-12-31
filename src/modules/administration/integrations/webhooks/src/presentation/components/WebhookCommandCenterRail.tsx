/**
 * Command Center Right Rail (`CN-VR-25` + `scripe_webhooks_command_center.png`):
 * - `Event Volume` ECharts curve with real peak-day callout badge
 * - `Integration Guidance` card using real `X-Webhook-Signature` / `X-Webhook-Timestamp`
 */
"use client";

import { Activity, CheckCircle2, KeyRound, RotateCcw, ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { ScripeAreaChart } from "@core/ui/chart";
import { SectionState } from "@core/ui/section-state";
import type { WebhookDashboardSummary } from "../../domain/entities/WebhookDashboard";
import { formatChartDayTick, formatChartFullDate, formatCompactCount } from "../webhookVisualMeta";
import { WebhookSetupGuideLink } from "./WebhookSetupGuideLink";

interface WebhookCommandCenterRailProps {
  summary: WebhookDashboardSummary | null;
  isLoading: boolean;
  isUnavailable: boolean;
  days: number;
  isMetricsRestricted?: boolean;
}

export function WebhookCommandCenterRail({
  summary,
  isLoading,
  isUnavailable,
  days,
  isMetricsRestricted = false,
}: WebhookCommandCenterRailProps) {
  const { t, language } = useI18n();
  const restrictedLabel = t("webhooks.flagship.posture.restricted");

  const trendData = isMetricsRestricted
    ? []
    : (summary?.dailyTrend ?? []).map((point) => ({
        date: point.date,
        delivered: point.delivered,
        failed: point.failed,
        total: point.total ?? point.delivered + point.failed,
      }));

  const peakPoint = trendData.reduce<(typeof trendData)[number] | null>((best, curr) => {
    if (!best || curr.total > best.total) return curr;
    return best;
  }, null);

  const totalPeriod = isMetricsRestricted ? 0 : (summary?.totalDeliveriesPeriod ?? 0);

  return (
    <aside className="min-w-0 space-y-4 self-start xl:sticky xl:top-6">
      {/* 1. Event Volume Curve + Peak Callout */}
      <Card className="min-w-0 rounded-2xl">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-nx-ink">
                <Activity
                  className="size-4 shrink-0 text-nx-ink-3"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>{t("webhooks.flagship.commandCenter.eventVolumeTitle", { days })}</span>
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-nx-ink-3">
                {t("webhooks.flagship.commandCenter.eventVolumeSubtitle")}
              </CardDescription>
            </div>
          </div>
          {!isLoading && !isUnavailable && totalPeriod > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-2xl font-semibold leading-tight text-nx-ink tabular-nums">
                {formatCompactCount(totalPeriod, language)}
              </span>
              {peakPoint && peakPoint.total > 0 && (
                <Badge
                  variant="secondary"
                  className="border-transparent bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))] px-2 py-0.5 text-xs font-medium text-nx-ink tabular-nums"
                >
                  {t("webhooks.flagship.commandCenter.peakBadge", {
                    date: formatChartDayTick(peakPoint.date, language),
                    count: formatCompactCount(peakPoint.total, language),
                  })}
                </Badge>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent className="pt-1">
          {isMetricsRestricted ? (
            <div className="flex h-[168px] items-center justify-center rounded-xl border border-dashed border-nx-line px-3 text-center text-xs text-nx-ink-3">
              {restrictedLabel}
            </div>
          ) : isUnavailable ? (
            <div className="flex h-[168px] items-center justify-center rounded-xl border border-dashed border-nx-line px-3 text-center text-xs text-nx-ink-3">
              {t("webhooks.flagship.intelligence.unavailable")}
            </div>
          ) : (
            <SectionState
              isLoading={isLoading}
              isEmpty={!isLoading && trendData.length === 0}
              emptyMessage={t("webhooks.flagship.intelligence.topEndpointsEmpty")}
              height={168}
              skeletonType="chart"
            >
              <ScripeAreaChart
                ariaLabel={t("webhooks.flagship.commandCenter.eventVolumeTitle", { days })}
                data={trendData}
                xKey="date"
                height={168}
                showLegend={false}
                showLatestMarker
                yTickFormatter={(value) => formatCompactCount(value, language)}
                xTickFormatter={(value) => formatChartDayTick(value, language)}
                tooltipLabelFormatter={(value) => formatChartFullDate(value, language)}
                series={[
                  {
                    key: "delivered",
                    label: t("webhooks.flagship.intelligence.deliveredSeries"),
                    color: "var(--nx-accent-fill-border)",
                    areaOpacity: 0.35,
                    areaEndOpacity: 0.02,
                    lineWidth: 2,
                  },
                  {
                    key: "failed",
                    label: t("webhooks.flagship.intelligence.failedSeries"),
                    color: "var(--nx-danger)",
                    areaOpacity: 0.14,
                    areaEndOpacity: 0.01,
                    lineWidth: 1.75,
                  },
                ]}
              />
            </SectionState>
          )}
        </CardContent>
      </Card>

      {/* 2. Integration Guidance */}
      <Card className="min-w-0 rounded-2xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-lg bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))] text-nx-ink"
            >
              <ShieldCheck className="size-4" strokeWidth={1.6} />
            </span>
            <CardTitle className="text-sm font-semibold text-nx-ink">
              {t("webhooks.flagship.commandCenter.guidanceTitle")}
            </CardTitle>
          </div>
          <CardDescription className="text-xs leading-relaxed text-nx-ink-3">
            {t("webhooks.flagship.commandCenter.guidanceSubtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-0 text-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-nx-ink">
              <KeyRound
                className="size-3.5 shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>{t("webhooks.flagship.commandCenter.guidanceSigningTitle")}</span>
            </div>
            <ul className="m-0 list-none space-y-1.5 p-0 text-nx-ink-2">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0 text-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="leading-relaxed">
                  {t("webhooks.flagship.commandCenter.guidanceSigningRule1")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0 text-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="leading-relaxed">
                  {t("webhooks.flagship.commandCenter.guidanceSigningRule2")}
                </span>
              </li>
            </ul>
          </div>

          <div className="space-y-2 border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pt-3">
            <div className="flex items-center gap-1.5 font-semibold text-nx-ink">
              <RotateCcw
                className="size-3.5 shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>{t("webhooks.flagship.commandCenter.guidanceRetryTitle")}</span>
            </div>
            <ul className="m-0 list-none space-y-1.5 p-0 text-nx-ink-2">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0 text-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="leading-relaxed">
                  {t("webhooks.flagship.commandCenter.guidanceRetryRule1")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0 text-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="leading-relaxed">
                  {t("webhooks.flagship.commandCenter.guidanceRetryRule2")}
                </span>
              </li>
            </ul>
          </div>

          <div className="border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pt-3">
            <WebhookSetupGuideLink
              variant="outline"
              size="sm"
              className="w-full justify-center bg-nx-surface text-xs font-medium"
            />
          </div>
        </CardContent>
      </Card>
    </aside>
  );
}
