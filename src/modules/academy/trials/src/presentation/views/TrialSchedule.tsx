import { useMemo } from "react";
import { Calendar } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { parseUtcCalendarDate } from "@core/utils/date";
import { preferredName } from "@modules/academy/shared";
import type { AcademyTrial } from "../../domain/entities/AcademyTrial";
import { useAcademyTrialsViewModel } from "../viewmodels/useAcademyTrialsViewModel";
import { TrialStatusBadge } from "./TrialStatusBadge";
type Model = ReturnType<typeof useAcademyTrialsViewModel>;
export function TrialSchedule({
  vm,
  selectedTrial,
  setSelectedTrialId,
  openSchedule,
  todayIso,
  selectedDate,
  setSelectedDate,
}: {
  vm: Model;
  selectedTrial: AcademyTrial | null;
  setSelectedTrialId: (id: string) => void;
  openSchedule: () => void;
  todayIso: string;
  selectedDate: string;
  setSelectedDate: (value: string) => void;
}) {
  const { t, language } = useI18n();
  const { trials } = vm;
  const sessionsOnDate = useMemo(
    () => trials.filter((tr) => tr.scheduledDate === selectedDate),
    [selectedDate, trials],
  );

  const formattedSelectedDate = useMemo(() => {
    const parsed = parseUtcCalendarDate(selectedDate);
    if (!parsed) return selectedDate;
    return parsed.toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [language, selectedDate]);

  const shiftSelectedDate = (deltaDays: number) => {
    const parsed = parseUtcCalendarDate(selectedDate) ?? new Date();
    const next = new Date(
      Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate() + deltaDays),
    );
    setSelectedDate(next.toISOString().slice(0, 10));
  };

  return (
    <Card className="border-nx-line bg-nx-raised p-4 flex-1 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-nx-line">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-nx-accent" aria-hidden="true" />
            <h2 className="text-sm font-bold text-nx-ink">
              {t("academyTrials.evalScheduleHeading")}
            </h2>
          </div>
          {vm.canCreate && (
            <Button type="button" variant="ghost" size="sm" onClick={openSchedule}>
              {t("academyTrials.scheduleSessionBtn")}
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between my-3 px-3 py-1.5 rounded-lg bg-nx-surface border border-nx-line text-xs">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => shiftSelectedDate(-1)}
            aria-label={t("academyTrials.previousDay")}
          >
            ‹
          </Button>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-nx-ink">{formattedSelectedDate}</span>
            {selectedDate === todayIso && (
              <Badge variant="outline">{t("academyTrials.todayBadge")}</Badge>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => shiftSelectedDate(1)}
            aria-label={t("academyTrials.nextDay")}
          >
            ›
          </Button>
        </div>

        {sessionsOnDate.length === 0 ? (
          <div className="py-8 px-4 text-center space-y-2 rounded-xl bg-nx-surface border border-nx-line my-2">
            <Calendar className="h-6 w-6 text-nx-ink-3 mx-auto" aria-hidden="true" />
            <p className="text-xs text-nx-ink font-medium">{t("academyTrials.noSessionsDate")}</p>
            <p className="text-xs text-nx-ink-2 max-w-xs mx-auto">
              {t("academyTrials.noSessionsDateHint")}
            </p>
            {vm.canCreate && (
              <Button type="button" variant="outline" size="sm" onClick={openSchedule}>
                {t("academyTrials.scheduleOnDate")}
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2 mt-2">
            {sessionsOnDate.map((session) => {
              const isSelected = selectedTrial?.id === session.id;
              const offeringName =
                preferredName(session.offeringNameEn, session.offeringNameAr, language) || "—";
              const athleteName =
                preferredName(session.athleteNameEn, session.athleteNameAr, language) ||
                t("academyTrials.athleteFallback");
              return (
                <Button
                  key={session.id}
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedTrialId(session.id)}
                  className={`w-full h-auto flex-col items-stretch text-start p-3 rounded-xl border transition-colors ${
                    isSelected
                      ? "border-nx-accent bg-nx-accent-wash"
                      : "border-nx-line bg-nx-surface hover:border-nx-line-hi"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="font-mono">
                      {session.scheduledTime || "16:00"}
                    </Badge>
                    <TrialStatusBadge status={session.status} t={t} />
                  </div>
                  <div className="mt-2">
                    <h3 className="text-xs font-bold text-nx-ink truncate">
                      <bdi>{offeringName}</bdi>
                    </h3>
                    <p className="text-xs text-nx-ink-2 mt-0.5 truncate">
                      <bdi>{athleteName}</bdi>
                    </p>
                  </div>
                </Button>
              );
            })}
          </div>
        )}
      </div>

      <p className="pt-2 text-xs text-nx-ink-2 text-center border-t border-nx-line mt-2">
        {t("academyTrials.scheduleSyncNote")}
      </p>
    </Card>
  );
}
