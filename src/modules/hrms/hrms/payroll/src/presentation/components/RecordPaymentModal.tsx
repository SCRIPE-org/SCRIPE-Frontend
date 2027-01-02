"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { AlertCircle, CreditCard } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (referenceNumber: string, paymentMethod: string, notes?: string) => Promise<void>;
  isLoading: boolean;
  runNumber?: string;
}

export function RecordPaymentModal({ isOpen, onClose, onSubmit, isLoading, runNumber }: Props) {
  const { t } = useI18n();
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("BankTransfer");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setReferenceNumber("");
      setPaymentMethod("BankTransfer");
      setNotes("");
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const busy = isLoading || isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referenceNumber.trim() || busy) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(referenceNumber.trim(), paymentMethod, notes.trim() || undefined);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t("hrms.payroll.paymentError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            <DialogTitle className="text-lg font-semibold text-nx-ink">
              {t("hrms.payroll.addPaymentReference")}
            </DialogTitle>
          </div>
          {runNumber && (
            <p className="text-xs text-nx-ink-3">
              {t("hrms.payroll.recordingPaymentForRun", { runNumber })}
            </p>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              {errorMsg}
            </div>
          )}
          {/* Fact Banner */}
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{t("hrms.payroll.unverifiedNotice")}</span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ref-num" className="text-xs text-nx-ink-2">
              {t("hrms.payroll.referenceNumber")} *
            </Label>
            <Input
              id="ref-num"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="e.g. MISR-ACH-20261028-001"
              required
              className="border-nx-line bg-nx-raised font-mono text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-method" className="text-xs text-nx-ink-2">
              {t("hrms.payroll.paymentMethod")}
            </Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger id="pay-method" className="border-nx-line bg-nx-raised text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="BankTransfer">
                  {t("hrms.payroll.paymentMethodBankTransfer")}
                </SelectItem>
                <SelectItem value="Cheque">{t("hrms.payroll.paymentMethodCheque")}</SelectItem>
                <SelectItem value="Cash">{t("hrms.payroll.paymentMethodCash")}</SelectItem>
                <SelectItem value="InstaPay">{t("hrms.payroll.paymentMethodInstaPay")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-notes" className="text-xs text-nx-ink-2">
              {t("hrms.payroll.notes")}
            </Label>
            <Input
              id="pay-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("hrms.payroll.paymentNotesPlaceholder")}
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
              disabled={busy || !referenceNumber.trim()}
              className="font-medium"
            >
              {busy ? t("hrms.payroll.saving") : t("hrms.payroll.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
