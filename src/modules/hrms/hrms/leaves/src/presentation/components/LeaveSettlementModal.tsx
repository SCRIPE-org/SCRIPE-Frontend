"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import type { RecordLeaveSettlementRequest } from "../../domain/interfaces/ILeaveService";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onRecord: (payload: RecordLeaveSettlementRequest) => void;
  isLoading: boolean;
  staffMember: {
    staffMemberId: string;
    employeeCode: string;
    fullName: string;
    remainingDays: number;
    year: number;
  } | null;
}

export function LeaveSettlementModal({
  isOpen,
  onClose,
  onRecord,
  isLoading,
  staffMember,
}: Props) {
  const { t } = useI18n();

  const [daysToSettle, setDaysToSettle] = useState<string>(
    staffMember ? staffMember.remainingDays.toString() : "0"
  );
  const [reason, setReason] = useState<string>("");

  if (!staffMember) return null;

  const numDays = parseFloat(daysToSettle);
  const trimmedReason = reason.trim();
  const isValid =
    !isNaN(numDays) &&
    numDays > 0 &&
    numDays <= staffMember.remainingDays &&
    trimmedReason.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    onRecord({
      staffMemberId: staffMember.staffMemberId,
      year: staffMember.year,
      daysToSettle: numDays,
      notes: trimmedReason,
      leaveYear: staffMember.year,
      settledDays: numDays,
      reason: trimmedReason,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold text-nx-ink">
              {t("leaves.modals.settlement.title")}
            </DialogTitle>
            <Badge className="border-info/20 bg-info/10 text-[10px] text-info">
              {t("leaves.modals.settlement.nonMonetaryFact")}
            </Badge>
          </div>
          <p className="text-xs text-nx-ink-3">
            [{staffMember.employeeCode}] {staffMember.fullName} &bull; {staffMember.year}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Current balance card */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3 flex items-center justify-between">
            <span className="text-xs text-nx-ink-2">
              {t("leaves.balances.columns.remaining")}
            </span>
            <span className="font-mono text-base font-bold text-nx-ink">
              {staffMember.remainingDays} {t("leaves.balances.days")}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {t("leaves.modals.settlement.daysToSettle")}
            </Label>
            <Input
              type="number"
              step="0.5"
              min="0.5"
              max={staffMember.remainingDays}
              value={daysToSettle}
              onChange={(e) => setDaysToSettle(e.target.value)}
              className="border-nx-line bg-nx-surface text-nx-ink text-sm font-mono"
              required
            />
            <p className="text-[11px] text-nx-ink-3">
              {t("leaves.modals.settlement.maxAllowed", { max: staffMember.remainingDays })}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {t("leaves.modals.settlement.notes")} <span className="text-destructive">*</span>
            </Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("leaves.modals.settlement.notesPlaceholder")}
              className="border-nx-line bg-nx-surface text-nx-ink text-sm"
              required
            />
          </div>

          {/* Strict Non-Monetary Invariant Callout */}
          <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5 text-[11px] text-nx-ink-3">
            <span className="font-semibold text-nx-ink-2">
              {t("leaves.modals.settlement.invariantTitle")}:
            </span>{" "}
            {t("leaves.modals.settlement.invariantText")}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-nx-line">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-nx-line text-xs text-nx-ink hover:bg-nx-raised"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !isValid}
              className="bg-primary text-nx-on-fill text-xs font-semibold hover:bg-primary/90"
            >
              {isLoading ? t("common.loading") : t("leaves.actions.recordSettlement")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
