"use client";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate, getHrmsDateLocale } from "../../../../../shared/utils/hrmsDateFormat";
import type { EmployeeProfileVm } from "./profile-types";
type Props = {
  vm: Pick<
    EmployeeProfileVm,
    | "isRenewContractOpen"
    | "setIsRenewContractOpen"
    | "contractActionError"
    | "selectedContract"
    | "renewContractForm"
    | "setRenewContractForm"
    | "isSubmittingContract"
    | "handleRenewContract"
  >;
};
export function RenewEmployeeContractDialog({ vm }: Props) {
  const { t, language } = useI18n();
  return (
    <Dialog open={vm.isRenewContractOpen} onOpenChange={vm.setIsRenewContractOpen}>
      <DialogContent className="max-w-2xl border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-primary" />
            {t("staffMember.contracts.renewTitle")}
          </DialogTitle>
        </DialogHeader>

        {vm.contractActionError && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{vm.contractActionError}</span>
          </div>
        )}

        {vm.selectedContract && (
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3 text-xs space-y-1">
            <span className="font-semibold text-nx-ink block">
              {t("staffMember.contracts.priorAgreement")}
            </span>
            <div className="flex flex-wrap gap-x-4 text-nx-ink-2">
              <span>
                {t("staffMember.contracts.fields.contractNumber")}:{" "}
                <strong className="text-nx-ink">{vm.selectedContract.contractNumber}</strong>
              </span>
              <span>
                {t("staffMember.contracts.fields.contractType")}: {vm.selectedContract.contractType}
              </span>
              <span>
                {t("staffMember.contracts.priorEnd")}:{" "}
                {vm.selectedContract.endDate
                  ? formatHrmsDate(vm.selectedContract.endDate, language)
                  : t("staffMember.contracts.indefinite")}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-4 max-h-[65vh] overflow-y-auto pe-1">
          <div>
            <Label htmlFor="renew-reason" className="text-xs font-medium text-nx-ink-2">
              {t("staffMember.contracts.fields.amendmentReason")} *
            </Label>
            <Input
              id="renew-reason"
              placeholder="e.g. Annual contract extension with merit compensation adjustment"
              value={vm.renewContractForm.amendmentReason}
              onChange={(e) =>
                vm.setRenewContractForm((prev) => ({ ...prev, amendmentReason: e.target.value }))
              }
              required
              className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="renew-type" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.contractType")} *
              </Label>
              <Select
                value={vm.renewContractForm.contractType}
                onValueChange={(val: any) =>
                  vm.setRenewContractForm((prev) => ({ ...prev, contractType: val }))
                }
              >
                <SelectTrigger
                  id="renew-type"
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="FixedTerm">
                    {t("staffMember.contracts.types.fixedTerm")}
                  </SelectItem>
                  <SelectItem value="IndefiniteTerm">
                    {t("staffMember.contracts.types.indefiniteTerm")}
                  </SelectItem>
                  <SelectItem value="Probationary">
                    {t("staffMember.contracts.types.probationary")}
                  </SelectItem>
                  <SelectItem value="Temporary">
                    {t("staffMember.contracts.types.temporary")}
                  </SelectItem>
                  <SelectItem value="Consultancy">
                    {t("staffMember.contracts.types.consultancy")}
                  </SelectItem>
                  <SelectItem value="Internship">
                    {t("staffMember.contracts.types.internship")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="renew-number" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.newContractNumberOptional")}
              </Label>
              <Input
                id="renew-number"
                placeholder="Auto-generated if left blank"
                value={vm.renewContractForm.contractNumber}
                onChange={(e) =>
                  vm.setRenewContractForm((prev) => ({ ...prev, contractNumber: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="renew-start" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.startDate")} *
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="renew-start"
                  value={vm.renewContractForm.startDate}
                  onChange={(val) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, startDate: val }))
                  }
                  maxDate={
                    vm.renewContractForm.contractType !== "IndefiniteTerm"
                      ? vm.renewContractForm.endDate || undefined
                      : undefined
                  }
                  locale={getHrmsDateLocale(language)}
                  required
                  aria-label={t("staffMember.contracts.fields.startDate")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="renew-end" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.endDate")}{" "}
                {vm.renewContractForm.contractType === "IndefiniteTerm" ? "(N/A)" : "*"}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="renew-end"
                  value={vm.renewContractForm.endDate}
                  disabled={vm.renewContractForm.contractType === "IndefiniteTerm"}
                  onChange={(val) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, endDate: val }))
                  }
                  minDate={vm.renewContractForm.startDate || undefined}
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.contracts.fields.endDate")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="renew-signed" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.signedDate")}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="renew-signed"
                  value={vm.renewContractForm.signedDate}
                  onChange={(val) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, signedDate: val }))
                  }
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.contracts.fields.signedDate")}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="renew-salary" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.baseSalary")}
              </Label>
              <Input
                id="renew-salary"
                type="number"
                step="0.01"
                min={0.01}
                dir="ltr"
                placeholder="e.g. 28000"
                value={vm.renewContractForm.baseSalary}
                onChange={(e) =>
                  vm.setRenewContractForm((prev) => ({
                    ...prev,
                    baseSalary: e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="renew-currency" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.currency")}
              </Label>
              <Select
                value={vm.renewContractForm.currency}
                onValueChange={(val) =>
                  vm.setRenewContractForm((prev) => ({ ...prev, currency: val }))
                }
              >
                <SelectTrigger
                  id="renew-currency"
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="EGP">EGP</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="SAR">SAR</SelectItem>
                  <SelectItem value="AED">AED</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="renew-hours" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.workingHours")}
              </Label>
              <Input
                id="renew-hours"
                type="number"
                min={1}
                max={80}
                value={vm.renewContractForm.workingHoursPerWeek}
                onChange={(e) =>
                  vm.setRenewContractForm((prev) => ({
                    ...prev,
                    workingHoursPerWeek: Number(e.target.value) || 0,
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="renew-notice" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.noticePeriod")}
              </Label>
              <Input
                id="renew-notice"
                type="number"
                min={0}
                value={vm.renewContractForm.noticePeriodDays}
                onChange={(e) =>
                  vm.setRenewContractForm((prev) => ({
                    ...prev,
                    noticePeriodDays: Number(e.target.value) || 0,
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="renew-notes" className="text-xs font-medium text-nx-ink-2">
              {t("staffMember.contracts.fields.notes")}
            </Label>
            <Input
              id="renew-notes"
              placeholder="Additional stipulations or performance references..."
              value={vm.renewContractForm.notes}
              onChange={(e) =>
                vm.setRenewContractForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>
        </div>

        <DialogFooter className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => vm.setIsRenewContractOpen(false)}
            className="border-nx-line text-nx-ink hover:border-nx-line-hi"
          >
            {t("staffMember.directory.cancelButton")}
          </Button>
          <Button
            type="button"
            disabled={
              vm.isSubmittingContract ||
              !vm.renewContractForm.startDate ||
              !vm.renewContractForm.amendmentReason.trim()
            }
            onClick={vm.handleRenewContract}
            className="font-medium"
          >
            {vm.isSubmittingContract ? "..." : t("staffMember.contracts.renewAmend")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
