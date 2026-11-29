"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { useI18n } from "@core/providers/i18n-provider";
import type { PublicHoliday } from "../../domain/entities/PublicHoliday";

interface Props {
  holiday: PublicHoliday | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}

export function PublicHolidayModal({
  holiday,
  isOpen,
  onClose,
  onSubmit,
  isLoading,
}: Props) {
  const { t } = useI18n();

  const [nameEn, setNameEn] = useState<string>("");
  const [nameAr, setNameAr] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [branchId, setBranchId] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);

  useEffect(() => {
    if (holiday) {
      setNameEn(holiday.nameEn);
      setNameAr(holiday.nameAr);
      setDate(holiday.date.split("T")[0]);
      setBranchId(holiday.branchId ?? "");
      setIsActive(holiday.isActive);
    } else {
      setNameEn("");
      setNameAr("");
      setDate("");
      setBranchId("");
      setIsActive(true);
    }
  }, [holiday, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameAr.trim() || !date.trim()) return;

    onSubmit({
      nameEn: nameEn.trim(),
      nameAr: nameAr.trim(),
      date: date.trim(),
      branchId: branchId.trim() || null,
      isActive,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {holiday
              ? t("leaves.modals.holiday.editTitle")
              : t("leaves.modals.holiday.createTitle")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1">
            <Label htmlFor="hol-name-en" className="text-xs text-nx-ink-2">
              {t("leaves.modals.holiday.nameEn")}
            </Label>
            <Input
              id="hol-name-en"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              required
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="hol-name-ar" className="text-xs text-nx-ink-2">
              {t("leaves.modals.holiday.nameAr")}
            </Label>
            <Input
              id="hol-name-ar"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              required
              dir="rtl"
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="hol-date" className="text-xs text-nx-ink-2">
              {t("leaves.modals.holiday.date")}
            </Label>
            <Input
              id="hol-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="hol-branch" className="text-xs text-nx-ink-2">
              {t("leaves.modals.holiday.branch")}
            </Label>
            <Input
              id="hol-branch"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              placeholder="Leave empty for national holiday"
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              id="hol-active"
              checked={isActive}
              onCheckedChange={(c) => setIsActive(!!c)}
            />
            <Label htmlFor="hol-active" className="text-xs text-nx-ink font-normal cursor-pointer">
              {t("leaves.modals.holiday.isActive")}
            </Label>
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
              disabled={isLoading || !nameEn.trim() || !date.trim()}
              className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90"
            >
              {isLoading ? t("common.saving") : t("leaves.actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
