import { useAthleteDialogLifetime } from "./useAthleteDialogLifetime";
import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { preferredName } from "@modules/academy/shared";
import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";
import type { AthleteModel } from "./athleteViewTypes";

export function AthleteSportDialog({
  vm,
  addSportTargetAthlete,
  onClose,
  newSportLevel,
  setNewSportLevel,
}: {
  vm: AthleteModel;
  addSportTargetAthlete: AcademyAthlete;
  onClose: () => void;
  newSportLevel: string;
  setNewSportLevel: (level: string) => void;
}) {
  const { t, language, direction } = useI18n();
  const mounted = useAthleteDialogLifetime();
  const [newSportId, setNewSportId] = useState("");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent dir={direction} className="max-w-sm bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyAthletes.addSportTitle")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="add-sport-select">{t("academyAthletes.initialSportLabel")}</Label>
            <Select value={newSportId} onValueChange={setNewSportId}>
              <SelectTrigger id="add-sport-select">
                <SelectValue placeholder={t("academyAthletes.selectSportPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {vm.sports.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {preferredName(s.nameEn, s.nameAr, language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="add-sport-level">{t("academyAthletes.skillLevelLabel")}</Label>
            <Select value={newSportLevel} onValueChange={setNewSportLevel}>
              <SelectTrigger id="add-sport-level">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Beginner">{t("academyAthletes.levelBeginner")}</SelectItem>
                <SelectItem value="Intermediate">
                  {t("academyAthletes.levelIntermediate")}
                </SelectItem>
                <SelectItem value="Advanced">{t("academyAthletes.levelAdvanced")}</SelectItem>
                <SelectItem value="Elite">{t("academyAthletes.levelElite")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onClose()}>
            {t("academyAthletes.cancel")}
          </Button>
          <Button
            type="button"
            disabled={!newSportId || vm.loading}
            loading={vm.loading}
            onClick={async () => {
              if (!vm.canUpdate || vm.loading || !newSportId) return;
              try {
                await vm.addSportParticipation(addSportTargetAthlete.id, {
                  sportId: newSportId,
                  skillLevel: newSportLevel,
                });
              } catch {
                // The view model reports the failure. Keep the draft for retry.
                return;
              }
              if (mounted.current) onClose();
            }}
          >
            {t("academyAthletes.addBtn")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
