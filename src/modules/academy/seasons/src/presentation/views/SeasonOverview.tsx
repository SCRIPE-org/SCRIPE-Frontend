import { useState, useEffect } from "react";
import { Layers, Users, CheckCircle2, AlertCircle, ArrowRight, Info } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Alert, AlertDescription } from "@core/ui/alert";
import { LoadingRegion } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";
import type { SeasonDetails } from "./seasonTypes";

export function SeasonOverview({ vm, target, seasonMetrics, handleTabChange }: SeasonDetails) {
  const { state } = vm;
  const { t, language } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(clock);
  }, []);
  const getCountdownText = (end?: string) => {
    if (!end) return t("academySeasons.countdown.unspecified");
    const diff = new Date(end).getTime() - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return t("academySeasons.countdown.ended");
    if (days === 0) return t("academySeasons.countdown.endsToday");
    return `${days} ${t("academySeasons.countdown.daysRemainingSuffix")}`;
  };

  const metricsRows = [
    {
      label: t("academySeasons.overview.programsPublished"),
      countText: `${seasonMetrics.programsWithSeasonOffering} / ${seasonMetrics.totalPrograms} ${t("academySeasons.overview.programsUnit")}`,
      rate: seasonMetrics.programsRate,
    },
    {
      label: t("academySeasons.overview.groupsWithCoaches"),
      countText: `${seasonMetrics.groupsWithCoaches} / ${seasonMetrics.totalSeasonGroups} ${t("academySeasons.overview.groupsUnit")}`,
      rate: seasonMetrics.groupsRate,
    },
    {
      label: t("academySeasons.overview.sessionsWithLocation"),
      countText: `${seasonMetrics.sessionsWithLocation} / ${seasonMetrics.totalSeasonSessions} ${t("academySeasons.overview.sessionsUnit")}`,
      rate: seasonMetrics.sessionsRate,
    },
    {
      label: t("academySeasons.overview.capacityFilled"),
      countText: `${seasonMetrics.totalSeasonEnrolled} / ${seasonMetrics.totalSeasonCapacity} ${t("academySeasons.overview.seatsUnit")}`,
      rate: seasonMetrics.capacityRate,
    },
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        <div className="space-y-1 rounded-xl border border-nx-line bg-nx-raised p-3.5">
          <div className="text-xs font-medium text-nx-ink-2">
            {t("academySeasons.overview.seasonStart")}
          </div>
          <strong className="block text-sm font-semibold text-nx-ink tabular-nums">
            {new Date(target.startDate).toLocaleDateString(language, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </strong>
          <p className="text-[11px] text-nx-ink-2">{t("academySeasons.overview.storedDateNote")}</p>
        </div>

        <div className="space-y-1 rounded-xl border border-nx-line bg-nx-raised p-3.5">
          <div className="text-xs font-medium text-nx-ink-2">
            {t("academySeasons.overview.seasonEndCountdown")}
          </div>
          <strong className="block text-sm font-semibold text-nx-ink tabular-nums">
            {new Date(target.endDate).toLocaleDateString(language, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </strong>
          <p className="text-[10px] font-semibold text-nx-accent">
            {getCountdownText(target.endDate)}
          </p>
        </div>
      </div>

      {!state.metricsLoading && !state.metricsLoaded && (
        <Alert variant="default">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription className="text-xs">
            {t("academySeasons.metricsWithheld")}
          </AlertDescription>
        </Alert>
      )}

      {state.metricsLoaded && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-nx-ink">
              {t("academySeasons.overview.readinessTitle")}
            </div>
            {state.metricsLoading && (
              <LoadingRegion loading={true} className="inline-flex">
                <Skeleton shape="chip" className="h-4 w-14" />
              </LoadingRegion>
            )}
          </div>
          {metricsRows.map((row) => (
            <div key={row.label} className="space-y-1 text-xs">
              <div className="flex justify-between font-semibold">
                <span className="text-nx-ink-2">{row.label}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-nx-ink-2 tabular-nums">
                    {row.countText}
                  </span>
                  <span className="font-mono font-semibold text-nx-accent tabular-nums">
                    {row.rate}%
                  </span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-nx-raised">
                <div
                  className="h-full rounded-full bg-nx-accent-fill transition-[width] duration-nx-panel ease-nx-enter"
                  style={{ width: `${row.rate}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2.5 pt-2">
        <div className="text-xs font-semibold text-nx-ink">
          {t("academySeasons.overview.destinationsTitle")}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleTabChange("offerings")}
            className="flex h-auto flex-col items-start justify-between gap-2 p-3 text-start"
          >
            <div className="flex w-full items-center justify-between">
              <Layers className="size-4 text-nx-accent" aria-hidden="true" />
              <ArrowRight className="size-3.5 text-nx-ink-2 rtl:rotate-180" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-xs font-bold text-nx-ink">
                {t("academySeasons.overview.programOfferings")}
              </span>
              <span className="text-[11px] font-semibold text-nx-accent">
                {state.metricsLoaded ? seasonMetrics.seasonOfferings.length : "—"}{" "}
                {t("academySeasons.overview.offeringsLinkedSuffix")}
              </span>
            </div>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleTabChange("groups")}
            className="flex h-auto flex-col items-start justify-between gap-2 p-3 text-start"
          >
            <div className="flex w-full items-center justify-between">
              <Users className="size-4 text-nx-warning-strong" aria-hidden="true" />
              <ArrowRight className="size-3.5 text-nx-ink-2 rtl:rotate-180" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-xs font-bold text-nx-ink">
                {t("academySeasons.overview.trainingGroups")}
              </span>
              <span className="text-[11px] font-semibold text-nx-warning-strong">
                {state.metricsLoaded ? seasonMetrics.seasonGroups.length : "—"}{" "}
                {t("academySeasons.overview.activeCohortsSuffix")}
              </span>
            </div>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleTabChange("enrollment")}
            className="flex h-auto flex-col items-start justify-between gap-2 p-3 text-start"
          >
            <div className="flex w-full items-center justify-between">
              <CheckCircle2 className="size-4 text-info" aria-hidden="true" />
              <ArrowRight className="size-3.5 text-nx-ink-2 rtl:rotate-180" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-xs font-bold text-nx-ink">
                {t("academySeasons.overview.seasonEnrollments")}
              </span>
              <span className="text-[11px] font-semibold text-info">
                {state.metricsLoaded ? seasonMetrics.seasonActiveEnrollments.length : "—"}{" "}
                {t("academySeasons.overview.activeRecordsSuffix")}
              </span>
            </div>
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-nx-line bg-nx-raised p-3 text-xs text-nx-ink-2">
        <Info className="mt-0.5 size-4 shrink-0 text-nx-accent" aria-hidden="true" />
        <p>{t("academySeasons.overview.immutableNote")}</p>
      </div>
    </div>
  );
}
