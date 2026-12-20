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
import {
  checkGroupAgeEligibility,
  evaluateGroupCapacity,
  preferredName,
} from "@modules/academy/shared";
import type { TrainingGroupWorkspace } from "../viewmodels/useTrainingGroupDetailViewModel";
type Props = { vm: TrainingGroupWorkspace; groupId: string; close: () => void };
export function AssignGroupAthlete({ vm, groupId, close }: Props) {
  const { t, language, direction } = useI18n();
  const { loading, loadingSelectors } = vm;
  const { group, canOverrideAge, availableEnrollments, loadEligibleEnrollments, assignAthlete } =
    vm;
  const [enrollmentIdInput, setEnrollmentIdInput] = useState("");
  const [assignStartDate, setAssignStartDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [assignAgeOverrideJustification, setAssignAgeOverrideJustification] = useState("");
  const groupOfferingId = group?.offeringId ?? null;
  useEffect(() => {
    if (groupOfferingId) {
      void loadEligibleEnrollments(groupOfferingId);
    }
  }, [groupOfferingId, loadEligibleEnrollments]);
  const selectedEnrollment = availableEnrollments.find((e) => e.id === enrollmentIdInput);
  const assignAgeCheck = checkGroupAgeEligibility(
    selectedEnrollment?.athleteDateOfBirth,
    group?.minAge,
    group?.maxAge,
    group?.seasonReferenceYear,
  );

  const enrollmentOptions: GenericSelectOption[] = useMemo(
    () =>
      availableEnrollments.map((e) => {
        const ageCheck = checkGroupAgeEligibility(
          e.athleteDateOfBirth,
          group?.minAge,
          group?.maxAge,
          group?.seasonReferenceYear,
        );
        const disabled = ageCheck.isOverAge || (ageCheck.isUnderAge && !canOverrideAge);
        const ageTag = ageCheck.isOverAge
          ? ` · ${t("academyGroups.overAgeProhibited")}`
          : ageCheck.isUnderAge
            ? ` · ${t("academyGroups.underAgeOverride")}`
            : "";
        return {
          value: e.id,
          label: preferredName(e.athleteNameEn, e.athleteNameAr, language) || e.athleteId,
          disabled,
          description: `${e.status} · ${e.billingStatus}${ageTag}`,
        };
      }),
    [availableEnrollments, canOverrideAge, group, language, t],
  );
  const handleAssignAthleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      loading ||
      loadingSelectors ||
      !selectedEnrollment ||
      !group ||
      evaluateGroupCapacity(group.activeMemberCount, group.maxCapacity).isFull
    )
      return;
    if (assignAgeCheck.isOverAge) return;
    if (assignAgeCheck.isUnderAge && (!canOverrideAge || !assignAgeOverrideJustification.trim()))
      return;

    await assignAthlete(groupId, {
      enrollmentId: enrollmentIdInput.trim(),
      startDate: assignStartDate,
      ageOverrideJustification: assignAgeCheck.isUnderAge
        ? assignAgeOverrideJustification.trim()
        : null,
    });
    close();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !loading) close();
      }}
    >
      <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyGroups.modalAssignAthleteTitle")}</DialogTitle>
          <DialogDescription>{t("academyGroups.eligibleEnrollmentsHint")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            void handleAssignAthleteSubmit(e).catch(() => {
              /* The view model reports failures. */
            });
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label id="detail-enrollment-label">{t("academyGroups.selectEnrollment")}</Label>
            <GenericSelect
              aria-labelledby="detail-enrollment-label"
              searchable
              options={enrollmentOptions}
              value={enrollmentIdInput}
              onValueChange={(val: string) => {
                if (val !== enrollmentIdInput) setAssignAgeOverrideJustification("");
                setEnrollmentIdInput(val);
              }}
              placeholder={t("academyGroups.selectEnrollment")}
              loading={loadingSelectors}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-assign-start">{t("academyGroups.effectiveDate")}</Label>
            <Input
              id="detail-assign-start"
              type="date"
              value={assignStartDate}
              onChange={(e) => setAssignStartDate(e.target.value)}
            />
          </div>

          {enrollmentIdInput && assignAgeCheck.isOverAge && (
            <Alert variant="destructive">
              <AlertDescription>
                {preferredName(assignAgeCheck.reasonEn, assignAgeCheck.reasonAr, language)}
              </AlertDescription>
            </Alert>
          )}

          {enrollmentIdInput && assignAgeCheck.isUnderAge && (
            <div className="space-y-2">
              <Alert>
                <AlertDescription>
                  {canOverrideAge
                    ? preferredName(assignAgeCheck.reasonEn, assignAgeCheck.reasonAr, language)
                    : t("academyGroups.underAgeNoPermission")}
                </AlertDescription>
              </Alert>
              {canOverrideAge && (
                <div className="space-y-1.5">
                  <Label htmlFor="detail-assign-override">
                    {t("academyGroups.playingUpLabel")}
                  </Label>
                  <Textarea
                    id="detail-assign-override"
                    required
                    rows={2}
                    value={assignAgeOverrideJustification}
                    onChange={(e) => setAssignAgeOverrideJustification(e.target.value)}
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
                !selectedEnrollment ||
                assignAgeCheck.isOverAge ||
                (assignAgeCheck.isUnderAge &&
                  (!canOverrideAge || !assignAgeOverrideJustification.trim()))
              }
            >
              {t("academyGroups.assignAthlete")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
