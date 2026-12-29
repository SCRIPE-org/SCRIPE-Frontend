"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale, toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import {
  type WageBasis,
  type RegisterCompensationRequestDto,
} from "../../domain/entities/CompensationRecord";
import {
  validatePositiveMonetaryAmount,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";
import { Banknote, AlertCircle } from "lucide-react";

interface RegisterCompensationModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffMemberId: string;
  contracts?: Array<{ id: string; contractNumber: string }>;
  onSubmit: (data: RegisterCompensationRequestDto) => Promise<void>;
  isLoading?: boolean;
}

export const RegisterCompensationModal: React.FC<RegisterCompensationModalProps> = ({
  isOpen,
  onClose,
  staffMemberId,
  contracts = [],
  onSubmit,
  isLoading = false,
}) => {
  const { t, language } = useI18n();

  const [wageBasis, setWageBasis] = useState<WageBasis>("Monthly");
  const [baseRate, setBaseRate] = useState<string>("");
  const [currency, setCurrency] = useState<string>("EGP");
  const [effectiveFrom, setEffectiveFrom] = useState<string>(() => toLocalDateInputValue());
  const [effectiveTo, setEffectiveTo] = useState<string>("");
  const [sourceContractId, setSourceContractId] = useState<string>("");
  const [changeReason, setChangeReason] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const rateValidation = validatePositiveMonetaryAmount(baseRate);
    if (!rateValidation.isValid || !rateValidation.normalized) {
      setError(getValidationErrorText(rateValidation, language));
      return;
    }
    const rateNum = Number(rateValidation.normalized);

    if (!effectiveFrom) {
      setError(
        t("staffMember.compensation.errorFromRequired") || "Effective from date is required.",
      );
      return;
    }

    if (effectiveTo && effectiveTo < effectiveFrom) {
      setError(
        t("staffMember.compensation.errorDateSequence") ||
          "Effective to date cannot be before effective from date.",
      );
      return;
    }

    try {
      await onSubmit({
        staffMemberId,
        wageBasis,
        baseRate: rateNum,
        currency: currency.trim() || "EGP",
        effectiveFrom,
        effectiveTo: effectiveTo || null,
        sourceContractId: sourceContractId || null,
        changeReason: changeReason.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to register compensation rate.";
      setError(message);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-nx-ink">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Banknote className="h-4 w-4" />
            </div>
            {t("staffMember.compensation.registerTitle") ||
              "Register Authoritative Compensation Rate"}
          </DialogTitle>
        </DialogHeader>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.compensation.wageBasis") || "Wage Basis"} *
              </Label>
              <Select value={wageBasis} onValueChange={(val) => setWageBasis(val as WageBasis)}>
                <SelectTrigger className="border-nx-line bg-nx-ground text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Monthly">
                    {t("staffMember.compensation.basisMonthly") || "Monthly"}
                  </SelectItem>
                  <SelectItem value="Daily">
                    {t("staffMember.compensation.basisDaily") || "Daily"}
                  </SelectItem>
                  <SelectItem value="Hourly">
                    {t("staffMember.compensation.basisHourly") || "Hourly"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.compensation.currency") || "Currency"} *
              </Label>
              <Input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                maxLength={10}
                className="border-nx-line bg-nx-ground text-nx-ink font-mono"
                placeholder="EGP"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink-2">
              {t("staffMember.compensation.baseRate") || "Base Rate"} *
            </Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              dir="ltr"
              value={baseRate}
              onChange={(e) => setBaseRate(e.target.value)}
              placeholder="0.00"
              className="border-nx-line bg-nx-ground text-nx-ink font-mono"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.compensation.effectiveFrom") || "Effective From"} *
              </Label>
              <DatePicker
                value={effectiveFrom}
                onChange={setEffectiveFrom}
                maxDate={effectiveTo || undefined}
                locale={getHrmsDateLocale(language)}
                required
                aria-label={t("staffMember.compensation.effectiveFrom") || "Effective From"}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.compensation.effectiveTo") || "Effective To (Optional)"}
              </Label>
              <DatePicker
                value={effectiveTo}
                onChange={setEffectiveTo}
                minDate={effectiveFrom || undefined}
                locale={getHrmsDateLocale(language)}
                aria-label={t("staffMember.compensation.effectiveTo") || "Effective To (Optional)"}
              />
            </div>
          </div>

          {contracts.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.compensation.sourceContract") ||
                  "Linked Employment Contract (Optional)"}
              </Label>
              <Select
                value={sourceContractId}
                onValueChange={(val) => setSourceContractId(val === "NONE" ? "" : val)}
              >
                <SelectTrigger className="border-nx-line bg-nx-ground text-nx-ink">
                  <SelectValue
                    placeholder={
                      t("staffMember.compensation.selectContract") || "Select contract..."
                    }
                  />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="NONE">
                    {t("staffMember.compensation.none") || "None (Independent Revision)"}
                  </SelectItem>
                  {contracts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.contractNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink-2">
              {t("staffMember.compensation.changeReason") || "Change Reason"}
            </Label>
            <Input
              type="text"
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder={
                t("staffMember.compensation.changeReasonPlaceholder") ||
                "e.g., Annual merit revision, promotion, market adjustment"
              }
              maxLength={250}
              className="border-nx-line bg-nx-ground text-nx-ink"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink-2">
              {t("staffMember.compensation.notes") || "Administrative Notes"}
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              rows={2}
              className="border-nx-line bg-nx-ground text-nx-ink"
            />
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-nx-line text-nx-ink"
            >
              {t("common.cancel") || "Cancel"}
            </Button>
            <Button type="submit" disabled={isLoading} className="font-medium">
              {isLoading
                ? t("common.saving") || "Saving..."
                : t("staffMember.compensation.submitRegister") || "Register Rate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
