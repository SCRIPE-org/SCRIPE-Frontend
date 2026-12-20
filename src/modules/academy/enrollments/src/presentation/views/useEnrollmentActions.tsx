import { useCallback, useMemo, useState } from "react";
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
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { preferredName } from "@modules/academy/shared";
import type { AcademyEnrollment } from "../../domain/entities/AcademyEnrollment";
import { AcademyEnrollmentExternalSettlementDialog } from "../components/AcademyEnrollmentExternalSettlementDialog";
import {
  canConfirmEnrollmentExternalSettlement,
  canShowEnrollmentFinanceHandoff,
  isEnrollmentSettledForActivation,
} from "../components/academy-enrollment-settlement.utils";
import { useAcademyEnrollmentsViewModel } from "../viewmodels/useAcademyEnrollmentsViewModel";

type EnrollmentModel = ReturnType<typeof useAcademyEnrollmentsViewModel>;
export interface EnrollmentActions {
  handoff: (item: AcademyEnrollment) => void;
  external: (item: AcademyEnrollment) => void;
  activate: (item: AcademyEnrollment) => void;
  withdraw: (item: AcademyEnrollment) => void;
  canHandoff: (item: AcademyEnrollment) => boolean;
  canConfirm: (item: AcademyEnrollment) => boolean;
  canActivate: (item: AcademyEnrollment) => boolean;
  canWithdraw: (item: AcademyEnrollment) => boolean;
}
export function useEnrollmentActions(vm: EnrollmentModel, financeEnabled: boolean) {
  const { activateEnrollment, canUpdate, canCancel, canCommercialOverride } = vm;
  const { t, language, direction } = useI18n();
  const confirmAction = useConfirmedAction();
  const [handoffTarget, setHandoffTarget] = useState<AcademyEnrollment | null>(null);
  const [handoffNotes, setHandoffNotes] = useState("");

  const [externalTarget, setExternalTarget] = useState<AcademyEnrollment | null>(null);
  const [externalRefInput, setExternalRefInput] = useState("");
  const [externalNotesInput, setExternalNotesInput] = useState("");
  const [overrideTarget, setOverrideTarget] = useState<AcademyEnrollment | null>(null);
  const [commercialReason, setCommercialReason] = useState("");
  const [commercialJustification, setCommercialJustification] = useState("");

  const [withdrawTarget, setWithdrawTarget] = useState<AcademyEnrollment | null>(null);
  const [withdrawReason, setWithdrawReason] = useState("");
  const triggerActivate = useCallback(
    (item: AcademyEnrollment) => {
      const isSettled = isEnrollmentSettledForActivation(item);
      if (!isSettled) {
        setOverrideTarget(item);
        setCommercialReason("");
        setCommercialJustification("");
        return;
      }
      confirmAction.requestConfirmation(
        async () => {
          await activateEnrollment(item.id);
        },
        {
          title: t("academyEnrollments.actionActivate"),
          description: preferredName(item.athleteNameEn, item.athleteNameAr, language) || item.id,
          confirmButtonText: t("academyEnrollments.confirm"),
        },
      );
    },
    [activateEnrollment, confirmAction, language, t],
  );

  const actions = useMemo<EnrollmentActions>(
    () => ({
      handoff(item) {
        setHandoffTarget(item);
        setHandoffNotes("");
      },
      external(item) {
        setExternalTarget(item);
        setExternalRefInput(item.externalSettlementReference ?? "");
        setExternalNotesInput("");
      },
      activate: triggerActivate,
      withdraw(item) {
        setWithdrawTarget(item);
        setWithdrawReason("");
      },
      canHandoff: (item) => canShowEnrollmentFinanceHandoff(item, canUpdate, financeEnabled),
      canConfirm: (item) => canConfirmEnrollmentExternalSettlement(item, canUpdate),
      canActivate: (item) =>
        canUpdate &&
        (item.status === "PendingFinance" || item.status === "Review") &&
        (isEnrollmentSettledForActivation(item) || canCommercialOverride),
      canWithdraw: (item) =>
        canCancel &&
        item.status !== "Withdrawn" &&
        item.status !== "Cancelled" &&
        item.status !== "Completed",
    }),
    [triggerActivate, canUpdate, canCancel, canCommercialOverride, financeEnabled],
  );
  const dialogs = (
    <>
      {" "}
      {/* Finance Handoff Dialog */}
      <Dialog
        open={Boolean(handoffTarget)}
        onOpenChange={(open) => {
          if (!open) setHandoffTarget(null);
        }}
      >
        <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
          <DialogHeader>
            <DialogTitle>{t("academyEnrollments.financeHandoffTitle")}</DialogTitle>
            <DialogDescription>
              {handoffTarget
                ? preferredName(handoffTarget.athleteNameEn, handoffTarget.athleteNameAr, language)
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="handoff-notes">{t("academyEnrollments.financeHandoffNotes")}</Label>
            <Textarea
              id="handoff-notes"
              value={handoffNotes}
              onChange={(e) => setHandoffNotes(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setHandoffTarget(null)}>
              {t("academyEnrollments.cancel")}
            </Button>
            <Button
              type="button"
              loading={vm.loading}
              onClick={async () => {
                if (!handoffTarget) return;
                try {
                  await vm.handoffToFinance(handoffTarget.id, {
                    notes: handoffNotes.trim() || null,
                  });
                  setHandoffTarget(null);
                } catch {
                  /* Keep the notes for retry. */
                }
              }}
            >
              {t("academyEnrollments.submitHandoff")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Commercial Override Activate Dialog */}
      <Dialog
        open={Boolean(overrideTarget)}
        onOpenChange={(open) => {
          if (!open) setOverrideTarget(null);
        }}
      >
        <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
          <DialogHeader>
            <DialogTitle>{t("academyEnrollments.commercialOverrideTitle")}</DialogTitle>
            <DialogDescription>{t("academyEnrollments.commercialOverrideDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="commercial-reason">
                {t("academyEnrollments.commercialReasonLabel")}
              </Label>
              <Input
                id="commercial-reason"
                value={commercialReason}
                onChange={(e) => setCommercialReason(e.target.value)}
                placeholder={t("academyEnrollments.commercialReasonPlaceholder")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="commercial-justification">
                {t("academyEnrollments.commercialJustificationLabel")}
              </Label>
              <Textarea
                id="commercial-justification"
                value={commercialJustification}
                onChange={(e) => setCommercialJustification(e.target.value)}
                placeholder={t("academyEnrollments.commercialJustificationPlaceholder")}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOverrideTarget(null)}>
              {t("academyEnrollments.cancel")}
            </Button>
            <Button
              type="button"
              loading={vm.loading}
              disabled={!commercialReason.trim() || !commercialJustification.trim()}
              onClick={() => {
                if (!overrideTarget) return;
                const targetId = overrideTarget.id;
                const payload = {
                  commercialExceptionReason: commercialReason.trim(),
                  commercialExceptionJustification: commercialJustification.trim(),
                };
                confirmAction.requestConfirmation(
                  async () => {
                    await vm.activateEnrollment(targetId, payload);
                    setOverrideTarget(null);
                  },
                  {
                    title: t("academyEnrollments.commercialOverrideTitle"),
                    description: t("academyEnrollments.commercialOverrideDesc"),
                    variant: "warning",
                    confirmButtonText: t("academyEnrollments.confirm"),
                  },
                );
              }}
            >
              {t("academyEnrollments.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* External Settlement Confirmation Dialog */}
      <AcademyEnrollmentExternalSettlementDialog
        target={externalTarget}
        reference={externalRefInput}
        notes={externalNotesInput}
        loading={vm.loading}
        language={language}
        direction={direction}
        onReferenceChange={setExternalRefInput}
        onNotesChange={setExternalNotesInput}
        onClose={() => setExternalTarget(null)}
        onSubmit={async () => {
          if (!externalTarget || !externalRefInput.trim()) return;
          try {
            await vm.confirmExternalSettlement(externalTarget.id, {
              externalSettlementReference: externalRefInput.trim(),
              notes: externalNotesInput.trim() || null,
            });
            setExternalTarget(null);
          } catch {
            /* Keep the reference for retry. */
          }
        }}
        t={t}
      />
      {/* Withdraw Dialog */}
      <Dialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(open) => {
          if (!open) setWithdrawTarget(null);
        }}
      >
        <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
          <DialogHeader>
            <DialogTitle>{t("academyEnrollments.withdrawConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("academyEnrollments.withdrawConfirmDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="withdraw-reason">{t("academyEnrollments.withdrawReasonLabel")}</Label>
            <Textarea
              id="withdraw-reason"
              value={withdrawReason}
              onChange={(e) => setWithdrawReason(e.target.value)}
              placeholder={t("academyEnrollments.withdrawReasonPlaceholder")}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setWithdrawTarget(null)}>
              {t("academyEnrollments.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={vm.loading}
              onClick={() => {
                if (!withdrawTarget) return;
                const targetId = withdrawTarget.id;
                const reasonText = withdrawReason.trim() || null;
                confirmAction.requestConfirmation(
                  async () => {
                    await vm.withdrawEnrollment(targetId, { reason: reasonText });
                    setWithdrawTarget(null);
                  },
                  {
                    title: t("academyEnrollments.withdrawConfirmTitle"),
                    description: t("academyEnrollments.withdrawConfirmDesc"),
                    variant: "destructive",
                    confirmButtonText: t("academyEnrollments.confirm"),
                  },
                );
              }}
            >
              {t("academyEnrollments.actionWithdraw")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmationDialog
        open={confirmAction.isOpen}
        onOpenChange={(open) => {
          if (!open) confirmAction.cancel();
        }}
        title={confirmAction.options.title ?? ""}
        description={confirmAction.options.description ?? ""}
        confirmText={confirmAction.options.confirmButtonText ?? t("academyEnrollments.confirm")}
        variant={confirmAction.options.variant ?? "default"}
        isLoading={confirmAction.isPending}
        preventAutoClose
        onConfirm={confirmAction.execute}
        onCancel={confirmAction.cancel}
      />
    </>
  );
  return { actions, dialogs };
}
