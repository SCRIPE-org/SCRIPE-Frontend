"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { CrmEntitySearchSelect } from "@modules/crm/shared";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Alert, AlertDescription } from "@core/ui/alert";
import { AlertCircle, ShieldAlert, UserCheck } from "lucide-react";

/** Props for `OpportunitiesBulkAssignDialog`. */
export interface OpportunitiesBulkAssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  isSubmitting: boolean;
  onConfirm: (
    ownerUserId: string,
    ownerTeamId?: string,
    assignmentReason?: string,
  ) => Promise<boolean>;
}

/** Modal dialog to reassign a commercial owner across multiple selected Opportunities. */
export function OpportunitiesBulkAssignDialog({
  open,
  onOpenChange,
  selectedCount,
  isSubmitting,
  onConfirm,
}: OpportunitiesBulkAssignDialogProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const [ownerUserId, setOwnerUserId] = useState("");
  const [ownerTeamId, setOwnerTeamId] = useState("");
  const [assignmentReason, setAssignmentReason] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setAssignmentReason("");
      setValidationError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!ownerUserId.trim()) {
      setValidationError(t("crmOpportunities.dialogs.assign.ownerRequiredError"));
      return;
    }
    if (assignmentReason.trim().length < 5) {
      setValidationError(t("crmOpportunities.dialogs.assign.dangerReasonRequiredError"));
      return;
    }
    const ok = await onConfirm(
      ownerUserId.trim(),
      ownerTeamId.trim() || undefined,
      assignmentReason.trim(),
    );
    if (ok) {
      setOwnerUserId("");
      setOwnerTeamId("");
      setAssignmentReason("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir={isRtl ? "rtl" : "ltr"}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <UserCheck className="size-4 text-nx-accent" aria-hidden="true" />
            <span>
              {t("crmOpportunities.bulk.assignTitle", {
                defaultValue: "Assign Owner to Selected Opportunities",
              })}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t("crmOpportunities.bulk.assignDescription", {
              count: selectedCount,
              defaultValue: `Reassign ${selectedCount} selected opportunities to a commercial owner.`,
            })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {validationError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">{validationError}</AlertDescription>
            </Alert>
          )}
          <Alert variant="destructive" data-testid="bulk-assign-danger-alert">
            <ShieldAlert className="size-4" />
            <AlertDescription className="text-xs">
              {t("crmOpportunities.dialogs.assign.dangerTakeoverWarning")}
            </AlertDescription>
          </Alert>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-assign-owner-id" className="text-xs font-semibold">
              {t("crmOpportunities.dialogs.assign.ownerLabel")}
            </Label>
            <CrmEntitySearchSelect
              id="bulk-assign-owner-id"
              entityKind="user"
              value={ownerUserId}
              onChange={setOwnerUserId}
              placeholder={t("crmOpportunities.dialogs.assign.ownerPlaceholder")}
              allowClear={false}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-assign-team-id" className="text-xs font-semibold">
              {t("crmOpportunities.dialogs.assign.teamLabel")}
            </Label>
            <CrmEntitySearchSelect
              id="bulk-assign-team-id"
              entityKind="team"
              value={ownerTeamId}
              onChange={setOwnerTeamId}
              placeholder={t("crmOpportunities.dialogs.assign.teamPlaceholder")}
              allowClear
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-assign-reason" className="text-xs font-semibold">
              {t("crmOpportunities.dialogs.assign.dangerReasonLabel")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="bulk-assign-reason"
              data-testid="bulk-assign-reason-input"
              rows={3}
              value={assignmentReason}
              onChange={(e) => {
                setAssignmentReason(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={t("crmOpportunities.dialogs.assign.dangerReasonPlaceholder")}
              required
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t("crm.actions.cancel")}
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {t("crmOpportunities.bulk.confirmApply", { defaultValue: "Apply" })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
