"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import { AlertTriangle, Lock } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (notes?: string, forceOverride?: boolean) => Promise<void>;
  isLoading: boolean;
  runNumber?: string;
  needsReviewCount?: number;
}

export function FinalizeRunModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  runNumber,
  needsReviewCount = 0,
}: Props) {
  const { t } = useI18n();
  const [notes, setNotes] = useState("");
  const [forceOverride, setForceOverride] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNotes("");
      setForceOverride(false);
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const busy = isLoading || isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onConfirm(notes.trim() || undefined, forceOverride);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t("hrms.payroll.finalizeError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-warning" />
            <DialogTitle className="text-lg font-semibold text-nx-ink">
              {t("hrms.payroll.confirmFinalize")}
            </DialogTitle>
          </div>
          {runNumber && (
            <p className="text-xs text-nx-ink-3">
              {t("hrms.payroll.finalizingRunLabel")}{" "}
              <span className="font-mono font-semibold text-nx-ink">{runNumber}</span>
            </p>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              {errorMsg}
            </div>
          )}
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{t("hrms.payroll.finalizeWarning")}</span>
          </div>

          {needsReviewCount > 0 && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive space-y-2">
              <p className="font-semibold">
                {t("hrms.payroll.reviewFlagsCountWarning").replace(
                  "{count}",
                  String(needsReviewCount),
                )}
              </p>
              <div className="flex items-center gap-2 font-medium">
                <Checkbox
                  id="finalize-force-override"
                  checked={forceOverride}
                  onCheckedChange={(checked) => setForceOverride(Boolean(checked))}
                />
                <Label
                  htmlFor="finalize-force-override"
                  className="cursor-pointer text-xs text-destructive font-medium"
                >
                  {t("hrms.payroll.overrideReviewAlertsLabel")}
                </Label>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="fin-notes" className="text-xs text-nx-ink-2">
              {t("hrms.payroll.notes")}
            </Label>
            <Input
              id="fin-notes"
              dir="auto"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("hrms.payroll.finalizeNotesPlaceholder")}
              className="border-nx-line bg-nx-raised text-sm"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={busy}
              className="border-nx-line text-nx-ink hover:bg-nx-raised"
            >
              {t("hrms.payroll.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={busy || (needsReviewCount > 0 && !forceOverride)}
              className="font-medium"
            >
              {busy ? t("hrms.payroll.finalizing") : t("hrms.payroll.finalize")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
