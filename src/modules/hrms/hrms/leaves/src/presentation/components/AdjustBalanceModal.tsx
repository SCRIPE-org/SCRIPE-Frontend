"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type { AdjustBalancePayload } from "../../domain/interfaces/ILeaveService";

interface Props {
  staffBalance: LeaveBalance | null;
  year?: number;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: AdjustBalancePayload, staffMemberId?: string) => void;
  isLoading: boolean;
}

export function AdjustBalanceModal({
  staffBalance,
  year,
  isOpen,
  onClose,
  onSubmit,
  isLoading,
}: Props) {
  const { t } = useI18n();
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    staffBalance?.staffMemberId ?? "",
  );
  const [amount, setAmount] = useState<string>("0");
  const [reason, setReason] = useState<string>("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => `ADJ-${Date.now()}`);

  const resolvedStaffId = staffBalance?.staffMemberId ?? selectedStaffId;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!resolvedStaffId || isNaN(parsedAmount) || parsedAmount === 0 || !reason.trim()) return;

    onSubmit(
      {
        amountDays: parsedAmount,
        reason: reason.trim(),
        idempotencyKey: idempotencyKey.trim() || undefined,
      },
      resolvedStaffId,
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("leaves.modals.adjust.title")}
          </DialogTitle>
          <p className="text-xs text-nx-ink-3">{t("leaves.modals.adjust.description")}</p>
          {staffBalance ? (
            <div className="mt-2 rounded-lg border border-nx-line bg-nx-raised p-3">
              <span className="font-mono text-xs text-primary font-bold">
                {staffBalance.employeeCode}
              </span>{" "}
              <span className="text-sm font-medium text-nx-ink">{staffBalance.staffFullName}</span>
              <div className="mt-1 flex items-center justify-between text-xs text-nx-ink-2">
                <span>Current Remaining:</span>
                <span className="font-mono font-semibold text-nx-ink">
                  {t("leaves.common.dayCount", { count: staffBalance.remainingDays })}
                </span>
              </div>
            </div>
          ) : (
            year !== undefined && (
              <p className="text-[11px] font-mono text-nx-ink-3">
                {t("leaves.year")}: {year}
              </p>
            )
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {!staffBalance && (
            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.submitRequest.staffMember")}
              </Label>
              <StaffMemberSearchPicker
                value={selectedStaffId}
                onChange={setSelectedStaffId}
                activeOnly
                aria-label={t("leaves.modals.submitRequest.staffMember")}
                placeholder={t("leaves.modals.submitRequest.selectStaff")}
              />
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="adj-amount" className="text-xs text-nx-ink-2">
              {t("leaves.modals.adjust.amount")}
            </Label>
            <Input
              id="adj-amount"
              type="number"
              step="0.5"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
            <p className="text-[11px] text-nx-ink-3">{t("leaves.modals.adjust.amountHelp")}</p>
          </div>

          <div className="space-y-1">
            <Label htmlFor="adj-reason" className="text-xs text-nx-ink-2">
              {t("leaves.modals.adjust.reason")}
            </Label>
            <Input
              id="adj-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("leaves.common.adjustmentExample")}
              required
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="adj-key" className="text-xs text-nx-ink-2">
              {t("leaves.modals.adjust.idempotencyKey")}
            </Label>
            <Input
              id="adj-key"
              value={idempotencyKey}
              onChange={(e) => setIdempotencyKey(e.target.value)}
              className="font-mono text-xs border-nx-line bg-nx-raised text-nx-ink"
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
              disabled={
                isLoading || !resolvedStaffId || !reason.trim() || parseFloat(amount) === 0
              }
              className="font-medium"
            >
              {isLoading ? t("common.saving") : t("leaves.actions.apply")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
