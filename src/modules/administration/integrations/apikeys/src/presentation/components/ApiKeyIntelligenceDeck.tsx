"use client";

import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Plus } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { formatUtc } from "@core/common/utils";
import { portalLink } from "@core/routing/docs";
import Link from "@core/routing/link";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart, ScripeRankedBarList, type RankedBarItem } from "@core/ui/chart";
import type { ApiKeyDashboardSummary } from "../../domain/entities/ApiKeyInsights";
import { formatCompactCount, resolveApiKeyIcon, resolveApiKeyIconTone } from "../apiKeyVisualMeta";

function docsGuideHref(): string | null {
  try {
    const docs = portalLink("/technical/modules/integrations-overview");
    if (docs.username || docs.password) return null;
    return docs.href;
  } catch {
    return null;
  }
}

interface ApiKeyIntelligenceDeckProps {
  summary: ApiKeyDashboardSummary | null;
  isLoading: boolean;
  isUnavailable: boolean;
  days: number;
  canCreate: boolean;
  onCreate: () => void;
  onFilterNearLimit: () => void;
}

/**
 * Bottom 3-Card Flagship Intelligence Deck for API Keys List:
 * API Usage Trends (30d ECharts area) | Top API Key Usage (ranked bars) | Quick Actions.
 */
export function ApiKeyIntelligenceDeck({
  summary,
  isLoading,
  isUnavailable,
  days,
  canCreate,
  onCreate,
  onFilterNearLimit,
}: ApiKeyIntelligenceDeckProps) {
  const { t, language, direction } = useI18n();
  const ChevronIcon = direction === "rtl" ? ArrowLeft : ArrowRight;
  const docsHref = docsGuideHref();

  const trendData = (summary?.dailyTrend ?? []).map((point) => ({
    date: point.date,
    requests: point.requests,
  }));

  const topItems: RankedBarItem[] = (summary?.topKeys ?? []).map((item) => {
    const Icon = resolveApiKeyIcon(item.iconKey, item.useCase);
    const tone = resolveApiKeyIconTone(item.iconColor, item.useCase);
    return {
      id: item.id,
      label: item.name,
      leading: <EntityIconTile icon={Icon} tone={tone} size="sm" />,
      value: item.requestsInPeriod,
      formattedValue: formatCompactCount(item.requestsInPeriod, language),
      shareLabel:
        item.requestsInPeriod > 0 && Math.round(item.sharePct) === 0
          ? "(<1%)"
          : `(${Math.round(item.sharePct)}%)`,
      tone: item.isNearLimit ? "warning" : "accent",
      href: `/integrations/apikeys/${item.id}`,
    };
  });

  const maxTopValue =
    summary?.totalRequestsPeriod && summary.totalRequestsPeriod > 0
      ? summary.totalRequestsPeriod
      : undefined;

  return (
    <section
      aria-label={t("apikeys.flagship.intelligence.trendsTitle")}
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* API Usage Trends (30d ECharts Area) */}
      <Card className="lg:col-span-5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            {t("apikeys.flagship.intelligence.trendsTitle")}
          </CardTitle>
          <CardDescription>
            {t("apikeys.flagship.intelligence.trendsSubtitle", { days })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isUnavailable ? (
            <p className="py-10 text-center text-xs text-nx-ink-3">
              {t("apikeys.flagship.intelligence.unavailable")}
            </p>
          ) : (
            <SectionState
              isLoading={isLoading}
              isEmpty={trendData.length === 0}
              emptyMessage={t("apikeys.flagship.intelligence.topKeysEmpty")}
              height={210}
              skeletonType="chart"
            >
              <ScripeAreaChart
                ariaLabel={t("apikeys.flagship.intelligence.trendsTitle")}
                data={trendData}
                xKey="date"
                height={210}
                showLegend={false}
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
                series={[
                  {
                    key: "requests",
                    label: t("apikeys.flagship.detail.requests"),
                    color: "var(--nx-accent-fill-border)",
                    areaOpacity: 0.34,
                    areaEndOpacity: 0.02,
                    lineWidth: 2,
                  },
                ]}
              />
            </SectionState>
          )}
        </CardContent>
      </Card>

      {/* Top API Key Usage */}
      <Card className="lg:col-span-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t("apikeys.flagship.intelligence.topKeysTitle")}
          </CardTitle>
          <CardDescription>
            {t("apikeys.flagship.intelligence.topKeysSubtitle", { days })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isUnavailable ? (
            <p className="py-10 text-center text-xs text-nx-ink-3">
              {t("apikeys.flagship.intelligence.unavailable")}
            </p>
          ) : (
            <ScripeRankedBarList
              items={topItems}
              maxValue={maxTopValue}
              isLoading={isLoading}
              ariaLabel={t("apikeys.flagship.intelligence.topKeysTitle")}
              emptyMessage={t("apikeys.flagship.intelligence.topKeysEmpty")}
            />
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="lg:col-span-3">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t("apikeys.flagship.intelligence.quickActionsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {canCreate && (
            <Button
              type="button"
              variant="ghost"
              onClick={onCreate}
              className="flex h-auto w-full items-center justify-between gap-3 rounded-nx-md border border-nx-line bg-nx-raised/40 px-3 py-2.5 text-start hover:border-nx-line-hi hover:bg-nx-hover"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <EntityIconTile icon={Plus} tone="lime" size="sm" />
                <span className="min-w-0">
                  <span className="block line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                    {t("apikeys.flagship.intelligence.createAction")}
                  </span>
                  <span className="block line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                    {t("apikeys.flagship.intelligence.createActionHint")}
                  </span>
                </span>
              </span>
              <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            onClick={onFilterNearLimit}
            className="flex h-auto w-full items-center justify-between gap-3 rounded-nx-md border border-nx-line bg-nx-raised/40 px-3 py-2.5 text-start hover:border-nx-line-hi hover:bg-nx-hover"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <EntityIconTile icon={AlertTriangle} tone="amber" size="sm" />
              <span className="min-w-0">
                <span className="block line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                  {t("apikeys.flagship.intelligence.nearLimitAction")}
                </span>
                <span className="block line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                  {t("apikeys.flagship.intelligence.nearLimitActionHint")}
                </span>
              </span>
            </span>
            <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>

          {docsHref && (
            <Button
              asChild
              variant="ghost"
              className="flex h-auto w-full items-center justify-between gap-3 rounded-nx-md border border-nx-line bg-nx-raised/40 px-3 py-2.5 text-start hover:border-nx-line-hi hover:bg-nx-hover"
            >
              <Link href={docsHref} target="_blank" rel="noopener noreferrer">
                <span className="flex min-w-0 items-center gap-2.5">
                  <EntityIconTile icon={BookOpen} tone="sky" size="sm" />
                  <span className="min-w-0">
                    <span className="block line-clamp-2 whitespace-normal text-sm font-medium leading-snug text-nx-ink">
                      {t("apikeys.flagship.intelligence.docsAction")}
                    </span>
                    <span className="block line-clamp-2 whitespace-normal text-xs font-normal leading-snug text-nx-ink-3">
                      {t("apikeys.flagship.intelligence.docsActionHint")}
                    </span>
                  </span>
                </span>
                <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
