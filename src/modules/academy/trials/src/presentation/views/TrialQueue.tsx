import { Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { preferredName } from "@modules/academy/shared";
import type { AcademyTrial } from "../../domain/entities/AcademyTrial";
import { useAcademyTrialsViewModel } from "../viewmodels/useAcademyTrialsViewModel";
import { TrialStatusBadge, getAthleteInitials } from "./TrialStatusBadge";
type Model = ReturnType<typeof useAcademyTrialsViewModel>;
export function TrialQueue({
  vm,
  selectedTrial,
  setSelectedTrialId,
  filteredTrials,
  openSchedule,
}: {
  vm: Model;
  selectedTrial: AcademyTrial | null;
  setSelectedTrialId: (id: string) => void;
  openSchedule: () => void;
  filteredTrials: AcademyTrial[];
}) {
  const { t, language } = useI18n();
  return (
    <Card className="lg:col-span-3 border-nx-line bg-nx-raised p-4 flex flex-col justify-between min-h-[600px]">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-nx-line">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-nx-accent" aria-hidden="true" />
            <h2 className="text-sm font-bold text-nx-ink">{t("academyTrials.queueHeading")}</h2>
          </div>
          <Badge variant="outline">{filteredTrials.length}</Badge>
        </div>

        {vm.loading ? (
          <LoadingRegion loading={true} label={t("academyTrials.loadingQueue")} className="py-4">
            <div className="space-y-3">
              <TableSkeleton rows={5} columns={2} />
              <p className="text-center text-xs text-nx-ink-2">{t("academyTrials.loadingQueue")}</p>
            </div>
          </LoadingRegion>
        ) : filteredTrials.length === 0 ? (
          <div className="py-16 text-center text-nx-ink-2 space-y-3">
            <Users className="h-8 w-8 text-nx-ink-3 mx-auto" aria-hidden="true" />
            <p className="text-xs font-medium text-nx-ink">{t("academyTrials.queueEmptyTitle")}</p>
            <p className="text-xs text-nx-ink-2 max-w-xs mx-auto">
              {t("academyTrials.queueEmptyHint")}
            </p>
            {vm.canCreate && (
              <Button type="button" variant="outline" size="sm" onClick={openSchedule}>
                {t("academyTrials.scheduleTrial")}
              </Button>
            )}
          </div>
        ) : (
          <div className="max-h-[520px] overflow-y-auto mt-2 space-y-1.5">
            {filteredTrials.map((trial) => {
              const isSelected = selectedTrial?.id === trial.id;
              const athleteName =
                preferredName(trial.athleteNameEn, trial.athleteNameAr, language) ||
                t("academyTrials.athleteFallback");
              const offeringName =
                preferredName(trial.offeringNameEn, trial.offeringNameAr, language) || "—";
              const initials = getAthleteInitials(trial.athleteNameEn, trial.athleteNameAr);

              return (
                <Button
                  key={trial.id}
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedTrialId(trial.id)}
                  className={`w-full h-auto flex-col items-stretch text-start p-3 rounded-xl border transition-colors ${
                    isSelected
                      ? "border-nx-accent bg-nx-accent-wash"
                      : "border-nx-line bg-nx-surface hover:border-nx-line-hi"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 mb-1.5">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold border border-nx-line bg-nx-raised text-nx-accent shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-nx-ink truncate">
                        <bdi>{athleteName}</bdi>
                      </h3>
                      <p
                        dir="ltr"
                        className="text-xs text-nx-ink-3 truncate font-mono tabular-nums"
                      >
                        {[trial.scheduledDate, trial.scheduledTime, trial.sportCode]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs mt-1 pt-1.5 border-t border-nx-line">
                    <span className="text-nx-ink-2 truncate max-w-[130px]">
                      <bdi>{offeringName}</bdi>
                    </span>
                    <TrialStatusBadge status={trial.status} t={t} />
                  </div>
                </Button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-nx-line text-xs text-nx-ink-2 mt-2">
        <span>
          {t("academyTrials.showingCount", {
            shown: filteredTrials.length,
            total: vm.trials.length,
          })}
        </span>
      </div>
    </Card>
  );
}
