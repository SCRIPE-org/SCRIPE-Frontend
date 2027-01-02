"use client";

import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale, toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import type {
  CompensationComponent,
  CompensationComponentCategory,
  CompensationComponentFrequency,
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
} from "../../domain/entities/CompensationComponent";
import {
  validatePositiveMonetaryAmount,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";
import { Layers, AlertCircle } from "lucide-react";

export type CompensationComponentModalMode = "create" | "edit" | "revise";

interface CreateCompensationComponentModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffMemberId: string;
  mode?: CompensationComponentModalMode;
  initialComponent?: CompensationComponent | null;
  onSubmit: (data: CreateCompensationComponentRequestDto) => Promise<void>;
  onUpdate?: (id: string, data: UpdateCompensationComponentRequestDto) => Promise<void>;
  onRevise?: (id: string, data: ReviseCompensationComponentRequestDto) => Promise<void>;
  onSwitchToRevise?: () => void;
  isLoading?: boolean;
}

function getSuggestedRevisionDate(priorEffectiveFrom?: string | null): string {
  const todayStr = toLocalDateInputValue();
  if (!priorEffectiveFrom || todayStr > priorEffectiveFrom) {
    return todayStr;
  }
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(priorEffectiveFrom);
  if (!dateOnly) return todayStr;
  const base = new Date(Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])));
  if (Number.isNaN(base.getTime())) return todayStr;
  base.setUTCDate(base.getUTCDate() + 1);
  return base.toISOString().split("T")[0];
}

export const CreateCompensationComponentModal: React.FC<CreateCompensationComponentModalProps> = ({
  isOpen,
  onClose,
  staffMemberId,
  mode = "create",
  initialComponent = null,
  onSubmit,
  onUpdate,
  onRevise,
  onSwitchToRevise,
  isLoading = false,
}) => {
  const { t, language } = useI18n();

  const [category, setCategory] = useState<CompensationComponentCategory>("Allowance");
  const [frequency, setFrequency] = useState<CompensationComponentFrequency>("MonthlyRecurring");
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [effectiveFrom, setEffectiveFrom] = useState(() => toLocalDateInputValue());
  const [effectiveTo, setEffectiveTo] = useState("");
  const [isTaxable, setIsTaxable] = useState(false);
  const [isSubjectToSocialInsurance, setIsSubjectToSocialInsurance] = useState(false);
  const [revisionReason, setRevisionReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLockedSnapshotError, setIsLockedSnapshotError] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setIsLockedSnapshotError(false);

    if ((mode === "edit" || mode === "revise") && initialComponent) {
      setCategory(initialComponent.category);
      setFrequency(initialComponent.frequency);
      setTitle(initialComponent.title);
      setCode(initialComponent.code || "");
      setAmount(initialComponent.amount != null ? String(initialComponent.amount) : "");
      setCurrency(initialComponent.currency || "EGP");
      setEffectiveFrom(
        mode === "revise"
          ? getSuggestedRevisionDate(initialComponent.effectiveFrom)
          : initialComponent.effectiveFrom,
      );
      setEffectiveTo(mode === "revise" ? "" : initialComponent.effectiveTo || "");
      setIsTaxable(Boolean(initialComponent.isTaxable));
      setIsSubjectToSocialInsurance(Boolean(initialComponent.isSubjectToSocialInsurance));
      setRevisionReason("");
    } else {
      setCategory("Allowance");
      setFrequency("MonthlyRecurring");
      setTitle("");
      setCode("");
      setAmount("");
      setCurrency("EGP");
      setEffectiveFrom(toLocalDateInputValue());
      setEffectiveTo("");
      setIsTaxable(false);
      setIsSubjectToSocialInsurance(false);
      setRevisionReason("");
    }
  }, [isOpen, mode, initialComponent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLockedSnapshotError(false);

    const amountValidation = validatePositiveMonetaryAmount(amount);
    if (!amountValidation.isValid || !amountValidation.normalized) {
      setError(getValidationErrorText(amountValidation, language));
      return;
    }
    const amountNum = Number(amountValidation.normalized);

    if (!title.trim()) {
      setError(t("staffMember.components.errorTitleRequired") || "Title is required.");
      return;
    }

    if (!effectiveFrom) {
      setError(
        t("staffMember.components.errorFromRequired") || "Effective start date is required.",
      );
      return;
    }

    if (effectiveTo && effectiveTo < effectiveFrom) {
      setError(
        t("staffMember.components.errorDateSequence") || "End date cannot precede start date.",
      );
      return;
    }

    try {
      if (mode === "edit" && initialComponent && onUpdate) {
        await onUpdate(initialComponent.id, {
          title: title.trim(),
          code: code.trim() || null,
          amount: amountNum,
          currency: currency.trim() || "EGP",
          effectiveFrom,
          effectiveTo: effectiveTo || null,
          isTaxable,
          isSubjectToSocialInsurance,
          status: initialComponent.status,
          category,
          frequency,
        });
      } else if (mode === "revise" && initialComponent && onRevise) {
        await onRevise(initialComponent.id, {
          amount: amountNum,
          currency: currency.trim() || "EGP",
          effectiveFrom,
          effectiveTo: effectiveTo || null,
          title: title.trim(),
          code: code.trim() || null,
          category,
          frequency,
          isTaxable,
          isSubjectToSocialInsurance,
          revisionReason: revisionReason.trim() || null,
        });
      } else {
        await onSubmit({
          staffMemberId,
          category,
          frequency,
          title: title.trim(),
          code: code.trim() || null,
          amount: amountNum,
          currency: currency.trim() || "EGP",
          effectiveFrom,
          effectiveTo: effectiveTo || null,
          isTaxable,
          isSubjectToSocialInsurance,
        });
      }
      onClose();
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error ? err.message : "Failed to save compensation component.";
      if (
        mode === "edit" &&
        (rawMessage.includes("FinalizedPayrollSnapshotLocked") ||
          rawMessage.toLowerCase().includes("finalized payroll"))
      ) {
        setIsLockedSnapshotError(true);
      }
      setError(rawMessage);
    }
  };

  const modalTitle =
    mode === "edit"
      ? t("staffMember.components.editTitle") || "Edit Remuneration Component"
      : mode === "revise"
        ? t("staffMember.components.reviseTitle") || "Create Effective-Dated Revision"
        : t("staffMember.components.createTitle") || "Add Remuneration Component or Deduction";

  const submitLabel =
    mode === "edit"
      ? t("staffMember.components.submitEdit") || "Save Changes"
      : mode === "revise"
        ? t("staffMember.components.submitRevise") || "Save Revision"
        : t("staffMember.components.submitCreate") || "Add Component";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-nx-ink">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Layers className="h-4 w-4" />
            </div>
            {modalTitle}
          </DialogTitle>
        </DialogHeader>

        {mode === "revise" && initialComponent && (
          <div className="rounded-lg border border-info/20 bg-info/10 p-3 text-xs text-info">
            {t("staffMember.components.reviseHint") ||
              "Revising closes out the prior component record before the new effective start date while preserving finalized payroll snapshots."}
          </div>
        )}

        {error && (
          <div className="space-y-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            {isLockedSnapshotError && onSwitchToRevise && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onSwitchToRevise}
                  className="border-destructive/30 bg-nx-surface text-nx-ink hover:border-nx-line-hi text-xs"
                >
                  {t("staffMember.components.switchToRevise") || "Create Future Revision Instead"}
                </Button>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.categoryLabel") || "Category"} *
              </Label>
              <Select
                value={category}
                onValueChange={(val) => setCategory(val as CompensationComponentCategory)}
              >
                <SelectTrigger className="border-nx-line bg-nx-ground text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Allowance">
                    {t("staffMember.components.catAllowance") || "Allowance"}
                  </SelectItem>
                  <SelectItem value="Bonus">
                    {t("staffMember.components.catBonus") || "Bonus"}
                  </SelectItem>
                  <SelectItem value="Commission">
                    {t("staffMember.components.catCommission") || "Commission"}
                  </SelectItem>
                  <SelectItem value="Deduction">
                    {t("staffMember.components.catDeduction") || "Deduction"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.frequencyLabel") || "Recurrence"} *
              </Label>
              <Select
                value={frequency}
                onValueChange={(val) => setFrequency(val as CompensationComponentFrequency)}
              >
                <SelectTrigger className="border-nx-line bg-nx-ground text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="MonthlyRecurring">
                    {t("staffMember.components.freqRecurring") || "Monthly Recurring"}
                  </SelectItem>
                  <SelectItem value="OneTime">
                    {t("staffMember.components.freqOneTime") || "One-Time"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink-2">
              {t("staffMember.components.titleLabel") || "Component Title"} *
            </Label>
            <Input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                t("staffMember.components.titlePlaceholder") ||
                "e.g., Housing Allowance, Performance Bonus, Equipment Recovery"
              }
              maxLength={150}
              className="border-nx-line bg-nx-ground text-nx-ink"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.amountLabel") || "Amount"} *
              </Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                dir="ltr"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="border-nx-line bg-nx-ground text-nx-ink font-mono"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.currencyLabel") || "Currency"} *
              </Label>
              <Input
                type="text"
                dir="ltr"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                maxLength={10}
                className="border-nx-line bg-nx-ground text-nx-ink font-mono"
                placeholder="EGP"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.effectiveFromLabel") || "Effective Start"} *
              </Label>
              <DatePicker
                value={effectiveFrom}
                onChange={setEffectiveFrom}
                maxDate={effectiveTo || undefined}
                locale={getHrmsDateLocale(language)}
                required
                aria-label={t("staffMember.components.effectiveFromLabel") || "Effective Start"}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.effectiveToLabel") || "Effective End (Optional)"}
              </Label>
              <DatePicker
                value={effectiveTo}
                onChange={setEffectiveTo}
                minDate={effectiveFrom || undefined}
                locale={getHrmsDateLocale(language)}
                aria-label={t("staffMember.components.effectiveToLabel") || "Effective End (Optional)"}
              />
            </div>
          </div>

          {mode === "revise" && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.revisionReasonLabel") || "Revision Reason (Optional)"}
              </Label>
              <Input
                type="text"
                value={revisionReason}
                onChange={(e) => setRevisionReason(e.target.value)}
                placeholder={
                  t("staffMember.components.revisionReasonPlaceholder") ||
                  "e.g., Annual allowance adjustment"
                }
                maxLength={500}
                className="border-nx-line bg-nx-ground text-nx-ink"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink-2">
              {t("staffMember.components.codeLabel") || "Classification / GL Code (Optional)"}
            </Label>
            <Input
              type="text"
              dir="ltr"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g., ALL-HOUS-01"
              maxLength={50}
              className="border-nx-line bg-nx-ground text-nx-ink font-mono"
            />
          </div>

          <div className="rounded-lg border border-nx-line bg-nx-raised p-3 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.components.statutoryTags") ||
                "Statutory Classification Tags (Informational)"}
            </span>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-nx-ink-2">
                <Checkbox
                  checked={isTaxable}
                  onCheckedChange={(checked) => setIsTaxable(Boolean(checked))}
                />
                <span>{t("staffMember.components.isTaxable") || "Subject to Income Tax"}</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-nx-ink-2">
                <Checkbox
                  checked={isSubjectToSocialInsurance}
                  onCheckedChange={(checked) => setIsSubjectToSocialInsurance(Boolean(checked))}
                />
                <span>
                  {t("staffMember.components.isSocialInsurance") || "Social Insurance Subject"}
                </span>
              </label>
            </div>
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
              {isLoading ? t("common.saving") || "Saving..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
