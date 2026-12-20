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
import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";
import { AthleteCard } from "../components/AthleteCard";
import type { AthleteModel } from "./athleteViewTypes";

export function AthleteRegistrationPass({
  vm,
  registeredAthletePass,
  onClose,
}: {
  vm: AthleteModel;
  registeredAthletePass: AcademyAthlete;
  onClose: () => void;
}) {
  const { t, direction } = useI18n();
  return (
    <Dialog
      open={Boolean(registeredAthletePass)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent dir={direction} className="max-w-xl bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyAthletes.registrationSuccessTitle")}</DialogTitle>
          <DialogDescription>{t("academyAthletes.registrationSuccessDesc")}</DialogDescription>
        </DialogHeader>
        {registeredAthletePass && (
          <AthleteCard
            athlete={registeredAthletePass}
            onRotateQr={vm.canUpdate ? vm.rotateAthleteQr : undefined}
            showActions
          />
        )}
        <DialogFooter>
          <Button type="button" onClick={() => onClose()}>
            {t("academyAthletes.done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
