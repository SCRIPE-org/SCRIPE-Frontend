"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type { SetOpeningBalancePayload } from "../../domain/interfaces/ILeaveService";

interface Props {
  staffBalance: LeaveBalance | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SetOpeningBalancePayload) => void;
  isLoading: boolean;
}

export function OpeningBalanceModal({
  staffBalance,
  isOpen,
  onClose,
  onSubmit,
  isLoading,
}: Props) {
  const { t } = useI18n();
  const [days, setDays] = useState<string>("0");
  const [reason, setReason] = useState<string>("Imported baseline");

  if (!staffBalance) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDays = parseFloat(days);
    if (isNaN(parsedDays) || parsedDays < 0 || !reason.trim()) return;

    onSubmit({
      openingBalanceDays: parsedDays,
      reason: reason.trim(),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("leaves.modals.opening.title")}
          </DialogTitle>
          <p className="text-xs text-nx-ink-3">
            {t("leaves.modals.opening.description")}
          </p>
          <div className="mt-2 rounded-lg border border-nx-line bg-nx-raised/40 p-3">
            <span className="font-mono text-xs text-primary font-bold">
              {staffBalance.employeeCode}
            </span>{" "}
            <span className="text-sm font-medium text-nx-ink">
              {staffBalance.staffFullName}
            </span>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1">
            <Label htmlFor="open-days" className="text-xs text-nx-ink-2">
              {t("leaves.modals.opening.days")}
            </Label>
            <Input
              id="open-days"
              type="number"
              step="0.5"
              min="0"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              required
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="open-reason" className="text-xs text-nx-ink-2">
              {t("leaves.modals.opening.reason")}
            </Label>
            <Input
              id="open-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Verified opening balance from legacy payroll"
              required
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-nx-line text-nx-ink hover:bg-nx-raised"
            >
              {t("leaves.actions.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !reason.trim() || parseFloat(days) < 0}
              className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90"
            >
              {isLoading ? t("common.saving") : t("leaves.actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
