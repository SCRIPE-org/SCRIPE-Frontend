import { Activity } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Card } from "@core/ui/card";
import type { summarizeTrials } from "./trialSummary";
export function TrialProgress({ summary }: { summary: ReturnType<typeof summarizeTrials> }) {
  const { t } = useI18n();
  const {
    pendingCount: pendingTrialsCount,
    scheduledCount: inProgressTrialsCount,
    completedTrialsCount,
    totalTrialsCount,
    progressPercent,
    completedDash,
    inProgressDash,
    circumference,
  } = summary;
  return (
    <Card className="border-nx-line bg-nx-raised p-4">
      <div className="flex items-center justify-between pb-3 border-b border-nx-line">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-nx-accent" aria-hidden="true" />
          <h2 className="text-sm font-bold text-nx-ink">
            {t("academyTrials.evalProgressHeading")}
          </h2>
        </div>
        <span className="text-xs text-nx-ink-2">
          {t("academyTrials.totalTrialsLabel", { count: totalTrialsCount })}
        </span>
      </div>

      <div className="flex items-center justify-between gap-4 mt-3">
        <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
          <svg
            className="w-full h-full transform -rotate-90"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="40" stroke="var(--nx-line)" strokeWidth="12" fill="none" />
            {inProgressDash > 0 && (
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="var(--nx-warning)"
                strokeWidth="12"
                fill="none"
                strokeDasharray={`${inProgressDash} ${circumference}`}
                strokeDashoffset={`-${completedDash}`}
              />
            )}
            {completedDash > 0 && (
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="var(--nx-accent-fill)"
                strokeWidth="12"
                fill="none"
                strokeDasharray={`${completedDash} ${circumference}`}
                strokeDashoffset="0"
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-semibold tabular-nums text-nx-ink leading-none">
              {progressPercent}%
            </span>
            <span className="text-xs text-nx-ink-2 mt-0.5">
              {t("academyTrials.completedPctLabel")}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-nx-ink-2">{t("academyTrials.legendCompleted")}</span>
            <span className="font-semibold tabular-nums text-nx-ink">{completedTrialsCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-nx-ink-2">{t("academyTrials.legendScheduled")}</span>
            <span className="font-semibold tabular-nums text-nx-ink">{inProgressTrialsCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-nx-ink-2">{t("academyTrials.legendPending")}</span>
            <span className="font-semibold tabular-nums text-nx-ink">{pendingTrialsCount}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
