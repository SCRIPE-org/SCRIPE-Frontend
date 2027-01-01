"use client";

import { resolveIntlLocale } from "@core/common/utils";
import { Activity, CircleCheck, Gauge, Timer, type LucideIcon } from "lucide-react";
import { Card } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { apiKeyUsageSummary, canShowApiKeyQuota } from "../viewmodels/apiKeyUsageSummary";
import { useI18n } from "@core/providers/i18n-provider";
import type { ApiKeyStats } from "../../domain/entities/ApiKeyStats";

interface ApiKeyStatsCardsProps {
  stats: ApiKeyStats;
  isLoading: boolean;
}

function Metric({
  icon: Icon,
  label,
  value,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-nx-lg border border-nx-line bg-nx-surface p-4 transition-colors duration-nx-micro hover:border-nx-line-hi [overflow-wrap:anywhere]">
      <dt className="flex items-center justify-between gap-2 text-xs font-medium text-nx-ink-2">
        <span className="min-w-0">{label}</span>
        <Icon className="size-4 shrink-0 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
      </dt>
      <dd className="mt-2 space-y-1 tabular-nums">
        <div className="text-2xl font-semibold leading-tight text-nx-ink">{value}</div>
        {children && <div className="text-xs leading-relaxed text-nx-ink-3">{children}</div>}
      </dd>
    </div>
  );
}

export function ApiKeyStatsCards({ stats, isLoading }: ApiKeyStatsCardsProps) {
  const { t, language } = useI18n();

  const restricted = useIsApiKeyFieldRestricted();
  const total = stats.totalHits;
  const showTotal = !restricted("totalHits") && total !== null;
  const {
    monthlyQuota: quota,
    currentMonthHits,
    monthlyQuotaUsedPercent,
    avgResponseTimeMs,
    currentMinuteHits,
    effectiveRateLimitPerMinute,
  } = stats;
  const usage = apiKeyUsageSummary(stats, restricted);
  const showSuccess = usage.state === "confirmed";
  const quotaVisible = canShowApiKeyQuota(restricted);
  const showQuota = quotaVisible && currentMonthHits != null;
  const showLatency = avgResponseTimeMs != null && !restricted("avgResponseTimeMs");
  const showMinute = currentMinuteHits != null && !restricted("currentMinuteHits");
  const showRate =
    showMinute &&
    effectiveRateLimitPerMinute != null &&
    !restricted("effectiveRateLimitPerMinute") &&
    !restricted("rateLimitPerMinute");
  const count = [showTotal, showSuccess, showQuota, showLatency].filter(Boolean).length;
  if (!count) {
    if (restricted("totalHits") && restricted("avgResponseTimeMs") && !quotaVisible) return null;
    return isLoading ? (
      <Skeleton shape="block" className="h-20" />
    ) : (
      <output className="block text-sm text-nx-ink-2">{t("apikeys.error.stats")}</output>
    );
  }
  const columns = [
    "",
    "grid-cols-1",
    "grid-cols-2",
    "grid-cols-2 max-md:[&>:first-child]:col-span-2 md:grid-cols-3",
    "grid-cols-2 md:grid-cols-4",
  ][count];

  if (isLoading) {
    return (
      <Card className={`grid gap-4 p-4 ${columns}`} aria-busy>
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} shape="block" className="h-20" />
        ))}
      </Card>
    );
  }

  const number = new Intl.NumberFormat(resolveIntlLocale(language));
  const decimal = new Intl.NumberFormat(resolveIntlLocale(language), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const successPercent = new Intl.NumberFormat(resolveIntlLocale(language), {
    style: "percent",
    maximumFractionDigits: 3,
  });
  const quotaPercent = new Intl.NumberFormat(resolveIntlLocale(language), {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const successTone = {
    unknown: "",
    green: "text-success",
    yellow: "text-warning",
    red: "text-destructive",
  }[stats.successRateColor];
  const quotaTone = {
    unknown: "",
    green: "bg-success",
    yellow: "bg-warning",
    red: "bg-destructive",
  }[stats.quotaStatusColor];

  return (
    <dl className={`grid min-w-0 gap-3 ${columns}`}>
      {showTotal && (
        <Metric icon={Activity} label={t("apikeys.stats.totalHits")} value={number.format(total)}>
          {usage.state === "unconfirmed" && (
            <div className="text-nx-warning-strong">
              {t("apikeys.stats.successRateUnconfirmed")}
            </div>
          )}
          {showMinute && (
            <>
              <bdi>{number.format(currentMinuteHits)}</bdi> {t("apikeys.stats.thisMinute")}
            </>
          )}
        </Metric>
      )}
      {showSuccess && (
        <Metric
          icon={CircleCheck}
          label={t("apikeys.stats.successRate")}
          value={
            <bdi className={successTone}>
              {successPercent.format(usage.successRatePercent / 100)}
            </bdi>
          }
        >
          <div className="flex flex-wrap gap-x-2">
            <span>
              {number.format(usage.totalSuccessHits)} {t("apikeys.stats.successful")}
            </span>
            <span>
              {number.format(usage.totalFailureHits)} {t("apikeys.stats.failed")}
            </span>
            {usage.blockedHits != null && usage.blockedHits > 0 && (
              <span className="font-medium text-destructive">
                {number.format(usage.blockedHits)} {t("apikeys.stats.blocked")}
              </span>
            )}
          </div>
        </Metric>
      )}
      {showQuota && (
        <Metric
          icon={Gauge}
          label={t(quota == null ? "apikeys.stats.monthRequests" : "apikeys.stats.monthlyQuota")}
          value={
            quota == null ? (
              number.format(currentMonthHits)
            ) : (
              <bdi dir="ltr">
                {number.format(currentMonthHits)} / {number.format(quota)}
              </bdi>
            )
          }
        >
          {quota == null
            ? t("apikeys.stats.limitUnconfirmed")
            : quota > 0 &&
              monthlyQuotaUsedPercent != null && (
                <div className="flex items-center gap-2">
                  <div
                    aria-hidden="true"
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-nx-raised"
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-nx-standard ease-nx-enter motion-reduce:transition-none ${quotaTone}`}
                      style={{
                        width: `${Math.max(0, Math.min(monthlyQuotaUsedPercent, 100))}%`,
                      }}
                    />
                  </div>
                  <bdi>{quotaPercent.format(monthlyQuotaUsedPercent / 100)}</bdi>
                </div>
              )}
        </Metric>
      )}
      {showLatency && (
        <Metric
          icon={Timer}
          label={t("apikeys.stats.avgResponse")}
          value={
            <>
              <bdi>{decimal.format(avgResponseTimeMs)}</bdi>{" "}
              <span className="text-sm font-medium text-nx-ink-2">
                {t("apikeys.stats.milliseconds")}
              </span>
            </>
          }
        >
          {showRate && (
            <span className="inline-flex flex-wrap items-center gap-1">
              <span>{t("apikeys.stats.rateLimit")}</span>
              <bdi dir="ltr">
                {number.format(currentMinuteHits)} / {number.format(effectiveRateLimitPerMinute)}
              </bdi>
              <span>{t("apikeys.stats.perMin")}</span>
            </span>
          )}
        </Metric>
      )}
    </dl>
  );
}
