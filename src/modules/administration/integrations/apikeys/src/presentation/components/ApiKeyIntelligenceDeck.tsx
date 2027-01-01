"use client";

import { AlertTriangle, BookOpen, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { portalLink } from "@core/routing/docs";
import Link from "@core/routing/link";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart, ScripeRankedBarList, type RankedBarItem } from "@core/ui/chart";
import type { ApiKeyDashboardSummary } from "../../domain/entities/ApiKeyInsights";
import {
  formatCompactCount,
  formatLocalizedChartDate,
  formatLocalizedChartTooltipDate,
  resolveApiKeyIcon,
} from "../apiKeyVisualMeta";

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
  const ChevronIcon = direction === "rtl" ? ChevronLeft : ChevronRight;
  const docsHref = docsGuideHref();

  const trendData = (summary?.dailyTrend ?? []).map((point) => ({
    date: point.date,
    requests: point.requests,
  }));
  const number = new Intl.NumberFormat(resolveIntlLocale(language));
  const peakPoint = trendData.reduce<{ date: string; requests: number } | null>(
    (best, point) =>
      point.requests > 0 && (!best || point.requests > best.requests) ? point : best,
    null,
  );

  const topItems: RankedBarItem[] = (summary?.topKeys ?? []).map((item) => {
    const Icon = resolveApiKeyIcon(item.iconKey, item.useCase);
    return {
      id: item.id,
      label: item.name,
      leading: (
        <Icon
          className="h-[18px] w-[18px] shrink-0 text-nx-ink-3"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ),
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
      className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12"
    >
      {/* API Usage Trends (30d ECharts Area) */}
      <Card className="flex h-full flex-col rounded-2xl lg:col-span-5">
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 px-5 pb-2 pt-4">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-sm font-semibold text-nx-ink">
              {t("apikeys.flagship.intelligence.trendsTitle")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("apikeys.flagship.intelligence.trendsSubtitle", { days })}
            </CardDescription>
          </div>
          {!isUnavailable && !isLoading && peakPoint && (
            <div className="shrink-0 rounded-lg border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface px-2.5 py-1 text-end shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
              <div className="text-[11px] font-medium leading-tight text-nx-ink-3">
                {formatLocalizedChartDate(peakPoint.date, language)}
              </div>
              <div className="text-xs font-semibold leading-tight text-nx-ink tabular-nums">
                {t("apikeys.flagship.intelligence.peakCallout", {
                  count: number.format(peakPoint.requests),
                })}
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-end px-4 pb-3 pt-0">
          {isUnavailable ? (
            <p className="py-10 text-center text-xs text-nx-ink-3">
              {t("apikeys.flagship.intelligence.unavailable")}
            </p>
          ) : (
            <SectionState
              isLoading={isLoading}
              isEmpty={trendData.length === 0}
              emptyMessage={t("apikeys.flagship.intelligence.topKeysEmpty")}
              height={196}
              skeletonType="chart"
            >
              <ScripeAreaChart
                ariaLabel={t("apikeys.flagship.intelligence.trendsTitle")}
                data={trendData}
                xKey="date"
                height={196}
                showLegend={false}
                showPeakMarker
                yTickFormatter={(value) => formatCompactCount(value, language)}
                xTickFormatter={(value) => formatLocalizedChartDate(value, language)}
                tooltipLabelFormatter={(value) => formatLocalizedChartTooltipDate(value, language)}
                series={[
                  {
                    key: "requests",
                    label: t("apikeys.flagship.detail.requests"),
                    color: "var(--nx-accent-fill)",
                    areaOpacity: 0.42,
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
      <Card className="flex h-full flex-col rounded-2xl lg:col-span-4">
        <CardHeader className="px-5 pb-2 pt-4">
          <CardTitle className="text-sm font-semibold text-nx-ink">
            {t("apikeys.flagship.intelligence.topKeysTitle")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("apikeys.flagship.intelligence.topKeysSubtitle", { days })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 px-5 pb-4 pt-1">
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

      {/* Quick Actions — borderless soft-hover rows */}
      <Card className="flex h-full flex-col rounded-2xl lg:col-span-3">
        <CardHeader className="px-5 pb-2 pt-4">
          <CardTitle className="text-sm font-semibold text-nx-ink">
            {t("apikeys.flagship.intelligence.quickActionsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 px-3 pb-3 pt-0">
          <div className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)]">
            {canCreate && (
              <Button
                type="button"
                variant="ghost"
                onClick={onCreate}
                className="flex h-auto min-h-0 w-full items-center justify-between gap-2.5 rounded-xl border-0 px-2.5 py-2.5 text-start font-normal hover:bg-nx-hover"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Plus
                    className="h-[18px] w-[18px] shrink-0 text-nx-ink-3"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium leading-snug text-nx-ink">
                      {t("apikeys.flagship.intelligence.createAction")}
                    </span>
                    <span className="block line-clamp-2 whitespace-normal text-xs leading-snug text-nx-ink-3">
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
              className="flex h-auto min-h-0 w-full items-center justify-between gap-2.5 rounded-xl border-0 px-2.5 py-2.5 text-start font-normal hover:bg-nx-hover"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <AlertTriangle
                  className="h-[18px] w-[18px] shrink-0 text-nx-ink-3"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium leading-snug text-nx-ink">
                    {t("apikeys.flagship.intelligence.nearLimitAction")}
                  </span>
                  <span className="block line-clamp-2 whitespace-normal text-xs leading-snug text-nx-ink-3">
                    {t("apikeys.flagship.intelligence.nearLimitActionHint")}
                  </span>
                </span>
              </span>
              <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
            </Button>

            {docsHref && (
              <Link
                href={docsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2.5 text-start transition-colors duration-nx-micro hover:bg-nx-hover focus-visible:shadow-nx-focus focus-visible:outline-none"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <BookOpen
                    className="h-[18px] w-[18px] shrink-0 text-nx-ink-3"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium leading-snug text-nx-ink">
                      {t("apikeys.flagship.intelligence.docsAction")}
                    </span>
                    <span className="block line-clamp-2 whitespace-normal text-xs leading-snug text-nx-ink-3">
                      {t("apikeys.flagship.intelligence.docsActionHint")}
                    </span>
                  </span>
                </span>
                <ChevronIcon className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
