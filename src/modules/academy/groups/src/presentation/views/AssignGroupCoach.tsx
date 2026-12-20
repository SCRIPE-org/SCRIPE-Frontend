import React, { useEffect, useMemo, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { GenericSelect, type GenericSelectOption } from "@core/crud";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { preferredName } from "@modules/academy/shared";
import type { GroupCoachRole } from "../../domain/entities/TrainingGroup";
import type { TrainingGroupWorkspace } from "../viewmodels/useTrainingGroupDetailViewModel";
type Props = { vm: TrainingGroupWorkspace; groupId: string; close: () => void };
export function AssignGroupCoach({ vm, groupId, close }: Props) {
  const { t, language, direction } = useI18n();
  const { loading, loadingSelectors } = vm;
  const { group, availableCoaches, loadAvailableCoaches, assignCoach } = vm;
  const [staffMemberIdInput, setStaffMemberIdInput] = useState("");
  const [coachRoleInput, setCoachRoleInput] = useState<GroupCoachRole>("HeadCoach");
  const [coachAssignedDate, setCoachAssignedDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const groupSportId = group?.sportId ?? undefined;
  const groupBranchId = group?.branchId ?? undefined;
  useEffect(() => {
    void loadAvailableCoaches(groupSportId, groupBranchId);
  }, [groupSportId, groupBranchId, loadAvailableCoaches]);
  const coachOptions: GenericSelectOption[] = useMemo(
    () =>
      availableCoaches.map((c) => ({
        value: c.staffMemberId,
        label: c.fullName,
        description: `${preferredName(c.sportNameEn, c.sportNameAr, language)} · ${c.qualificationLevel}`,
      })),
    [availableCoaches, language],
  );
  const handleAssignCoachSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      loading ||
      loadingSelectors ||
      !availableCoaches.some((c) => c.staffMemberId === staffMemberIdInput)
    )
      return;
    await assignCoach(groupId, {
      staffMemberId: staffMemberIdInput.trim(),
      role: coachRoleInput,
      assignedDate: coachAssignedDate,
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
          <DialogTitle>{t("academyGroups.modalAssignCoachTitle")}</DialogTitle>
          <DialogDescription>{t("academyGroups.coachEligibilityHint")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            void handleAssignCoachSubmit(e).catch(() => {
              /* The view model reports failures. */
            });
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label id="detail-staff-label">{t("academyGroups.selectStaffMember")}</Label>
            <GenericSelect
              aria-labelledby="detail-staff-label"
              searchable
              options={coachOptions}
              value={staffMemberIdInput}
              onValueChange={(val: string) => setStaffMemberIdInput(val)}
              placeholder={t("academyGroups.selectStaffMember")}
              loading={loadingSelectors}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-coach-role">{t("academyGroups.role")}</Label>
            <Select
              value={coachRoleInput}
              onValueChange={(v) => setCoachRoleInput(v as GroupCoachRole)}
            >
              <SelectTrigger id="detail-coach-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="HeadCoach">{t("academyGroups.headCoach")}</SelectItem>
                <SelectItem value="AssistantCoach">{t("academyGroups.assistantCoach")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-coach-date">{t("academyGroups.assignedDate")}</Label>
            <Input
              id="detail-coach-date"
              type="date"
              value={coachAssignedDate}
              onChange={(e) => setCoachAssignedDate(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={loading} onClick={close}>
              {t("academyGroups.cancel")}
            </Button>
            <Button
              type="submit"
              loading={loading}
              disabled={loading || loadingSelectors || !staffMemberIdInput}
            >
              {t("academyGroups.assignCoach")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
