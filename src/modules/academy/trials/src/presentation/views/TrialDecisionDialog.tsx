import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { preferredName } from "@modules/academy/shared";
import type { AcademyTrial } from "../../domain/entities/AcademyTrial";
import { useAcademyTrialsViewModel } from "../viewmodels/useAcademyTrialsViewModel";

type Model = ReturnType<typeof useAcademyTrialsViewModel>;
export function TrialDecisionDialog({
  vm,
  activeTrial,
  close,
}: {
  vm: Model;
  activeTrial: AcademyTrial;
  close: () => void;
}) {
  const { t, language, direction } = useI18n();
  const decideConfirm = useConfirmedAction();
  const [decisionType, setDecisionType] = useState<"Approved" | "Waitlisted" | "Rejected">(
    "Approved",
  );
  const [adminNotes, setAdminNotes] = useState("");
  const handleDecideRequest = () => {
    if (!vm.canDecide) return;
    const targetTrial = activeTrial;
    const payload = {
      approved: decisionType === "Approved",
      waitlisted: decisionType === "Waitlisted",
      adminDecisionNotes: adminNotes.trim() || undefined,
    };
    decideConfirm.requestConfirmation(
      async () => {
        await vm.decideTrial(targetTrial.id, payload);
        close();
      },
      {
        title: t("academyTrials.decisionConfirmTitle"),
        description: t("academyTrials.decisionConfirmDesc"),
        variant: decisionType === "Rejected" ? "destructive" : "default",
        confirmButtonText: t("academyTrials.confirm"),
      },
    );
  };

  return (
    <>
      {" "}
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
          <DialogHeader>
            <DialogTitle>{t("academyTrials.recordDecision")}</DialogTitle>
            <DialogDescription>
              {activeTrial
                ? `${preferredName(activeTrial.athleteNameEn, activeTrial.athleteNameAr, language) || t("academyTrials.athleteFallback")} · ${preferredName(activeTrial.offeringNameEn, activeTrial.offeringNameAr, language) || ""}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("academyTrials.admissionDecisionLabel")}</Label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: "Approved", label: t("academyTrials.decisionApproved") },
                    { key: "Waitlisted", label: t("academyTrials.decisionWaitlisted") },
                    { key: "Rejected", label: t("academyTrials.decisionRejected") },
                  ] as const
                ).map((option) => (
                  <Button
                    key={option.key}
                    type="button"
                    variant={decisionType === option.key ? "default" : "outline"}
                    onClick={() => setDecisionType(option.key)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="trial-decision-notes">{t("academyTrials.decisionNotesLabel")}</Label>
              <Textarea
                id="trial-decision-notes"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                rows={3}
                placeholder={t("academyTrials.decisionNotesPlaceholder")}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              {t("academyTrials.cancel")}
            </Button>
            <Button type="button" onClick={handleDecideRequest}>
              {t("academyTrials.confirmDecisionBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmationDialog
        open={decideConfirm.isOpen}
        onOpenChange={(open) => {
          if (!open) decideConfirm.cancel();
        }}
        title={decideConfirm.options.title ?? t("academyTrials.decisionConfirmTitle")}
        description={decideConfirm.options.description ?? t("academyTrials.decisionConfirmDesc")}
        confirmText={decideConfirm.options.confirmButtonText ?? t("academyTrials.confirm")}
        variant={decideConfirm.options.variant ?? "default"}
        isLoading={decideConfirm.isPending}
        preventAutoClose
        onConfirm={decideConfirm.execute}
        onCancel={decideConfirm.cancel}
      />
    </>
  );
}
