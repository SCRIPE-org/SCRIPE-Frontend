import { useMemo, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { GenericSelect, type GenericSelectOption } from "@core/crud";
import { preferredName } from "@modules/academy/shared";
import { useAcademyTrialsViewModel } from "../viewmodels/useAcademyTrialsViewModel";

type Model = ReturnType<typeof useAcademyTrialsViewModel>;
export function TrialScheduleDialog({
  vm,
  showScheduleModal,
  setShowScheduleModal,
  scheduledDate,
  setScheduledDate,
}: {
  vm: Model;
  showScheduleModal: boolean;
  setShowScheduleModal: (v: boolean) => void;
  scheduledDate: string;
  setScheduledDate: (v: string) => void;
}) {
  const { athletesList, offeringsList } = vm;
  const { t, language, direction } = useI18n();
  const [athleteId, setAthleteId] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [scheduledTime, setScheduledTime] = useState("16:00");
  const athleteOptions: GenericSelectOption[] = useMemo(
    () =>
      athletesList.map((a) => {
        const enName = `${a.firstNameEn} ${a.lastNameEn}`.trim();
        const arName = `${a.firstNameAr ?? ""} ${a.lastNameAr ?? ""}`.trim();
        return {
          value: a.id,
          label: preferredName(enName, arName, language) || a.id,
          description: a.primarySportCode ?? undefined,
        };
      }),
    [language, athletesList],
  );

  const offeringOptions: GenericSelectOption[] = useMemo(
    () =>
      offeringsList.map((o) => ({
        value: o.id,
        label: preferredName(o.nameEn, o.nameAr, language) || o.id,
      })),
    [language, offeringsList],
  );

  const handleScheduleSubmit = async () => {
    if (!athleteId || !offeringId || !scheduledDate) return;
    try {
      await vm.requestTrial({
        athleteId,
        offeringId,
        scheduledDate,
        scheduledTime,
      });
    } catch {
      /* The model reports errors. Preserve the draft for a retry. */ return;
    }
    setShowScheduleModal(false);
    setAthleteId("");
    setOfferingId("");
  };
  return (
    <Dialog open={showScheduleModal} onOpenChange={setShowScheduleModal}>
      <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyTrials.scheduleTrial")}</DialogTitle>
          <DialogDescription>{t("academyTrials.scheduleModalDesc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("academyTrials.athleteLabel")}</Label>
            <GenericSelect
              options={athleteOptions}
              value={athleteId}
              aria-label={t("academyTrials.athleteLabel")}
              onValueChange={setAthleteId}
              placeholder={t("academyTrials.selectAthletePlaceholder")}
              disabled={vm.loadingSelectors}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("academyTrials.offeringLabel")}</Label>
            <GenericSelect
              options={offeringOptions}
              value={offeringId}
              aria-label={t("academyTrials.offeringLabel")}
              onValueChange={setOfferingId}
              placeholder={t("academyTrials.selectOfferingPlaceholder")}
              disabled={vm.loadingSelectors}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="trial-schedule-date">{t("academyTrials.sessionDateLabel")}</Label>
              <Input
                id="trial-schedule-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trial-schedule-time">{t("academyTrials.startTimeLabel")}</Label>
              <Input
                id="trial-schedule-time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setShowScheduleModal(false)}>
            {t("academyTrials.cancel")}
          </Button>
          <Button
            type="button"
            disabled={!athleteId || !offeringId || !scheduledDate || vm.loading}
            loading={vm.loading}
            onClick={() => void handleScheduleSubmit()}
          >
            {t("academyTrials.scheduleTrial")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
