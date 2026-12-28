"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { DatePicker } from "@core/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { hrmsContainer } from "../../../../di";
import {
  getHrmsDateLocale,
  toDateInputSlice,
} from "../../../../shared/utils/hrmsDateFormat";
import type { PublicHoliday } from "../../domain/entities/PublicHoliday";

const NATIONAL_BRANCH_VALUE = "__national__";

interface Props {
  holiday: PublicHoliday | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}

export function PublicHolidayModal({ holiday, isOpen, onClose, onSubmit, isLoading }: Props) {
  const { t, language } = useI18n();
  const tenantId = useCurrentTenantId() ?? "platform";

  const [nameEn, setNameEn] = useState<string>(holiday?.nameEn ?? "");
  const [nameAr, setNameAr] = useState<string>(holiday?.nameAr ?? "");
  const [date, setDate] = useState<string>(toDateInputSlice(holiday?.date));
  const [branchId, setBranchId] = useState<string>(holiday?.branchId ?? "");
  const [isActive, setIsActive] = useState<boolean>(holiday?.isActive ?? true);

  useEffect(() => {
    if (!isOpen) return;
    setNameEn(holiday?.nameEn ?? "");
    setNameAr(holiday?.nameAr ?? "");
    setDate(toDateInputSlice(holiday?.date));
    setBranchId(holiday?.branchId ?? "");
    setIsActive(holiday?.isActive ?? true);
  }, [isOpen, holiday]);

  const branchesQuery = useQuery({
    queryKey: ["hrms", tenantId, "branch-options"],
    queryFn: () => hrmsContainer.staffMemberRepository.getBranchOptions(),
    enabled: isOpen,
    staleTime: 60 * 1000,
    retry: false,
  });
  const branches = branchesQuery.data ?? [];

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
              dir="ltr"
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
            <DatePicker
              id="hol-date"
              value={date}
              onChange={setDate}
              required
              locale={getHrmsDateLocale(language)}
              aria-label={t("leaves.modals.holiday.date")}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="hol-branch" className="text-xs text-nx-ink-2">
              {t("leaves.modals.holiday.branch")}
            </Label>
            <Select
              value={branchId || NATIONAL_BRANCH_VALUE}
              onValueChange={(val) =>
                setBranchId(val === NATIONAL_BRANCH_VALUE ? "" : val)
              }
            >
              <SelectTrigger
                id="hol-branch"
                className="border-nx-line bg-nx-raised text-nx-ink"
              >
                <SelectValue placeholder={t("leaves.holidays.allBranches")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value={NATIONAL_BRANCH_VALUE}>
                  {t("leaves.holidays.allBranches")}
                </SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.name}
                  </SelectItem>
                ))}
                {branchId && !branches.some((b) => b.id === branchId) && (
                  <SelectItem value={branchId}>
                    {t("leaves.holidays.selectedBranch")}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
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
              disabled={isLoading || !nameEn.trim() || !nameAr.trim() || !date.trim()}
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
