import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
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
import type { GroupRosterItem } from "../../domain/entities/TrainingGroup";
import type { TrainingGroupWorkspace } from "../viewmodels/useTrainingGroupDetailViewModel";
export function RemoveGroupAthlete({
  vm,
  groupId,
  removeTargetItem,
  close,
  confirmAction,
}: {
  vm: TrainingGroupWorkspace;
  groupId: string;
  removeTargetItem: GroupRosterItem;
  close: () => void;
  confirmAction: ReturnType<typeof useConfirmedAction>;
}) {
  const { t, direction } = useI18n();
  const { removeAthlete } = vm;
  const [removeReasonInput, setRemoveReasonInput] = useState("");
  const handleRemoveAthleteConfirm = () => {
    if (!removeTargetItem) return;
    const membershipId = removeTargetItem.membershipId;
    const reason = removeReasonInput.trim() || undefined;
    confirmAction.requestConfirmation(
      async () => {
        await removeAthlete(groupId, membershipId, reason);
        close();
        setRemoveReasonInput("");
      },
      {
        title: t("academyGroups.removeAthleteConfirmTitle"),
        description: t("academyGroups.removeAthleteConfirmDesc"),
        variant: "destructive",
        confirmButtonText: t("academyGroups.confirm"),
      },
    );
  };

  return (
    <Dialog
      open={Boolean(removeTargetItem)}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyGroups.removeAthleteConfirmTitle")}</DialogTitle>
          <DialogDescription>{t("academyGroups.removeAthleteConfirmDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="detail-remove-reason">{t("academyGroups.removalReason")}</Label>
          <Input
            id="detail-remove-reason"
            value={removeReasonInput}
            onChange={(e) => setRemoveReasonInput(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => close()}>
            {t("academyGroups.cancel")}
          </Button>
          <Button type="button" variant="destructive" onClick={handleRemoveAthleteConfirm}>
            {t("academyGroups.confirmRemoval")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
