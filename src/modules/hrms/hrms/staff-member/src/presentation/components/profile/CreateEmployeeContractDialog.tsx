"use client";
import { AlertCircle, FileText } from "lucide-react";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale } from "../../../../../shared/utils/hrmsDateFormat";
import type { EmployeeProfileVm } from "./profile-types";
type Props = {
  vm: Pick<
    EmployeeProfileVm,
    | "isCreateContractOpen"
    | "setIsCreateContractOpen"
    | "contractActionError"
    | "createContractForm"
    | "setCreateContractForm"
    | "isSubmittingContract"
    | "handleCreateContract"
  >;
};
export function CreateEmployeeContractDialog({ vm }: Props) {
  const { t, language } = useI18n();
  return (
    <Dialog open={vm.isCreateContractOpen} onOpenChange={vm.setIsCreateContractOpen}>
      <DialogContent className="max-w-2xl border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {t("staffMember.contracts.createTitle")}
          </DialogTitle>
        </DialogHeader>

        {vm.contractActionError && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{vm.contractActionError}</span>
          </div>
        )}

        <div className="space-y-4 max-h-[70vh] overflow-y-auto pe-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="contract-type" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.contractType")} *
              </Label>
              <Select
                value={vm.createContractForm.contractType}
                onValueChange={(val: any) =>
                  vm.setCreateContractForm((prev) => ({ ...prev, contractType: val }))
                }
              >
                <SelectTrigger
                  id="contract-type"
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
              <Label htmlFor="contract-number" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.newContractNumberOptional")}
              </Label>
              <Input
                id="contract-number"
                placeholder="Auto-generated if left blank"
                value={vm.createContractForm.contractNumber}
                onChange={(e) =>
                  vm.setCreateContractForm((prev) => ({
                    ...prev,
                    contractNumber: e.target.value,
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="contract-start" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.startDate")} *
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="contract-start"
                  value={vm.createContractForm.startDate}
                  onChange={(val) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, startDate: val }))
                  }
                  maxDate={
                    vm.createContractForm.contractType !== "IndefiniteTerm"
                      ? vm.createContractForm.endDate || undefined
                      : undefined
                  }
                  locale={getHrmsDateLocale(language)}
                  required
                  aria-label={t("staffMember.contracts.fields.startDate")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="contract-end" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.endDate")}{" "}
                {vm.createContractForm.contractType === "IndefiniteTerm" ? "(N/A)" : "*"}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="contract-end"
                  value={vm.createContractForm.endDate}
                  disabled={vm.createContractForm.contractType === "IndefiniteTerm"}
                  onChange={(val) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, endDate: val }))
                  }
                  minDate={vm.createContractForm.startDate || undefined}
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.contracts.fields.endDate")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="contract-signed" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.signedDate")}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="contract-signed"
                  value={vm.createContractForm.signedDate}
                  onChange={(val) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, signedDate: val }))
                  }
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.contracts.fields.signedDate")}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="contract-employer" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.legalEmployer")}
              </Label>
              <Input
                id="contract-employer"
                placeholder="e.g. Acme Contracting LLC"
                value={vm.createContractForm.legalEmployerName}
                onChange={(e) =>
                  vm.setCreateContractForm((prev) => ({
                    ...prev,
                    legalEmployerName: e.target.value,
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="contract-role" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.jobTitle")}
              </Label>
              <Input
                id="contract-role"
                placeholder="e.g. Senior Site Engineer"
                value={vm.createContractForm.jobTitle}
                onChange={(e) =>
                  vm.setCreateContractForm((prev) => ({ ...prev, jobTitle: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="contract-hours" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.workingHours")}
              </Label>
              <Input
                id="contract-hours"
                type="number"
                min={1}
                max={80}
                value={vm.createContractForm.workingHoursPerWeek}
                onChange={(e) =>
                  vm.setCreateContractForm((prev) => ({
                    ...prev,
                    workingHoursPerWeek: Number(e.target.value) || 0,
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="contract-notice" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.noticePeriod")}
              </Label>
              <Input
                id="contract-notice"
                type="number"
                min={0}
                value={vm.createContractForm.noticePeriodDays}
                onChange={(e) =>
                  vm.setCreateContractForm((prev) => ({
                    ...prev,
                    noticePeriodDays: Number(e.target.value) || 0,
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="contract-salary" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.baseSalary")}
              </Label>
              <Input
                id="contract-salary"
                type="number"
                step="0.01"
                min={0.01}
                dir="ltr"
                placeholder="e.g. 25000"
                value={vm.createContractForm.baseSalary}
                onChange={(e) =>
                  vm.setCreateContractForm((prev) => ({
                    ...prev,
                    baseSalary: e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="contract-currency" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.currency")}
              </Label>
              <Select
                value={vm.createContractForm.currency}
                onValueChange={(val) =>
                  vm.setCreateContractForm((prev) => ({ ...prev, currency: val }))
                }
              >
                <SelectTrigger
                  id="contract-currency"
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

          <div>
            <Label htmlFor="contract-notes" className="text-xs font-medium text-nx-ink-2">
              {t("staffMember.contracts.fields.notes")}
            </Label>
            <Input
              id="contract-notes"
              placeholder="Discretionary benefits, travel stipends, or IP terms..."
              value={vm.createContractForm.notes}
              onChange={(e) =>
                vm.setCreateContractForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>
        </div>

        <DialogFooter className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => vm.setIsCreateContractOpen(false)}
            className="border-nx-line text-nx-ink hover:border-nx-line-hi"
          >
            {t("staffMember.directory.cancelButton")}
          </Button>
          <Button
            type="button"
            disabled={vm.isSubmittingContract || !vm.createContractForm.startDate}
            onClick={vm.handleCreateContract}
            className="font-medium"
          >
            {vm.isSubmittingContract ? "..." : t("staffMember.contracts.newContract")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
