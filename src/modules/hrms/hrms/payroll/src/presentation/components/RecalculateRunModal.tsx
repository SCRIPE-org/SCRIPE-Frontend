"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import type { RecalculateDraftPayrollRunRequest } from "../../domain/entities/PayrollEntities";

interface Props {
  runId: string;
  runTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (id: string, request: RecalculateDraftPayrollRunRequest) => Promise<unknown>;
}

export function RecalculateRunModal({
  runId,
  runTitle,
  isOpen,
  onClose,
  onSubmit,
}: Props) {
  const { t } = useI18n();

  const [reason, setReason] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setErrorMessage(t("hrms.payroll.enterRecalcReasonError"));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      await onSubmit(runId, { reason: reason.trim() });
      setReason("");
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to recalculate run");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("hrms.payroll.recalculate")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {errorMessage && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              {errorMessage}
            </div>
          )}

          <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3 text-xs text-nx-ink-2">
            <span className="font-semibold text-nx-ink">{t("hrms.payroll.runDetails")}: </span>
            {runTitle}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("hrms.payroll.reason")} *
            </Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("hrms.payroll.reasonPlaceholder")}
              required
            />
          </div>

          <div className="rounded-lg border border-warning/20 bg-warning/10 p-3 text-xs text-warning">
            {t("hrms.payroll.recalcWarning")}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {t("hrms.payroll.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-primary text-nx-on-fill hover:bg-primary/90"
            >
              {isSubmitting
                ? t("hrms.payroll.recalculating")
                : t("hrms.payroll.confirmRecalculate")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
