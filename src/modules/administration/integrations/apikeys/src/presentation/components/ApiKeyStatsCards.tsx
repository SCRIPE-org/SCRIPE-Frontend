"use client";

import { Card } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { useI18n } from "@core/providers/i18n-provider";
import type { ApiKeyStats } from "../../domain/entities/ApiKeyStats";

interface ApiKeyStatsCardsProps {
  stats: ApiKeyStats;
  isLoading: boolean;
}

function Metric({
  label,
  value,
  children,
}: {
  label: string;
  value: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-center bg-nx-surface p-4 [overflow-wrap:anywhere] md:px-5">
      <dt className="text-sm font-medium text-nx-ink-2">{label}</dt>
      <dd className="mt-1 space-y-1.5 tabular-nums">
        <div className="text-lg font-semibold leading-tight text-nx-ink md:text-xl">{value}</div>
        <div className="text-xs leading-relaxed text-nx-ink-2">{children}</div>
      </dd>
    </div>
  );
}

export function ApiKeyStatsCards({ stats, isLoading }: ApiKeyStatsCardsProps) {
  const { t, language } = useI18n();

  if (isLoading) {
    return (
      <Card className="grid grid-cols-2 gap-4 p-4 lg:grid-cols-4" aria-busy>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} shape="block" className="h-20" />
        ))}
      </Card>
    );
  }

  const quota = stats.monthlyQuota;
  const number = new Intl.NumberFormat(language);
  const decimal = new Intl.NumberFormat(language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const successTone = {
    green: "text-success",
    yellow: "text-warning",
    red: "text-destructive",
  }[stats.successRateColor];
  const quotaTone = {
    green: "bg-success",
    yellow: "bg-warning",
    red: "bg-destructive",
  }[stats.quotaStatusColor];

  return (
    <Card className="overflow-hidden">
      <dl className="grid h-full grid-cols-2 gap-px bg-nx-line md:grid-cols-4 xl:grid-cols-2">
        <Metric label={t("apikeys.stats.totalHits")} value={number.format(stats.totalHits)}>
          <bdi>{number.format(stats.currentMinuteHits)}</bdi> {t("apikeys.stats.thisMinute")}
        </Metric>
        <Metric
          label={t("apikeys.stats.successRate")}
          value={
            <bdi dir="ltr" className={successTone}>
              {number.format(stats.successRatePercent)}%
            </bdi>
          }
        >
          <div className="flex flex-wrap gap-x-2">
            <span>
              {number.format(stats.totalSuccessHits)} {t("apikeys.stats.successful")}
            </span>
            <span>
              {number.format(stats.totalFailureHits)} {t("apikeys.stats.failed")}
            </span>
            {stats.blockedHits > 0 && (
              <span className="font-medium text-destructive">
                {number.format(stats.blockedHits)} {t("apikeys.stats.blocked")}
              </span>
            )}
          </div>
        </Metric>
        <Metric
          label={t("apikeys.stats.monthlyQuota")}
          value={
            quota === null ? (
              t("apikeys.stats.unlimited")
            ) : (
              <bdi dir="ltr">
                {number.format(stats.currentMonthHits)} / {number.format(quota)}
              </bdi>
            )
          }
        >
          {quota === null
            ? t("apikeys.stats.noLimit")
            : quota > 0 && (
                <div className="flex items-center gap-2">
                  <div
                    aria-hidden="true"
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-nx-raised"
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-nx-standard ease-nx-enter motion-reduce:transition-none ${quotaTone}`}
                      style={{
                        width: `${Math.max(0, Math.min(stats.monthlyQuotaUsedPercent, 100))}%`,
                      }}
                    />
                  </div>
                  <bdi dir="ltr">{decimal.format(stats.monthlyQuotaUsedPercent)}%</bdi>
                </div>
              )}
        </Metric>
        <Metric
          label={t("apikeys.stats.avgResponse")}
          value={
            <>
              <bdi>{decimal.format(stats.avgResponseTimeMs)}</bdi>{" "}
              <span className="text-sm font-medium">{t("apikeys.stats.milliseconds")}</span>
            </>
          }
        >
          {t("apikeys.stats.rateLimit")}{" "}
          <bdi dir="ltr">
            {number.format(stats.currentMinuteHits)} /{" "}
            {number.format(stats.effectiveRateLimitPerMinute)}
          </bdi>
          {t("apikeys.stats.perMin")}
        </Metric>
      </dl>
    </Card>
  );
}
