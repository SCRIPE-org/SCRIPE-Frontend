"use client";

import { AlertTriangle, BookOpen, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { portalLink } from "@core/routing/docs";
import Link from "@core/routing/link";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart, ScripeRankedBarList, type RankedBarItem } from "@core/ui/chart";
import type { WebhookDashboardSummary } from "../../domain/entities/WebhookDashboard";
import {
  formatChartDayTick,
  formatChartFullDate,
  formatCompactCount,
  resolveWebhookIcon,
} from "../webhookVisualMeta";

interface WebhookIntelligenceDeckProps {
  summary: WebhookDashboardSummary | null;
  isLoading: boolean;
  isUnavailable: boolean;
  canCreate: boolean;
  days: number;
  onCreateClick: () => void;
  onReviewAutoDisabled: () => void;
  isNameRestricted?: boolean;
  isUrlRestricted?: boolean;
  isDescriptionRestricted?: boolean;
  isMetricsRestricted?: boolean;
}

function resolveDocsGuideHref(): string | null {
  try {
    const docs = portalLink("/technical/modules/webhooks");
    if (docs.username || docs.password) return null;
    docs.hash = "payload";
    return docs.href;
  } catch {
    return null;
  }
}

/**
 * Bottom 3-card intelligence deck for the Webhooks Command Center:
 * Delivery Volume Trends (30d), Top Webhook Endpoints (sanitized `urlHost` only),
 * and Quick Actions.
 */
export function WebhookIntelligenceDeck({
  summary,
  isLoading,
  isUnavailable,
  canCreate,
  days,
  onCreateClick,
  onReviewAutoDisabled,
  isNameRestricted = false,
  isUrlRestricted = false,
  isDescriptionRestricted = false,
  isMetricsRestricted = false,
}: WebhookIntelligenceDeckProps) {
  const { t, language, direction } = useI18n();
  const ChevronIcon = direction === "rtl" ? ChevronLeft : ChevronRight;
  const docsHref = resolveDocsGuideHref();
  const restrictedLabel = t("webhooks.flagship.posture.restricted");

  const trendData = isMetricsRestricted
    ? []
    : (summary?.dailyTrend ?? []).map((point) => ({
        date: point.date,
        delivered: point.delivered,
        failed: point.failed,
      }));

  const totalDeliveries = isMetricsRestricted ? 0 : (summary?.totalDeliveriesPeriod ?? 0);
  const autoDisabledCount = summary?.autoDisabledEndpoints ?? 0;

  const rankedItems: RankedBarItem[] = (summary?.topEndpoints ?? []).slice(0, 4).map((item) => {
    const Icon = resolveWebhookIcon(item.iconKey, item.useCase);
    const rawSharePct =
      typeof item.sharePct === "number" && Number.isFinite(item.sharePct)
        ? item.sharePct
        : totalDeliveries > 0
          ? (item.deliveriesInPeriod / totalDeliveries) * 100
          : 0;
    const shareLabel = isMetricsRestricted
      ? restrictedLabel
      : item.deliveriesInPeriod > 0 && Math.round(rawSharePct) === 0
        ? "<1%"
        : `${Math.round(rawSharePct)}%`;

    return {
      id: item.id,
      leading: (
        <Icon className="size-[18px] shrink-0 text-nx-ink-3" strokeWidth={1.5} aria-hidden="true" />
      ),
      label:
        (!isNameRestricted ? item.name : null) ||
        (!isDescriptionRestricted ? item.description : null) ||
        (!isUrlRestricted ? item.urlHost : null) ||
        restrictedLabel,
      subtitle: (
        <span dir="ltr" className="block truncate text-start font-mono text-xs text-nx-ink-3">
          {isUrlRestricted ? restrictedLabel : item.urlHost}
        </span>
      ),
      value: isMetricsRestricted ? 0 : item.deliveriesInPeriod,
      formattedValue: isMetricsRestricted
        ? restrictedLabel
        : formatCompactCount(item.deliveriesInPeriod, language),
      shareLabel,
      tone: item.isAutoDisabled ? "warning" : "accent",
      href: `/integrations/webhooks/${item.id}`,
    };
  });

  const series = [
    {
      key: "delivered",
      label: t("webhooks.flagship.intelligence.deliveredSeries"),
      color: "var(--nx-accent-fill-border)",
      areaOpacity: 0.4,
      areaEndOpacity: 0.03,
      lineWidth: 2,
    },
    {
      key: "failed",
      label: t("webhooks.flagship.intelligence.failedSeries"),
      color: "var(--nx-danger)",
      areaOpacity: 0.14,
      areaEndOpacity: 0.01,
      lineWidth: 2,
    },
  ];

  return (
    <section
      aria-label={t("webhooks.flagship.intelligence.trendsTitle")}
      className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12"
    >
      {/* 1. Delivery volume trends */}
      <Card className="flex h-full min-w-0 flex-col rounded-2xl lg:col-span-5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            {t("webhooks.flagship.intelligence.trendsTitle")}
          </CardTitle>
          <CardDescription>
            {t("webhooks.flagship.intelligence.trendsSubtitle", { days })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          {isMetricsRestricted ? (
            <div className="flex h-[208px] items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
              {restrictedLabel}
            </div>
          ) : isUnavailable ? (
            <div className="flex h-[208px] items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
              {t("webhooks.flagship.intelligence.unavailable")}
            </div>
          ) : (
            <SectionState
              isLoading={isLoading}
              isEmpty={!isLoading && trendData.length === 0}
              emptyMessage={t("webhooks.flagship.intelligence.topEndpointsEmpty")}
              height={208}
              skeletonType="chart"
            >
              <ScripeAreaChart
                ariaLabel={t("webhooks.flagship.intelligence.trendsTitle")}
                data={trendData}
                xKey="date"
                height={208}
                showLegend
                showLatestMarker
                yTickFormatter={(value) => formatCompactCount(value, language)}
                xTickFormatter={(value) => formatChartDayTick(value, language)}
                tooltipLabelFormatter={(value) => formatChartFullDate(value, language)}
                series={series}
              />
            </SectionState>
          )}
        </CardContent>
      </Card>

      {/* 2. Top webhook endpoints */}
      <Card className="flex h-full min-w-0 flex-col rounded-2xl lg:col-span-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t("webhooks.flagship.intelligence.topEndpointsTitle")}
          </CardTitle>
          <CardDescription>
            {t("webhooks.flagship.intelligence.topEndpointsSubtitle", { days })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          {isMetricsRestricted ? (
            <div className="flex h-[208px] items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
              {restrictedLabel}
            </div>
          ) : isUnavailable ? (
            <div className="flex h-[208px] items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
              {t("webhooks.flagship.intelligence.unavailable")}
            </div>
          ) : (
            <ScripeRankedBarList
              items={rankedItems}
              ariaLabel={t("webhooks.flagship.intelligence.topEndpointsTitle")}
              emptyMessage={t("webhooks.flagship.intelligence.topEndpointsEmpty")}
              isLoading={isLoading}
              skeletonRows={4}
            />
          )}
        </CardContent>
      </Card>

      {/* 3. Quick actions (borderless soft-hover rows) */}
      <Card className="flex h-full min-w-0 flex-col rounded-2xl lg:col-span-3">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            {t("webhooks.flagship.intelligence.quickActionsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 pt-0">
          <div className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)]">
            {canCreate && (
              <div className="py-1 first:pt-0">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onCreateClick}
                  className="-mx-2 h-auto w-[calc(100%+1rem)] items-center justify-between gap-2.5 rounded-xl px-2 py-2.5 text-start hover:bg-nx-hover"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-lg bg-[color:color-mix(in_srgb,var(--nx-raised)_80%,var(--nx-surface))] text-nx-ink-2"
                    >
                      <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                        {t("webhooks.flagship.intelligence.createAction")}
                      </div>
                      <div className="line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                        {t("webhooks.flagship.intelligence.createActionHint")}
                      </div>
                    </div>
                  </div>
                  <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
                </Button>
              </div>
            )}

            <div className="py-1 first:pt-0">
              <Button
                type="button"
                variant="ghost"
                onClick={onReviewAutoDisabled}
                className="-mx-2 h-auto w-[calc(100%+1rem)] items-center justify-between gap-2.5 rounded-xl px-2 py-2.5 text-start hover:bg-nx-hover"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={
                      autoDisabledCount > 0
                        ? "grid size-8 shrink-0 place-items-center rounded-lg bg-[color:color-mix(in_srgb,var(--nx-warning,#f59e0b)_14%,transparent)] text-nx-ink-2"
                        : "grid size-8 shrink-0 place-items-center rounded-lg bg-[color:color-mix(in_srgb,var(--nx-raised)_80%,var(--nx-surface))] text-nx-ink-2"
                    }
                  >
                    <AlertTriangle className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                      {t("webhooks.flagship.intelligence.autoDisabledAction")}
                    </div>
                    <div className="line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                      {t("webhooks.flagship.intelligence.autoDisabledActionHint")}
                    </div>
                  </div>
                </div>
                <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
              </Button>
            </div>

            {docsHref && (
              <div className="py-1 first:pt-0 last:pb-0">
                <Button
                  asChild
                  variant="ghost"
                  className="-mx-2 h-auto w-[calc(100%+1rem)] items-center justify-between gap-2.5 rounded-xl px-2 py-2.5 text-start hover:bg-nx-hover"
                >
                  <Link href={docsHref} target="_blank" rel="noopener noreferrer">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-lg bg-[color:color-mix(in_srgb,var(--nx-raised)_80%,var(--nx-surface))] text-nx-ink-2"
                      >
                        <BookOpen className="size-4" strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                          {t("webhooks.flagship.intelligence.docsAction")}
                        </div>
                        <div className="line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                          {t("webhooks.flagship.intelligence.docsActionHint")}
                        </div>
                      </div>
                    </div>
                    <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
