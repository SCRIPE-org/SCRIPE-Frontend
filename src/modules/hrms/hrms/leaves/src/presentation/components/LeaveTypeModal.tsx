"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Checkbox } from "@core/ui/checkbox";
import { useI18n } from "@core/providers/i18n-provider";
import type { LeaveType, LeaveCategory } from "../../domain/entities/LeaveType";

interface Props {
  leaveType: LeaveType | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}

const CATEGORIES: LeaveCategory[] = [
  "Annual",
  "Casual",
  "Sick",
  "Maternity",
  "Unpaid",
  "Study",
  "Special",
];

// Explicit static key map keeps `scripe validate-locales` statically verifiable (zero undefined keys).
export const LEAVE_CATEGORY_LABEL_KEYS: Record<LeaveCategory, string> = {
  Annual: "leaves.types.categories.annual",
  Casual: "leaves.types.categories.casual",
  Sick: "leaves.types.categories.sick",
  Maternity: "leaves.types.categories.maternity",
  Unpaid: "leaves.types.categories.unpaid",
  Study: "leaves.types.categories.study",
  Special: "leaves.types.categories.special",
};

export function LeaveTypeModal({ leaveType, isOpen, onClose, onSubmit, isLoading }: Props) {
  const { t } = useI18n();

  const [nameEn, setNameEn] = useState<string>(leaveType?.nameEn ?? "");
  const [nameAr, setNameAr] = useState<string>(leaveType?.nameAr ?? "");
  const [code, setCode] = useState<string>(leaveType?.code ?? "");
  const [category, setCategory] = useState<LeaveCategory>(leaveType?.category ?? "Annual");
  const [deductsAnnual, setDeductsAnnual] = useState<boolean>(
    leaveType?.deductsFromAnnualBalance ?? true,
  );
  const [maxConsecutive, setMaxConsecutive] = useState<string>(
    leaveType?.maxConsecutiveDays.toString() ?? "0",
  );
  const [maxYearly, setMaxYearly] = useState<string>(leaveType?.maxDaysPerYear.toString() ?? "0");
  const [requiresAttachment, setRequiresAttachment] = useState<boolean>(
    leaveType?.requiresAttachment ?? false,
  );
  const [isPaid, setIsPaid] = useState<boolean>(leaveType?.isPaid ?? true);
  const [description, setDescription] = useState<string>(leaveType?.description ?? "");

  const handleCategoryChange = (val: LeaveCategory) => {
    setCategory(val);
    if (val === "Casual" || val === "Annual") {
      setDeductsAnnual(true);
    } else {
      setDeductsAnnual(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameAr.trim() || !code.trim()) return;

    onSubmit({
      nameEn: nameEn.trim(),
      nameAr: nameAr.trim(),
      code: code.trim().toUpperCase(),
      category,
      deductsFromAnnualBalance: deductsAnnual,
      maxConsecutiveDays: parseInt(maxConsecutive, 10) || 0,
      maxDaysPerYear: parseInt(maxYearly, 10) || 0,
      requiresAttachment,
      isPaid,
      description: description.trim() || null,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {leaveType
              ? t("leaves.modals.leaveType.editTitle")
              : t("leaves.modals.leaveType.createTitle")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="lt-name-en" className="text-xs text-nx-ink-2">
                {t("leaves.modals.leaveType.nameEn")}
              </Label>
              <Input
                id="lt-name-en"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                required
                className="border-nx-line bg-nx-raised text-nx-ink"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="lt-name-ar" className="text-xs text-nx-ink-2">
                {t("leaves.modals.leaveType.nameAr")}
              </Label>
              <Input
                id="lt-name-ar"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                required
                dir="rtl"
                className="border-nx-line bg-nx-raised text-nx-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="lt-code" className="text-xs text-nx-ink-2">
                {t("leaves.modals.leaveType.code")}
              </Label>
              <Input
                id="lt-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={!!leaveType}
                placeholder={t("leaves.common.leaveCodeExample")}
                required
                className="font-mono text-xs uppercase border-nx-line bg-nx-raised text-nx-ink"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="lt-cat" className="text-xs text-nx-ink-2">
                {t("leaves.modals.leaveType.category")}
              </Label>
              <Select
                value={category}
                onValueChange={(v) => handleCategoryChange(v as LeaveCategory)}
              >
                <SelectTrigger
                  id="lt-cat"
                  className="border-nx-line bg-nx-raised text-nx-ink text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {t(LEAVE_CATEGORY_LABEL_KEYS[cat])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="lt-consec" className="text-xs text-nx-ink-2">
                {t("leaves.modals.leaveType.consecutiveLimit")}
              </Label>
              <Input
                id="lt-consec"
                type="number"
                min="0"
                value={maxConsecutive}
                onChange={(e) => setMaxConsecutive(e.target.value)}
                className="border-nx-line bg-nx-raised text-nx-ink"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="lt-yearly" className="text-xs text-nx-ink-2">
                {t("leaves.modals.leaveType.yearlyLimit")}
              </Label>
              <Input
                id="lt-yearly"
                type="number"
                min="0"
                value={maxYearly}
                onChange={(e) => setMaxYearly(e.target.value)}
                className="border-nx-line bg-nx-raised text-nx-ink"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-nx-line">
            <div className="flex items-center gap-2">
              <Checkbox
                id="lt-deduct"
                checked={deductsAnnual}
                onCheckedChange={(c) => setDeductsAnnual(!!c)}
              />
              <Label htmlFor="lt-deduct" className="text-xs text-nx-ink font-normal cursor-pointer">
                {t("leaves.modals.leaveType.deductsAnnual")}
              </Label>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="lt-attach"
                checked={requiresAttachment}
                onCheckedChange={(c) => setRequiresAttachment(!!c)}
              />
              <Label htmlFor="lt-attach" className="text-xs text-nx-ink font-normal cursor-pointer">
                {t("leaves.modals.leaveType.requiresAttachment")}
              </Label>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox id="lt-paid" checked={isPaid} onCheckedChange={(c) => setIsPaid(!!c)} />
              <Label htmlFor="lt-paid" className="text-xs text-nx-ink font-normal cursor-pointer">
                {t("leaves.modals.leaveType.isPaid")}
              </Label>
            </div>
          </div>

          <div className="space-y-1 pt-1">
            <Label htmlFor="lt-desc" className="text-xs text-nx-ink-2">
              {t("leaves.modals.leaveType.description")}
            </Label>
            <Input
              id="lt-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border-nx-line bg-nx-raised text-nx-ink"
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
              disabled={isLoading || !nameEn.trim() || !code.trim()}
              className="font-medium"
            >
              {isLoading ? t("common.saving") : t("leaves.actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
