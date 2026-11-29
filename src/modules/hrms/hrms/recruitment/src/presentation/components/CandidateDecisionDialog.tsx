"use client";

import React, { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { UpdateCandidateStatusInput } from "../../domain/entities/Candidate";

interface CandidateDecisionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialStatus: string;
  onSubmit: (input: UpdateCandidateStatusInput) => Promise<unknown>;
  isSubmitting?: boolean;
}

const DECISION_STATUSES = [
  "Screening",
  "Accepted",
  "Rejected",
  "Withdrawn",
] as const;

function CandidateDecisionFormInner({
  onClose,
  initialStatus,
  onSubmit,
  isSubmitting,
}: Omit<CandidateDecisionDialogProps, "isOpen">) {
  const { t } = useI18n();
  const [status, setStatus] = useState(initialStatus || "Accepted");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isReasonRequired = status === "Rejected" || status === "Withdrawn";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReasonRequired && !reason.trim()) {
      setErrorMessage(t("recruitment.profile.decision.reasonRequiredError"));
      return;
    }

    setErrorMessage(null);
    try {
      await onSubmit({
        status,
        reason: reason.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update candidate status."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4">
        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-nx-ink-2">
            {t("recruitment.profile.decision.targetStatus")}{" "}
            <span className="text-destructive">*</span>
          </Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
              {DECISION_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`recruitment.status.${s}`, s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-nx-ink-2">
            {t("recruitment.profile.decision.reason")}{" "}
            <span className="text-nx-ink-3 font-normal">
              {t("recruitment.profile.decision.reasonRequiredTag")}
            </span>
            {isReasonRequired && <span className="text-destructive"> *</span>}
          </Label>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t("recruitment.profile.decision.reasonPlaceholder")}
            rows={2}
            required={isReasonRequired}
            dir="auto"
            className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-nx-ink-2">
            {t("recruitment.profile.decision.notes")}
          </Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("recruitment.profile.decision.notesPlaceholder")}
            rows={2}
            dir="auto"
            className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
          />
        </div>
      </div>

      <DialogFooter className="border-t border-nx-line px-6 py-4 flex justify-end gap-2 shrink-0 bg-nx-surface">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="border-nx-line text-nx-ink hover:border-nx-line-hi"
        >
          {t("recruitment.cancelButton")}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
        >
          {isSubmitting
            ? t("recruitment.saving")
            : t("recruitment.profile.decision.submit")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CandidateDecisionDialog({
  isOpen,
  onClose,
  initialStatus,
  onSubmit,
  isSubmitting = false,
}: CandidateDecisionDialogProps) {
  const { t } = useI18n();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg p-0 flex flex-col max-h-[90vh] border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle className="text-xl font-semibold text-nx-ink">
            {t("recruitment.profile.decision.title")}
          </DialogTitle>
          <DialogDescription className="text-sm text-nx-ink-3">
            {t("recruitment.profile.decision.description")}
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <CandidateDecisionFormInner
            key={initialStatus || "Accepted"}
            onClose={onClose}
            initialStatus={initialStatus}
            onSubmit={onSubmit}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
