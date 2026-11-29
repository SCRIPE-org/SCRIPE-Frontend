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
import { Input } from "@core/ui/input";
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
import {
  INTERVIEW_RECOMMENDATIONS,
  type CandidateInterview,
  type EvaluateInterviewInput,
} from "../../domain/entities/Candidate";

interface EvaluateInterviewDialogProps {
  interview: CandidateInterview | null;
  onClose: () => void;
  onEvaluate: (
    interviewId: string,
    input: EvaluateInterviewInput
  ) => Promise<unknown>;
  isSubmitting?: boolean;
}

function EvaluateInterviewFormInner({
  interview,
  onClose,
  onEvaluate,
  isSubmitting,
}: {
  interview: CandidateInterview;
  onClose: () => void;
  onEvaluate: (
    interviewId: string,
    input: EvaluateInterviewInput
  ) => Promise<unknown>;
  isSubmitting: boolean;
}) {
  const { t } = useI18n();

  const [score, setScore] = useState(
    interview.score !== null ? String(interview.score) : "75"
  );
  const [recommendation, setRecommendation] = useState(
    interview.recommendation ?? "Hire"
  );
  const [evaluationSummary, setEvaluationSummary] = useState(
    interview.evaluationSummary ?? ""
  );
  const [notes, setNotes] = useState(interview.evaluationNotes ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const numericScore = Number(score);
    if (
      Number.isNaN(numericScore) ||
      !Number.isInteger(numericScore) ||
      numericScore < 0 ||
      numericScore > 100
    ) {
      setErrorMessage(t("recruitment.profile.interviews.scoreValidation"));
      return;
    }

    setErrorMessage(null);
    try {
      await onEvaluate(interview.id, {
        score: numericScore,
        recommendation,
        evaluationSummary: evaluationSummary.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to submit evaluation."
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.interviews.scoreInputLabel")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              type="number"
              min={0}
              max={100}
              step={1}
              value={score}
              onChange={(e) => setScore(e.target.value)}
              required
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink font-mono text-left focus:border-nx-line-hi"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.interviews.recommendationInputLabel")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Select value={recommendation} onValueChange={setRecommendation}>
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                {INTERVIEW_RECOMMENDATIONS.map((rec) => (
                  <SelectItem key={rec} value={rec}>
                    {t(`recruitment.recommendation.${rec}`, rec)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-nx-ink-2">
            {t("recruitment.profile.interviews.evaluationSummaryLabel")}
          </Label>
          <Textarea
            value={evaluationSummary}
            onChange={(e) => setEvaluationSummary(e.target.value)}
            placeholder={t(
              "recruitment.profile.interviews.evaluationSummaryPlaceholder"
            )}
            rows={3}
            dir="auto"
            className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-nx-ink-2">
            {t("recruitment.profile.interviews.evaluationNotesLabel")}
          </Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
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
            : t("recruitment.profile.interviews.evaluationSubmit")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EvaluateInterviewDialog({
  interview,
  onClose,
  onEvaluate,
  isSubmitting = false,
}: EvaluateInterviewDialogProps) {
  const { t } = useI18n();

  return (
    <Dialog open={Boolean(interview)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg p-0 flex flex-col max-h-[90vh] border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle className="text-xl font-semibold text-nx-ink">
            {t("recruitment.profile.interviews.evaluateDialogTitle", {
              round: String(interview?.roundNumber ?? 1),
            })}
          </DialogTitle>
          <DialogDescription className="text-sm text-nx-ink-3">
            {t("recruitment.profile.interviews.evaluateDialogDesc")}
          </DialogDescription>
        </DialogHeader>

        {interview && (
          <EvaluateInterviewFormInner
            key={interview.id}
            interview={interview}
            onClose={onClose}
            onEvaluate={onEvaluate}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
