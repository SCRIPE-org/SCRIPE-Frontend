"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../shared/utils/hrmsDateFormat";
import type { LeaveRequest } from "../../domain/entities/LeaveRequest";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  isLoading: boolean;
  action: "approve" | "reject" | "cancel" | null;
  request: LeaveRequest | null;
}

export function LeaveDecisionModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  action,
  request,
}: Props) {
  const { t, language } = useI18n();
  const [reason, setReason] = useState<string>("");

  if (!action || !request) return null;

  const isReject = action === "reject";
  const isCancel = action === "cancel";
  const isApprove = action === "approve";

  const isReasonRequired = isReject || isCancel;
  const canSubmit = !isReasonRequired || Boolean(reason.trim());

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onConfirm(reason.trim());
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {isApprove && t("leaves.modals.decision.approveTitle")}
            {isReject && t("leaves.modals.decision.rejectTitle")}
            {isCancel && t("leaves.modals.decision.cancelTitle")}
          </DialogTitle>
          <p className="text-xs text-nx-ink-3">
            {isApprove && t("leaves.modals.decision.approveDescription")}
            {isReject && t("leaves.modals.decision.rejectDescription")}
            {isCancel && t("leaves.modals.decision.cancelDescription")}
          </p>
        </DialogHeader>

        {/* Request Context Card */}
        <div className="rounded-lg border border-nx-line bg-nx-raised p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-primary">{request.employeeCode}</span>
            <span className="text-xs font-semibold text-nx-ink">{request.staffFullName}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-nx-ink-2">
            <span>
              {language === "ar" && request.leaveTypeNameAr
                ? request.leaveTypeNameAr
                : request.leaveTypeNameEn}
            </span>
            <span className="font-mono font-medium">
              {t("leaves.common.dayCount", { count: request.totalDays })} (
              {formatHrmsDate(request.startDate, language)} →{" "}
              {formatHrmsDate(request.endDate, language)})
            </span>
          </div>

          {request.deductsFromAnnualBalance && isApprove && (
            <div className="rounded border border-warning/20 bg-warning/10 p-2 text-[11px] text-warning">
              ⚠️{" "}
              {t("leaves.modals.decision.balanceDebitWarningCount", { count: request.totalDays })}
            </div>
          )}

          {request.deductsFromAnnualBalance && isCancel && request.status === "Approved" && (
            <div className="rounded border border-info/20 bg-info/10 p-2 text-[11px] text-info">
              ℹ️{" "}
              {t("leaves.modals.decision.balanceRefundNoticeCount", { count: request.totalDays })}
            </div>
          )}
        </div>

        <form onSubmit={handleConfirm} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {isApprove
                ? t("leaves.modals.decision.notesOptional")
                : t("leaves.modals.decision.reasonRequired")}
            </Label>
            <Input
              placeholder={
                isApprove
                  ? t("leaves.modals.decision.approvalNotesPlaceholder")
                  : t("leaves.modals.decision.rejectionReasonPlaceholder")
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="border-nx-line bg-nx-surface text-nx-ink text-sm"
              required={isReasonRequired}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-nx-line text-xs"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !canSubmit}
              className={`text-xs font-semibold ${
                isApprove
                  ? "bg-nx-accent-fill text-nx-on-fill hover:brightness-95"
                  : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              }`}
            >
              {isLoading
                ? t("common.saving")
                : isApprove
                  ? t("leaves.actions.approve")
                  : isReject
                    ? t("leaves.actions.reject")
                    : t("leaves.actions.cancelRequest")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
