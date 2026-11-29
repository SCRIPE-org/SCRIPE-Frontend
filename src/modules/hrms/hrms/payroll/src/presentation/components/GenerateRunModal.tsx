"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import type { GenerateDraftPayrollRunRequest } from "../../domain/entities/PayrollEntities";

interface Props {
  payrollPeriodId: string;
  periodName: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: GenerateDraftPayrollRunRequest) => Promise<unknown>;
}

export function GenerateRunModal({
  payrollPeriodId,
  periodName,
  isOpen,
  onClose,
  onSubmit,
}: Props) {
  const { t } = useI18n();

  const [title, setTitle] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage(t("hrms.payroll.enterRunTitleError"));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      await onSubmit({
        payrollPeriodId,
        title: title.trim(),
        notes: notes.trim() || undefined,
      });
      setTitle("");
      setNotes("");
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to generate run");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("hrms.payroll.generateDraft")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {errorMessage && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              {errorMessage}
            </div>
          )}

          <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3 text-xs text-nx-ink-2">
            <span className="font-semibold text-nx-ink">{t("hrms.payroll.periodName")}: </span>
            {periodName}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("hrms.payroll.runTitle")} *
            </Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("hrms.payroll.runTitlePlaceholder")}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("hrms.payroll.notes")}
            </Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("hrms.payroll.runNotesPlaceholder")}
            />
          </div>

          <div className="rounded-lg border border-primary/20 bg-primary/10 p-3 text-xs text-primary">
            <span className="font-semibold">{t("hrms.payroll.notYetStatutorilyFinal")}: </span>
            {t("hrms.payroll.draftNotice")}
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
                ? t("hrms.payroll.generating")
                : t("hrms.payroll.generateDraft")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
