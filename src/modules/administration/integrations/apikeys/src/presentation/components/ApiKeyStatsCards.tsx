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
  tint,
  label,
  value,
  children,
}: {
  icon: LucideIcon;
  tint: string;
  label: string;
  value: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-nx-lg border border-nx-line bg-nx-surface p-3 [overflow-wrap:anywhere] md:p-4">
      <dt className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
        <span className={`grid size-8 shrink-0 place-items-center rounded-nx-md ${tint}`}>
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
        {label}
      </dt>
      <dd className="mt-1 space-y-1.5 tabular-nums">
        <div className="text-xl font-bold leading-tight text-nx-ink md:text-2xl">{value}</div>
        {children && <div className="text-xs leading-relaxed text-nx-ink-2">{children}</div>}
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
        <Metric
          icon={Activity}
          tint="bg-nx-accent-wash text-nx-accent"
          label={t("apikeys.stats.totalHits")}
          value={number.format(total)}
        >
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
          tint="bg-success/10 text-success"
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
          tint="bg-nx-info/10 text-nx-info"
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
          tint="bg-nx-warning/10 text-nx-warning-strong"
          label={t("apikeys.stats.avgResponse")}
          value={
            <>
              <bdi>{decimal.format(avgResponseTimeMs)}</bdi>{" "}
              <span className="text-sm font-medium">{t("apikeys.stats.milliseconds")}</span>
            </>
          }
        >
          {showRate && (
            <>
              {t("apikeys.stats.rateLimit")}{" "}
              <bdi dir="ltr">
                {number.format(currentMinuteHits)} / {number.format(effectiveRateLimitPerMinute)}
              </bdi>
              {t("apikeys.stats.perMin")}
            </>
          )}
        </Metric>
      )}
    </dl>
  );
}
