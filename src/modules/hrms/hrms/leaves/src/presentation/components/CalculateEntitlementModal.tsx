"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type {
  CalculateEntitlementPayload,
  AnnualLeaveCalculationPreviewModel,
} from "../../domain/interfaces/ILeaveService";

interface Props {
  staffBalance: LeaveBalance | null;
  year?: number;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CalculateEntitlementPayload, staffMemberId?: string) => void;
  onPreview: (
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ) => Promise<AnnualLeaveCalculationPreviewModel>;
  isLoading: boolean;
}

export function CalculateEntitlementModal({
  staffBalance,
  year,
  isOpen,
  onClose,
  onSubmit,
  onPreview,
  isLoading,
}: Props) {
  const { t } = useI18n();
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    staffBalance?.staffMemberId ?? "",
  );
  const [priorYears, setPriorYears] = useState<string>("0");
  const [disability, setDisability] = useState<boolean>(false);
  const [hazardous, setHazardous] = useState<boolean>(false);
  const [companyOverride, setCompanyOverride] = useState<string>("");
  const [previewResult, setPreviewResult] = useState<AnnualLeaveCalculationPreviewModel | null>(
    null,
  );
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);

  const resolvedStaffId = staffBalance?.staffMemberId ?? selectedStaffId;
  const resolvedYear = staffBalance?.leaveYear ?? year ?? new Date().getFullYear();

  const getPayload = (): CalculateEntitlementPayload => {
    const prior = parseInt(priorYears, 10);
    const override = parseFloat(companyOverride);
    return {
      priorServiceYears: isNaN(prior) ? 0 : prior,
      hasVerifiedDisability: disability,
      isHazardousLocation: hazardous,
      companyPolicyDaysOverride: isNaN(override) ? undefined : override,
    };
  };

  const handlePreview = async () => {
    if (!resolvedStaffId) return;
    setIsPreviewing(true);
    try {
      const res = await onPreview(resolvedStaffId, resolvedYear, getPayload());
      setPreviewResult(res);
    } catch {
      // preview error handled by api interceptor
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedStaffId) return;
    onSubmit(getPayload(), resolvedStaffId);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("leaves.modals.entitlement.title")}
          </DialogTitle>
          <p className="text-xs text-nx-ink-3">{t("leaves.modals.entitlement.subtitle")}</p>
          {staffBalance ? (
            <div className="mt-2 rounded-lg border border-nx-line bg-nx-raised p-3">
              <span className="font-mono text-xs text-primary font-bold">
                {staffBalance.employeeCode}
              </span>{" "}
              <span className="text-sm font-medium text-nx-ink">{staffBalance.staffFullName}</span>
            </div>
          ) : (
            <p className="text-[11px] font-mono text-nx-ink-3">
              {t("leaves.year")}: {resolvedYear}
            </p>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {!staffBalance && (
            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.submitRequest.staffMember")}
              </Label>
              <StaffMemberSearchPicker
                value={selectedStaffId}
                onChange={(val) => {
                  setSelectedStaffId(val);
                  setPreviewResult(null);
                }}
                activeOnly
                aria-label={t("leaves.modals.submitRequest.staffMember")}
                placeholder={t("leaves.modals.submitRequest.selectStaff")}
              />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="ent-prior" className="text-xs text-nx-ink-2">
              {t("leaves.modals.entitlement.priorYears")}
            </Label>
            <Input
              id="ent-prior"
              type="number"
              min="0"
              max="50"
              value={priorYears}
              onChange={(e) => setPriorYears(e.target.value)}
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
            <p className="text-[11px] text-nx-ink-3">
              {t("leaves.modals.entitlement.priorYearsHelp")}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              id="ent-disability"
              checked={disability}
              onCheckedChange={(c) => setDisability(!!c)}
            />
            <Label
              htmlFor="ent-disability"
              className="text-xs text-nx-ink font-normal cursor-pointer"
            >
              {t("leaves.modals.entitlement.disability")}
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="ent-hazardous"
              checked={hazardous}
              onCheckedChange={(c) => setHazardous(!!c)}
            />
            <Label
              htmlFor="ent-hazardous"
              className="text-xs text-nx-ink font-normal cursor-pointer"
            >
              {t("leaves.modals.entitlement.hazardous")}
            </Label>
          </div>

          <div className="space-y-1 pt-1">
            <Label htmlFor="ent-override" className="text-xs text-nx-ink-2">
              {t("leaves.modals.entitlement.companyOverride")}
            </Label>
            <Input
              id="ent-override"
              type="number"
              step="0.5"
              min="0"
              value={companyOverride}
              onChange={(e) => setCompanyOverride(e.target.value)}
              placeholder={t("leaves.common.statutoryTier")}
              className="border-nx-line bg-nx-raised text-nx-ink"
            />
            <p className="text-[11px] text-nx-ink-3">
              {t("leaves.modals.entitlement.companyOverrideHelp")}
            </p>
          </div>

          {previewResult && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-nx-ink-3">
                  {t("leaves.modals.entitlement.statutoryDays")}:
                </span>
                <span className="font-mono font-bold text-nx-ink">
                  {t("leaves.common.dayCount", { count: previewResult.data.statutoryDays })}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-nx-ink-2 font-medium">
                  {t("leaves.modals.entitlement.calculatedDays")}:
                </span>
                <span className="font-mono text-base font-bold text-primary">
                  {t("leaves.common.dayCount", {
                    count: previewResult.data.calculatedEntitledDays,
                  })}
                </span>
              </div>
              <div className="pt-1">
                <Badge className="border-nx-line bg-nx-raised text-[11px] text-nx-ink-2">
                  {previewResult.data.ruleApplied}
                </Badge>
              </div>
              {previewResult.data.requiresReview && (
                <p className="text-xs text-warning pt-1">⚠️ {previewResult.data.reviewReason}</p>
              )}
            </div>
          )}

          <DialogFooter className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handlePreview}
              disabled={!resolvedStaffId || isPreviewing || isLoading}
              className="border-nx-line text-nx-ink hover:bg-nx-raised"
            >
              {isPreviewing ? t("common.loading") : t("leaves.actions.preview")}
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isLoading}
                className="border-nx-line text-nx-ink hover:bg-nx-raised"
              >
                {t("leaves.actions.cancel")}
              </Button>
              <Button type="submit" disabled={!resolvedStaffId || isLoading} className="font-medium">
                {isLoading ? t("common.saving") : t("leaves.actions.apply")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
