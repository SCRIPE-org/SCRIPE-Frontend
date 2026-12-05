"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Edit3,
  FileText,
  FolderArchive,
  HeartPulse,
  Lock,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  UserX,
  XCircle,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { BranchDepartmentSelector } from "@core/ui/forms/branch-department-selector";
import { isEgyptianNationality } from "@core/common/egypt-validation";
import { useI18n } from "@core/providers/i18n-provider";
import { renderEmployeeStatusBadge, type EmployeeProfileVm } from "./profile-types";

interface Props {
  vm: EmployeeProfileVm;
}

export function EmployeeContractsAndPersonalDialogs({ vm }: Props) {
  const { t } = useI18n();
  return (
    <>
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
                <Input
                  id="contract-start"
                  type="date"
                  value={vm.createContractForm.startDate}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-end" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.endDate")}{" "}
                  {vm.createContractForm.contractType === "IndefiniteTerm" ? "(N/A)" : "*"}
                </Label>
                <Input
                  id="contract-end"
                  type="date"
                  value={vm.createContractForm.endDate}
                  disabled={vm.createContractForm.contractType === "IndefiniteTerm"}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-signed" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.signedDate")}
                </Label>
                <Input
                  id="contract-signed"
                  type="date"
                  value={vm.createContractForm.signedDate}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, signedDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contract-employer" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.legalEmployer")}
                </Label>
                <Input
                  id="contract-employer"
                  placeholder="e.g. SCRIPE Sports Academy LLC"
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
                  placeholder="e.g. Senior Football Coach"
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

      {/* 2. Renew / Amend Contract Modal */}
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
                  {t("staffMember.contracts.fields.contractType")}:{" "}
                  {vm.selectedContract.contractType}
                </span>
                <span>
                  {t("staffMember.contracts.priorEnd")}:{" "}
                  {vm.selectedContract.endDate
                    ? new Date(vm.selectedContract.endDate).toLocaleDateString()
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
                <Input
                  id="renew-start"
                  type="date"
                  value={vm.renewContractForm.startDate}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="renew-end" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.endDate")}{" "}
                  {vm.renewContractForm.contractType === "IndefiniteTerm" ? "(N/A)" : "*"}
                </Label>
                <Input
                  id="renew-end"
                  type="date"
                  value={vm.renewContractForm.endDate}
                  disabled={vm.renewContractForm.contractType === "IndefiniteTerm"}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="renew-signed" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.signedDate")}
                </Label>
                <Input
                  id="renew-signed"
                  type="date"
                  value={vm.renewContractForm.signedDate}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, signedDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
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

      {/* 3. Terminate Contract Modal */}
      <Dialog open={vm.isTerminateContractOpen} onOpenChange={vm.setIsTerminateContractOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-destructive flex items-center gap-2">
              <XCircle className="h-5 w-5" />
              {t("staffMember.contracts.terminateTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.contractActionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.contractActionError}</span>
            </div>
          )}

          {vm.selectedContract && (
            <p className="text-xs text-nx-ink-3">
              {t("staffMember.contracts.terminatePrompt").replace(
                "{number}",
                vm.selectedContract.contractNumber,
              )}
            </p>
          )}

          <div className="space-y-4 mt-2">
            <div>
              <Label htmlFor="contract-term-date" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.terminationDate")} *
              </Label>
              <Input
                id="contract-term-date"
                type="date"
                value={vm.terminateContractForm.terminationDate}
                onChange={(e) =>
                  vm.setTerminateContractForm((prev) => ({
                    ...prev,
                    terminationDate: e.target.value,
                  }))
                }
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="contract-term-reason" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.terminationReason")} *
              </Label>
              <Input
                id="contract-term-reason"
                placeholder="e.g. Mutual contract termination agreement, probation cessation"
                value={vm.terminateContractForm.reason}
                onChange={(e) =>
                  vm.setTerminateContractForm((prev) => ({
                    ...prev,
                    reason: e.target.value,
                  }))
                }
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsTerminateContractOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.directory.cancelButton")}
            </Button>
            <Button
              type="button"
              disabled={
                vm.isSubmittingContract ||
                !vm.terminateContractForm.terminationDate ||
                !vm.terminateContractForm.reason.trim()
              }
              onClick={vm.handleTerminateContract}
              className="bg-destructive text-white hover:bg-destructive/90 font-medium"
            >
              {vm.isSubmittingContract ? "..." : t("staffMember.contracts.terminate")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 9. Edit Personal & Statutory Records Dialog (Sprint 03) */}
      <Dialog open={vm.isEditPersonalOpen} onOpenChange={vm.setIsEditPersonalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              {t("staffMember.profile.editPersonalButton")}
            </DialogTitle>
          </DialogHeader>

          {vm.personalSaveError && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.personalSaveError}</span>
            </div>
          )}

          <div className="space-y-4 mt-2">
            {/* Section A: Demographics */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pb-1 border-b border-nx-line">
              {t("staffMember.profile.demographicsTitle")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-dob" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.dateOfBirth")}
                </Label>
                <Input
                  id="pers-dob"
                  type="date"
                  value={vm.editPersonalForm.dateOfBirth}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, dateOfBirth: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-gender" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.gender")}
                </Label>
                <Select
                  value={vm.editPersonalForm.gender}
                  onValueChange={(val) => vm.setEditPersonalForm((p) => ({ ...p, gender: val }))}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectGender")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Male">
                      {t("staffMember.profile.genderOptions.Male")}
                    </SelectItem>
                    <SelectItem value="Female">
                      {t("staffMember.profile.genderOptions.Female")}
                    </SelectItem>
                    <SelectItem value="Other">
                      {t("staffMember.profile.genderOptions.Other")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="pers-nationality" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.nationality")}
                </Label>
                <Input
                  id="pers-nationality"
                  value={vm.editPersonalForm.nationality}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, nationality: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-marital" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.maritalStatus")}
                </Label>
                <Select
                  value={vm.editPersonalForm.maritalStatus}
                  onValueChange={(val) =>
                    vm.setEditPersonalForm((p) => ({ ...p, maritalStatus: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectMaritalStatus")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Single">
                      {t("staffMember.profile.marital.Single")}
                    </SelectItem>
                    <SelectItem value="Married">
                      {t("staffMember.profile.marital.Married")}
                    </SelectItem>
                    <SelectItem value="Divorced">
                      {t("staffMember.profile.marital.Divorced")}
                    </SelectItem>
                    <SelectItem value="Widowed">
                      {t("staffMember.profile.marital.Widowed")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="pers-military" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.militaryStatus")}
                </Label>
                <Select
                  value={vm.editPersonalForm.militaryStatus}
                  onValueChange={(val) =>
                    vm.setEditPersonalForm((p) => ({ ...p, militaryStatus: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectMilitaryStatus")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="NotApplicable">
                      {t("staffMember.profile.military.NotApplicable")}
                    </SelectItem>
                    <SelectItem value="Completed">
                      {t("staffMember.profile.military.Completed")}
                    </SelectItem>
                    <SelectItem value="Exempt">
                      {t("staffMember.profile.military.Exempt")}
                    </SelectItem>
                    <SelectItem value="Postponed">
                      {t("staffMember.profile.military.Postponed")}
                    </SelectItem>
                    <SelectItem value="CurrentlyServing">
                      {t("staffMember.profile.military.CurrentlyServing")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Section B: Government Identifiers */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.statutoryTitle")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="pers-nid" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.nationalId")}
                </Label>
                <Input
                  id="pers-nid"
                  maxLength={isEgyptianNationality(vm.editPersonalForm.nationality) ? 14 : 50}
                  dir="ltr"
                  placeholder={
                    vm.personalRecord?.isMasked && vm.personalRecord.nationalId
                      ? vm.personalRecord.nationalId
                      : "2900101..."
                  }
                  value={vm.editPersonalForm.nationalId}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, nationalId: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono text-start"
                />
                {vm.personalRecord?.isMasked && vm.personalRecord.nationalId && (
                  <p className="mt-1 text-[11px] text-nx-ink-3">
                    {t("staffMember.profile.leaveBlankToKeep")}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="pers-soc-ins" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.socialInsuranceNumber")}
                </Label>
                <Input
                  id="pers-soc-ins"
                  placeholder={
                    vm.personalRecord?.isMasked && vm.personalRecord.socialInsuranceNumber
                      ? vm.personalRecord.socialInsuranceNumber
                      : "e.g. 12345678"
                  }
                  value={vm.editPersonalForm.socialInsuranceNumber}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, socialInsuranceNumber: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
              <div>
                <Label htmlFor="pers-tax-id" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.taxNumber")}
                </Label>
                <Input
                  id="pers-tax-id"
                  placeholder={
                    vm.personalRecord?.isMasked && vm.personalRecord.taxId
                      ? vm.personalRecord.taxId
                      : "e.g. 98765432"
                  }
                  value={vm.editPersonalForm.taxId}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, taxId: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            {/* Section C: Banking Coordinates */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.bankingTitle")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-bank" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.bankName")}
                </Label>
                <Input
                  id="pers-bank"
                  placeholder="e.g. National Bank of Egypt (NBE)"
                  value={vm.editPersonalForm.bankName}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, bankName: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-acct" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.accountNumber")}
                </Label>
                <Input
                  id="pers-acct"
                  placeholder={
                    vm.personalRecord?.isMasked && vm.personalRecord.bankAccountNumber
                      ? vm.personalRecord.bankAccountNumber
                      : "e.g. 12345678901234"
                  }
                  value={vm.editPersonalForm.bankAccountNumber}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, bankAccountNumber: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
              <div>
                <Label htmlFor="pers-iban" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.iban")}
                </Label>
                <Input
                  id="pers-iban"
                  placeholder={
                    vm.personalRecord?.isMasked && vm.personalRecord.iban
                      ? vm.personalRecord.iban
                      : "e.g. EG120000..."
                  }
                  value={vm.editPersonalForm.iban}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, iban: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
              <div>
                <Label htmlFor="pers-swift" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.swift")}
                </Label>
                <Input
                  id="pers-swift"
                  placeholder="e.g. NBEGEGCX"
                  value={vm.editPersonalForm.swiftCode}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, swiftCode: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            {/* Section D: Emergency Contacts & Family */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.emergencyTitle")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-emg-name" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.contactName")}
                </Label>
                <Input
                  id="pers-emg-name"
                  value={vm.editPersonalForm.emergencyContactName}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, emergencyContactName: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-emg-rel" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.relationship")}
                </Label>
                <Input
                  id="pers-emg-rel"
                  placeholder="e.g. Spouse, Parent, Sibling"
                  value={vm.editPersonalForm.emergencyContactRelationship}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({
                      ...p,
                      emergencyContactRelationship: e.target.value,
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-emg-phone" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.contactPhone")}
                </Label>
                <div className="mt-1">
                  <PhoneInput
                    id="pers-emg-phone"
                    defaultCountry="EG"
                    value={vm.editPersonalForm.emergencyContactPhone}
                    onChange={(val) =>
                      vm.setEditPersonalForm((p) => ({ ...p, emergencyContactPhone: val }))
                    }
                    placeholder="+20 100 123 4567"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="pers-dependents" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.dependentsCount")}
                </Label>
                <Input
                  id="pers-dependents"
                  type="number"
                  min={0}
                  value={vm.editPersonalForm.dependentsCount}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({
                      ...p,
                      dependentsCount: Number(e.target.value),
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            {/* Section E: Occupational Fitness */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.occupationalTitle")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-fitness-status" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.fitnessStatus")}
                </Label>
                <Select
                  value={vm.editPersonalForm.medicalFitnessStatus}
                  onValueChange={(val) =>
                    vm.setEditPersonalForm((p) => ({ ...p, medicalFitnessStatus: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectFitnessStatus")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Fit">
                      {t("staffMember.profile.fitnessStatusOptions.Fit")}
                    </SelectItem>
                    <SelectItem value="FitWithRestrictions">
                      {t("staffMember.profile.fitnessStatusOptions.FitWithRestrictions")}
                    </SelectItem>
                    <SelectItem value="Unfit">
                      {t("staffMember.profile.fitnessStatusOptions.Unfit")}
                    </SelectItem>
                    <SelectItem value="UnderReview">
                      {t("staffMember.profile.fitnessStatusOptions.UnderReview")}
                    </SelectItem>
                    <SelectItem value="NotSpecified">
                      {t("staffMember.profile.fitnessStatusOptions.NotSpecified")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="pers-cert-exp" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.fitnessCertExpiry")}
                </Label>
                <Input
                  id="pers-cert-exp"
                  type="date"
                  value={vm.editPersonalForm.medicalCertificateExpiryDate}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({
                      ...p,
                      medicalCertificateExpiryDate: e.target.value,
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="pers-restrictions" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.occupationalRestrictions")}
                </Label>
                <Input
                  id="pers-restrictions"
                  placeholder="e.g. No heavy lifting > 15kg, indoor duties only"
                  value={vm.editPersonalForm.medicalRestrictions}
                  onChange={(e) =>
                    vm.setEditPersonalForm((p) => ({ ...p, medicalRestrictions: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsEditPersonalOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.directory.cancelButton")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSavingPersonal}
              onClick={vm.handleSavePersonal}
              className="font-medium"
            >
              {vm.isSavingPersonal ? "..." : t("staffMember.profile.savePersonalButton")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 10. Upload Employee Document Dialog (Sprint 03) */}
      <Dialog open={vm.isUploadDocOpen} onOpenChange={vm.setIsUploadDocOpen}>
        <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              {t("staffMember.documentsSection.uploadModalTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.docSubmitError && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.docSubmitError}</span>
            </div>
          )}

          <div className="space-y-4 mt-2">
            <div>
              <Label htmlFor="doc-type" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.documentTypeLabel")}
              </Label>
              <Select
                value={vm.uploadDocForm.documentType}
                onValueChange={(val) => vm.setUploadDocForm((p) => ({ ...p, documentType: val }))}
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.documentsSection.selectDocumentType")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="NationalId">
                    {t("staffMember.documentsSection.types.NationalId")}
                  </SelectItem>
                  <SelectItem value="Passport">
                    {t("staffMember.documentsSection.types.Passport")}
                  </SelectItem>
                  <SelectItem value="EducationalDegree">
                    {t("staffMember.documentsSection.types.EducationalDegree")}
                  </SelectItem>
                  <SelectItem value="Contract">
                    {t("staffMember.documentsSection.types.Contract")}
                  </SelectItem>
                  <SelectItem value="WorkPermit">
                    {t("staffMember.documentsSection.types.WorkPermit")}
                  </SelectItem>
                  <SelectItem value="MedicalFitness">
                    {t("staffMember.documentsSection.types.MedicalFitness")}
                  </SelectItem>
                  <SelectItem value="CriminalRecordCheck">
                    {t("staffMember.documentsSection.types.CriminalRecordCheck")}
                  </SelectItem>
                  <SelectItem value="SocialInsuranceForm">
                    {t("staffMember.documentsSection.types.SocialInsuranceForm")}
                  </SelectItem>
                  <SelectItem value="TaxDocument">
                    {t("staffMember.documentsSection.types.TaxDocument")}
                  </SelectItem>
                  <SelectItem value="Other">
                    {t("staffMember.documentsSection.types.Other")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="doc-title" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.documentTitleLabel")}
              </Label>
              <Input
                id="doc-title"
                dir="auto"
                placeholder={t("staffMember.documentsSection.documentTitlePlaceholder")}
                value={vm.uploadDocForm.title}
                onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, title: e.target.value }))}
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="doc-file-name" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.fileNameLabel")}
                </Label>
                <Input
                  id="doc-file-name"
                  dir="ltr"
                  placeholder={t("staffMember.documentsSection.fileNamePlaceholder")}
                  value={vm.uploadDocForm.fileName}
                  onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, fileName: e.target.value }))}
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink text-start"
                />
              </div>
              <div>
                <Label htmlFor="doc-media-id" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.mediaIdLabel")}
                </Label>
                <Input
                  id="doc-media-id"
                  dir="ltr"
                  placeholder="doc-..."
                  value={vm.uploadDocForm.documentMediaId}
                  onChange={(e) =>
                    vm.setUploadDocForm((p) => ({ ...p, documentMediaId: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono text-start"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="doc-issue-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.issueDateLabel")}
                </Label>
                <Input
                  id="doc-issue-date"
                  type="date"
                  value={vm.uploadDocForm.issueDate}
                  onChange={(e) =>
                    vm.setUploadDocForm((p) => ({ ...p, issueDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="doc-expiry-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.expiryDateLabel")}
                </Label>
                <Input
                  id="doc-expiry-date"
                  type="date"
                  value={vm.uploadDocForm.expiryDate}
                  onChange={(e) =>
                    vm.setUploadDocForm((p) => ({ ...p, expiryDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="doc-confidential"
                checked={vm.uploadDocForm.isConfidential}
                onCheckedChange={(checked) =>
                  vm.setUploadDocForm((p) => ({ ...p, isConfidential: Boolean(checked) }))
                }
              />
              <Label
                htmlFor="doc-confidential"
                className="text-xs font-medium text-nx-ink cursor-pointer"
              >
                {t("staffMember.documentsSection.confidentialDesc")}
              </Label>
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsUploadDocOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.documentsSection.cancelButton")}
            </Button>
            <Button
              type="button"
              disabled={
                vm.isSubmittingDoc ||
                !vm.uploadDocForm.title.trim() ||
                !vm.uploadDocForm.fileName.trim()
              }
              onClick={vm.handleCreateDocument}
              className="font-medium"
            >
              {vm.isSubmittingDoc
                ? t("staffMember.documentsSection.uploading")
                : t("staffMember.documentsSection.attachButton")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
