"use client";

import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Plus } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { portalLink } from "@core/routing/docs";
import Link from "@core/routing/link";
import { formatUtc } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart, ScripeRankedBarList, type RankedBarItem } from "@core/ui/chart";
import type { WebhookDashboardSummary } from "../../domain/entities/WebhookDashboard";
import {
  formatCompactCount,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";

interface WebhookIntelligenceDeckProps {
  summary: WebhookDashboardSummary | null;
  isLoading: boolean;
  isUnavailable: boolean;
  canCreate: boolean;
  days: number;
  onCreateClick: () => void;
  onReviewAutoDisabled: () => void;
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
}: WebhookIntelligenceDeckProps) {
  const { t, language, direction } = useI18n();
  const ArrowIcon = direction === "rtl" ? ArrowLeft : ArrowRight;
  const docsHref = resolveDocsGuideHref();

  const trendData = (summary?.dailyTrend ?? []).map((point) => ({
    date: point.date,
    delivered: point.delivered,
    failed: point.failed,
  }));

  const totalDeliveries = summary?.totalDeliveriesPeriod ?? 0;
  const autoDisabledCount = summary?.autoDisabledEndpoints ?? 0;

  const rankedItems: RankedBarItem[] = (summary?.topEndpoints ?? []).map((item) => {
    const Icon = resolveWebhookIcon(item.iconKey, item.useCase);
    const tone = item.isAutoDisabled
      ? "warning"
      : resolveWebhookIconTone(item.iconColor, item.useCase);
    const rawSharePct =
      typeof item.sharePct === "number" && Number.isFinite(item.sharePct)
        ? item.sharePct
        : totalDeliveries > 0
          ? (item.deliveriesInPeriod / totalDeliveries) * 100
          : 0;
    const shareLabel =
      item.deliveriesInPeriod > 0 && Math.round(rawSharePct) === 0
        ? "<1%"
        : `${Math.round(rawSharePct)}%`;

    return {
      id: item.id,
      leading: <EntityIconTile icon={Icon} tone={tone} size="sm" />,
      label: item.name || item.description || item.urlHost,
      subtitle: (
        <span dir="ltr" className="block truncate text-start font-mono text-xs text-nx-ink-3">
          {item.urlHost}
        </span>
      ),
      value: item.deliveriesInPeriod,
      formattedValue: formatCompactCount(item.deliveriesInPeriod, language),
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
      areaOpacity: 0.34,
      areaEndOpacity: 0.02,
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
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* 1. Delivery volume trends */}
      <Card className="min-w-0 lg:col-span-5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            {t("webhooks.flagship.intelligence.trendsTitle")}
          </CardTitle>
          <CardDescription>
            {t("webhooks.flagship.intelligence.trendsSubtitle", { days })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isUnavailable ? (
            <div className="flex h-[240px] items-center justify-center rounded-nx-md border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
              {t("webhooks.flagship.intelligence.unavailable")}
            </div>
          ) : (
            <SectionState
              isLoading={isLoading}
              isEmpty={!isLoading && trendData.length === 0}
              emptyMessage={t("webhooks.flagship.intelligence.topEndpointsEmpty")}
              height={240}
              skeletonType="chart"
            >
              <ScripeAreaChart
                ariaLabel={t("webhooks.flagship.intelligence.trendsTitle")}
                data={trendData}
                xKey="date"
                height={240}
                showLegend
                showLatestMarker
                yTickFormatter={(value) => formatCompactCount(value, language)}
                xTickFormatter={(value) => {
                  try {
                    return formatUtc(value, "MMM d");
                  } catch {
                    return value;
                  }
                }}
                tooltipLabelFormatter={(value) => {
                  try {
                    return formatUtc(value, "MMM d, yyyy");
                  } catch {
                    return value;
                  }
                }}
                series={series}
              />
            </SectionState>
          )}
        </CardContent>
      </Card>

      {/* 2. Top webhook endpoints */}
      <Card className="min-w-0 lg:col-span-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t("webhooks.flagship.intelligence.topEndpointsTitle")}
          </CardTitle>
          <CardDescription>
            {t("webhooks.flagship.intelligence.topEndpointsSubtitle", { days })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isUnavailable ? (
            <div className="flex h-[220px] items-center justify-center rounded-nx-md border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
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

      {/* 3. Quick actions */}
      <Card className="min-w-0 lg:col-span-3">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t("webhooks.flagship.intelligence.quickActionsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {canCreate && (
            <Button
              type="button"
              variant="outline"
              onClick={onCreateClick}
              className="h-auto w-full items-center justify-between gap-3 rounded-nx-md border-nx-line bg-nx-surface px-3 py-2.5 text-start hover:bg-nx-hover"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <EntityIconTile icon={Plus} tone="lime" size="sm" />
                <div className="min-w-0">
                  <div className="line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                    {t("webhooks.flagship.intelligence.createAction")}
                  </div>
                  <div className="line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                    {t("webhooks.flagship.intelligence.createActionHint")}
                  </div>
                </div>
              </div>
              <ArrowIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={onReviewAutoDisabled}
            className="h-auto w-full items-center justify-between gap-3 rounded-nx-md border-nx-line bg-nx-surface px-3 py-2.5 text-start hover:bg-nx-hover"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <EntityIconTile
                icon={AlertTriangle}
                tone={autoDisabledCount > 0 ? "amber" : "slate"}
                size="sm"
              />
              <div className="min-w-0">
                <div className="line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                  {t("webhooks.flagship.intelligence.autoDisabledAction")}
                </div>
                <div className="line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                  {t("webhooks.flagship.intelligence.autoDisabledActionHint")}
                </div>
              </div>
            </div>
            <ArrowIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>

          {docsHref && (
            <Button
              asChild
              variant="outline"
              className="h-auto w-full items-center justify-between gap-3 rounded-nx-md border-nx-line bg-nx-surface px-3 py-2.5 text-start hover:bg-nx-hover"
            >
              <Link href={docsHref} target="_blank" rel="noopener noreferrer">
                <div className="flex min-w-0 items-center gap-2.5">
                  <EntityIconTile icon={BookOpen} tone="sky" size="sm" />
                  <div className="min-w-0">
                    <div className="line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                      {t("webhooks.flagship.intelligence.docsAction")}
                    </div>
                    <div className="line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                      {t("webhooks.flagship.intelligence.docsActionHint")}
                    </div>
                  </div>
                </div>
                <ArrowIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
