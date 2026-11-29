"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import type { CreatePayrollPeriodRequest } from "../../domain/entities/PayrollEntities";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: CreatePayrollPeriodRequest) => Promise<unknown>;
}

export function CreatePeriodModal({ isOpen, onClose, onSubmit }: Props) {
  const { t } = useI18n();

  const [periodName, setPeriodName] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!periodName.trim() || !startDate || !endDate) {
      setErrorMessage(t("hrms.payroll.fillRequiredFieldsError"));
      return;
    }
    if (startDate > endDate) {
      setErrorMessage(t("hrms.payroll.startDateAfterEndDateError"));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const [yStr, mStr] = startDate.split("-");
      await onSubmit({
        year: Number(yStr) || new Date().getUTCFullYear(),
        month: Number(mStr) || new Date().getUTCMonth() + 1,
        name: periodName.trim(),
        periodName: periodName.trim(),
        startDate,
        endDate,
        notes: notes.trim() || undefined,
      });
      setPeriodName("");
      setStartDate("");
      setEndDate("");
      setNotes("");
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to create period");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("hrms.payroll.createPeriod")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {errorMessage && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              {errorMessage}
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("hrms.payroll.periodName")} *
            </Label>
            <Input
              value={periodName}
              onChange={(e) => setPeriodName(e.target.value)}
              placeholder={t("hrms.payroll.periodNamePlaceholder")}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("hrms.payroll.startDate")} *
              </Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("hrms.payroll.endDate")} *
              </Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("hrms.payroll.notes")}
            </Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("hrms.payroll.periodNotesPlaceholder")}
            />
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
                ? t("hrms.payroll.creating")
                : t("hrms.payroll.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
