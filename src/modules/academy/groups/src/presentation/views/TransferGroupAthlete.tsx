import React, { useEffect, useMemo, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { GenericSelect, type GenericSelectOption } from "@core/crud";
import { Alert, AlertDescription } from "@core/ui/alert";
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
import { Textarea } from "@core/ui/textarea";
import { checkGroupAgeEligibility, preferredName } from "@modules/academy/shared";
import type { GroupRosterItem } from "../../domain/entities/TrainingGroup";
import type { TrainingGroupWorkspace } from "../viewmodels/useTrainingGroupDetailViewModel";
type Props = { vm: TrainingGroupWorkspace; groupId: string; close: () => void };
export function TransferGroupAthlete({
  vm,
  groupId,
  close,
  transferTargetItem,
}: Props & { transferTargetItem: GroupRosterItem }) {
  const { t, language, direction } = useI18n();
  const { loading, loadingSelectors } = vm;
  const { group, canOverrideAge, otherGroups, loadTransferTargets, transferAthlete } = vm;
  const [targetGroupIdInput, setTargetGroupIdInput] = useState("");
  const [transferReasonInput, setTransferReasonInput] = useState("");
  const [transferEffectiveDate, setTransferEffectiveDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [transferAgeOverrideJustification, setTransferAgeOverrideJustification] = useState("");
  const groupOfferingId = group?.offeringId ?? null;
  useEffect(() => {
    if (transferTargetItem && groupOfferingId) {
      void loadTransferTargets(groupOfferingId, groupId);
    }
  }, [transferTargetItem, groupOfferingId, groupId, loadTransferTargets]);
  const selectedTargetGroup = otherGroups.find((g) => g.id === targetGroupIdInput);
  const transferAgeCheck = checkGroupAgeEligibility(
    transferTargetItem?.dateOfBirth,
    selectedTargetGroup?.minAge,
    selectedTargetGroup?.maxAge,
    selectedTargetGroup?.seasonReferenceYear,
  );

  const groupOptions: GenericSelectOption[] = useMemo(
    () =>
      otherGroups.map((g) => {
        const ageCheck = checkGroupAgeEligibility(
          transferTargetItem?.dateOfBirth,
          g.minAge,
          g.maxAge,
          g.seasonReferenceYear,
        );
        const disabled = ageCheck.isOverAge || (ageCheck.isUnderAge && !canOverrideAge);
        const ageTag = ageCheck.isOverAge
          ? ` · ${t("academyGroups.overAgeProhibited")}`
          : ageCheck.isUnderAge
            ? ` · ${t("academyGroups.underAgeOverride")}`
            : "";
        return {
          value: g.id,
          label: preferredName(g.nameEn, g.nameAr, language),
          disabled,
          description: `${t("academyGroups.capacity")}: ${g.activeMemberCount}/${g.maxCapacity}${ageTag}`,
        };
      }),
    [canOverrideAge, language, otherGroups, t, transferTargetItem],
  );
  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !transferTargetItem ||
      loading ||
      loadingSelectors ||
      !selectedTargetGroup ||
      !transferReasonInput.trim()
    )
      return;
    if (transferAgeCheck.isOverAge) return;
    if (
      transferAgeCheck.isUnderAge &&
      (!canOverrideAge || !transferAgeOverrideJustification.trim())
    )
      return;

    await transferAthlete(groupId, transferTargetItem.membershipId, {
      targetGroupId: targetGroupIdInput.trim(),
      reason: transferReasonInput.trim(),
      effectiveDate: transferEffectiveDate,
      ageOverrideJustification: transferAgeCheck.isUnderAge
        ? transferAgeOverrideJustification.trim()
        : null,
    });
    close();
  };
  return (
    <Dialog
      open={Boolean(transferTargetItem)}
      onOpenChange={(open) => {
        if (!open && !loading) close();
      }}
    >
      <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyGroups.modalTransferTitle")}</DialogTitle>
          <DialogDescription>{t("academyGroups.transferTargetHint")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            void handleTransferSubmit(e).catch(() => {
              /* The view model reports failures. */
            });
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label id="detail-target-label">{t("academyGroups.selectTargetGroup")}</Label>
            <GenericSelect
              aria-labelledby="detail-target-label"
              searchable
              options={groupOptions}
              value={targetGroupIdInput}
              onValueChange={(val: string) => {
                if (val !== targetGroupIdInput) setTransferAgeOverrideJustification("");
                setTargetGroupIdInput(val);
              }}
              placeholder={t("academyGroups.selectTargetGroup")}
              loading={loadingSelectors}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-transfer-reason">{t("academyGroups.transferReason")}</Label>
            <Textarea
              id="detail-transfer-reason"
              required
              rows={3}
              value={transferReasonInput}
              onChange={(e) => setTransferReasonInput(e.target.value)}
              placeholder={t("academyGroups.transferReasonPlaceholder")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-transfer-date">{t("academyGroups.effectiveDate")}</Label>
            <Input
              id="detail-transfer-date"
              type="date"
              value={transferEffectiveDate}
              onChange={(e) => setTransferEffectiveDate(e.target.value)}
            />
          </div>

          {targetGroupIdInput && transferAgeCheck.isOverAge && (
            <Alert variant="destructive">
              <AlertDescription>
                {preferredName(transferAgeCheck.reasonEn, transferAgeCheck.reasonAr, language)}
              </AlertDescription>
            </Alert>
          )}

          {targetGroupIdInput && transferAgeCheck.isUnderAge && (
            <div className="space-y-2">
              <Alert>
                <AlertDescription>
                  {canOverrideAge
                    ? preferredName(transferAgeCheck.reasonEn, transferAgeCheck.reasonAr, language)
                    : t("academyGroups.underAgeNoPermission")}
                </AlertDescription>
              </Alert>
              {canOverrideAge && (
                <div className="space-y-1.5">
                  <Label htmlFor="detail-transfer-override">
                    {t("academyGroups.playingUpLabel")}
                  </Label>
                  <Textarea
                    id="detail-transfer-override"
                    required
                    rows={2}
                    value={transferAgeOverrideJustification}
                    onChange={(e) => setTransferAgeOverrideJustification(e.target.value)}
                    placeholder={t("academyGroups.playingUpPlaceholder")}
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={loading} onClick={close}>
              {t("academyGroups.cancel")}
            </Button>
            <Button
              type="submit"
              loading={loading}
              disabled={
                loading ||
                loadingSelectors ||
                !selectedTargetGroup ||
                !transferReasonInput.trim() ||
                transferAgeCheck.isOverAge ||
                (transferAgeCheck.isUnderAge &&
                  (!canOverrideAge || !transferAgeOverrideJustification.trim()))
              }
            >
              {t("academyGroups.transfer")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
