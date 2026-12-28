"use client";

import React from "react";
import { AlertCircle, ArrowRightLeft, Award, Clock, UserCheck, UserX } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { DatePicker } from "@core/ui/date-picker";
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { BranchDepartmentSelector } from "@core/ui/forms/branch-department-selector";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale } from "../../../../../shared/utils/hrmsDateFormat";
import type { EmployeeProfileVm } from "./profile-types";

const NONE_MANAGER_VALUE = "__none__";

interface Props {
  vm: EmployeeProfileVm;
}

export function EmployeeLifecycleDialogs({ vm }: Props) {
  const { t, language } = useI18n();
  const { employee } = vm;
  if (!employee) return null;
  return (
    <>
      <Dialog open={vm.isEditOpen} onOpenChange={vm.setIsEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink">
              {t("staffMember.profile.editProfileModalTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.saveError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.saveError}</span>
            </div>
          )}

          <form onSubmit={vm.handleSave} className="space-y-4">
            <div>
              <Label htmlFor="edit-full-name" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.fullLegalNameLabel")} *
              </Label>
              <Input
                id="edit-full-name"
                value={vm.formData.fullName}
                onChange={(e) => vm.setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                placeholder="e.g. أحمد محمد عبد الرحمن السيد / Layla Haddad"
                required
                dir="auto"
                maxLength={300}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-email" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.workEmail")}
                </Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={vm.formData.email}
                  onChange={(e) => vm.setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="name@company.com"
                  dir="ltr"
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink text-start"
                />
              </div>
              <div>
                <Label htmlFor="edit-phone" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.phone")}
                </Label>
                <div className="mt-1">
                  <PhoneInput
                    id="edit-phone"
                    defaultCountry="EG"
                    value={vm.formData.phone}
                    onChange={(val) => vm.setFormData((prev) => ({ ...prev, phone: val }))}
                    placeholder="+20 100 000 0000"
                  />
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="edit-hire-date" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.hireDate")}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="edit-hire-date"
                  value={vm.formData.hireDate}
                  onChange={(val) => vm.setFormData((prev) => ({ ...prev, hireDate: val }))}
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.profile.hireDate")}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BranchDepartmentSelector
                branches={vm.branches}
                departments={vm.departments}
                branchId={vm.formData.homeBranchId}
                departmentId={vm.formData.primaryDepartmentId}
                onBranchChange={vm.handleBranchChange}
                onDepartmentChange={(val) =>
                  vm.setFormData((prev) => ({
                    ...prev,
                    primaryDepartmentId: val,
                    additionalDepartmentIds: !val
                      ? prev.additionalDepartmentIds
                      : prev.additionalDepartmentIds.filter((deptId) => deptId !== val),
                  }))
                }
                language={language}
                branchLabel={t("staffMember.profile.homeBranchLabel")}
                departmentLabel={t("staffMember.profile.primaryDepartmentLabel")}
                selectBranchPlaceholder={t("staffMember.profile.selectBranch")}
                selectBranchFirstPlaceholder={t("staffMember.profile.selectBranchFirst")}
                loadingDepartmentsPlaceholder={t("staffMember.quickAdd.loadingDepartments")}
                selectDepartmentPlaceholder={t("staffMember.profile.selectDepartment")}
                noneDepartmentLabel={t("staffMember.profile.noneUnassigned")}
              />
            </div>

            {/* Additional Supporting Departments */}
            {vm.departments.length > 0 && (
              <div>
                <Label className="text-xs font-medium text-nx-ink-2 block mb-1">
                  {t("staffMember.profile.additionalDepartmentsLabel")}
                </Label>
                <div className="max-h-32 overflow-y-auto space-y-1.5 rounded-lg border border-nx-line p-2">
                  {vm.departments
                    .filter((d) => d.id !== vm.formData.primaryDepartmentId)
                    .map((dept) => {
                      const checked = vm.formData.additionalDepartmentIds.includes(dept.id);
                      return (
                        <div
                          key={dept.id}
                          className="flex items-center gap-2 text-xs text-nx-ink hover:bg-nx-raised p-1 rounded"
                        >
                          <Checkbox
                            id={`dept-${dept.id}`}
                            checked={checked}
                            onCheckedChange={() => vm.handleAdditionalDepartmentToggle(dept.id)}
                          />
                          <Label
                            htmlFor={`dept-${dept.id}`}
                            className="cursor-pointer font-normal text-nx-ink"
                          >
                            {language === "ar"
                              ? dept.nameAr || dept.nameEn || dept.name
                              : dept.nameEn || dept.name || dept.nameAr}
                          </Label>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.jobPositionLabel")}
                </Label>
                <Select
                  value={vm.formData.jobDefinitionId}
                  onValueChange={(val) =>
                    vm.setFormData((prev) => ({ ...prev, jobDefinitionId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectPosition")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobDefinitions.map((j) => (
                      <SelectItem key={j.id} value={j.id}>
                        {j.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.jobGradeLabel")}
                </Label>
                <Select
                  value={vm.formData.jobGradeId}
                  onValueChange={(val) => vm.setFormData((prev) => ({ ...prev, jobGradeId: val }))}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectGrade")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobGrades.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.directManagerLabel")}
                </Label>
                <Select
                  value={vm.formData.directManagerId}
                  onValueChange={(val) =>
                    vm.setFormData((prev) => ({ ...prev, directManagerId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectManager")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.managers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.status")}
                </Label>
                <Select
                  value={vm.formData.status}
                  onValueChange={(val) => vm.setFormData((prev) => ({ ...prev, status: val }))}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.status")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Active">{t("staffMember.status.active")}</SelectItem>
                    {vm.formData.status === "PendingStart" && (
                      <SelectItem value="PendingStart">
                        {t("staffMember.status.pendingStart")}
                      </SelectItem>
                    )}
                    {vm.formData.status === "Probation" && (
                      <SelectItem value="Probation">
                        {t("staffMember.status.probation")}
                      </SelectItem>
                    )}
                    <SelectItem value="OnLeave">{t("staffMember.status.onLeave")}</SelectItem>
                    <SelectItem value="Inactive">{t("staffMember.status.inactive")}</SelectItem>
                    <SelectItem value="Terminated">{t("staffMember.status.terminated")}</SelectItem>
                    {vm.formData.status === "Ended" && (
                      <SelectItem value="Ended" disabled>
                        {t("staffMember.status.ended")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => vm.setIsEditOpen(false)}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi"
              >
                {t("staffMember.profile.cancel")}
              </Button>
              <Button type="submit" disabled={vm.isSaving} className="font-medium">
                {vm.isSaving
                  ? t("staffMember.profile.saving")
                  : t("staffMember.profile.saveChanges")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 6. Transfer Employee Modal */}
      <Dialog open={vm.isTransferOpen} onOpenChange={vm.setIsTransferOpen}>
        <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" />
              {t("staffMember.profile.transferModalTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <BranchDepartmentSelector
              branches={vm.branches}
              departments={vm.transferDepartments}
              branchId={vm.transferForm.newHomeBranchId}
              departmentId={vm.transferForm.newPrimaryDepartmentId}
              onBranchChange={(val) =>
                vm.setTransferForm((prev) => ({
                  ...prev,
                  newHomeBranchId: val,
                  newPrimaryDepartmentId: "",
                  newAdditionalDepartmentIds: [],
                }))
              }
              onDepartmentChange={(val) =>
                vm.setTransferForm((prev) => ({
                  ...prev,
                  newPrimaryDepartmentId: val,
                  newAdditionalDepartmentIds: !val
                    ? prev.newAdditionalDepartmentIds
                    : prev.newAdditionalDepartmentIds.filter((deptId) => deptId !== val),
                }))
              }
              language={language}
              branchLabel={t("staffMember.profile.targetHomeBranch")}
              departmentLabel={t("staffMember.profile.targetPrimaryDepartment")}
              selectBranchPlaceholder={t("staffMember.profile.selectDestinationBranch")}
              selectBranchFirstPlaceholder={t("staffMember.profile.selectBranchFirst")}
              loadingDepartmentsPlaceholder={t("staffMember.quickAdd.loadingDepartments")}
              selectDepartmentPlaceholder={t("staffMember.profile.selectPrimaryDepartment")}
              noneDepartmentLabel={t("staffMember.profile.noneUnassigned")}
              branchRequired
            />

            {vm.transferDepartments.length > 0 && (
              <div>
                <Label className="text-xs font-medium text-nx-ink-2 block mb-1">
                  {t("staffMember.profile.transferSupportingDepartments")}
                </Label>
                <div className="max-h-32 overflow-y-auto space-y-1.5 rounded-lg border border-nx-line p-2">
                  {vm.transferDepartments
                    .filter((d) => d.id !== vm.transferForm.newPrimaryDepartmentId)
                    .map((dept) => {
                      const checked = vm.transferForm.newAdditionalDepartmentIds.includes(dept.id);
                      return (
                        <div
                          key={dept.id}
                          className="flex items-center gap-2 text-xs text-nx-ink hover:bg-nx-raised p-1 rounded"
                        >
                          <Checkbox
                            id={`transfer-dept-${dept.id}`}
                            checked={checked}
                            onCheckedChange={() =>
                              vm.handleTransferAdditionalDepartmentToggle(dept.id)
                            }
                          />
                          <Label
                            htmlFor={`transfer-dept-${dept.id}`}
                            className="cursor-pointer font-normal text-nx-ink"
                          >
                            {language === "ar"
                              ? dept.nameAr || dept.nameEn || dept.name
                              : dept.nameEn || dept.name || dept.nameAr}
                          </Label>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label
                  htmlFor="transfer-effective-date"
                  className="text-xs font-medium text-nx-ink-2"
                >
                  {t("staffMember.profile.transferEffectiveDate")} *
                </Label>
                <div className="mt-1">
                  <DatePicker
                    id="transfer-effective-date"
                    value={vm.transferForm.effectiveDate}
                    onChange={(val) =>
                      vm.setTransferForm((prev) => ({ ...prev, effectiveDate: val }))
                    }
                    locale={getHrmsDateLocale(language)}
                    required
                    aria-label={t("staffMember.profile.transferEffectiveDate")}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="transfer-reason" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.reason")}
                </Label>
                <Input
                  id="transfer-reason"
                  dir="auto"
                  placeholder={t("staffMember.profile.transferReasonPlaceholder")}
                  value={vm.transferForm.reason}
                  onChange={(e) =>
                    vm.setTransferForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="transfer-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.transferNotes")}
              </Label>
              <Input
                id="transfer-notes"
                dir="auto"
                placeholder={t("staffMember.profile.transferNotesPlaceholder")}
                value={vm.transferForm.notes}
                onChange={(e) => vm.setTransferForm((prev) => ({ ...prev, notes: e.target.value }))}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsTransferOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.profile.cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction || !vm.transferForm.newHomeBranchId}
              onClick={vm.handleExecuteTransfer}
              className="font-medium"
            >
              {vm.isSubmittingAction
                ? t("staffMember.profile.transferProcessing")
                : t("staffMember.profile.confirmTransfer")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 7. Change Job / Role Modal */}
      <Dialog open={vm.isJobChangeOpen} onOpenChange={vm.setIsJobChangeOpen}>
        <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              {t("staffMember.profile.jobChangeModalTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="job-change-title" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.newJobTitle")}
              </Label>
              <Input
                id="job-change-title"
                dir="auto"
                placeholder={employee.jobTitle || t("staffMember.profile.jobTitle")}
                value={vm.jobChangeForm.newJobTitle}
                onChange={(e) =>
                  vm.setJobChangeForm((prev) => ({ ...prev, newJobTitle: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.jobDefinitionLabel")}
                </Label>
                <Select
                  value={vm.jobChangeForm.newJobDefinitionId}
                  onValueChange={(val) =>
                    vm.setJobChangeForm((prev) => ({ ...prev, newJobDefinitionId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectJobPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobDefinitions.length === 0 ? (
                      <div className="px-2 py-1.5 text-xs text-nx-ink-3">
                        {t("staffMember.profile.noJobPositionsAvailable")}
                      </div>
                    ) : (
                      vm.jobDefinitions.map((j) => (
                        <SelectItem key={j.id} value={j.id}>
                          {j.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.jobGradeLabel")}
                </Label>
                <Select
                  value={vm.jobChangeForm.newJobGradeId}
                  onValueChange={(val) =>
                    vm.setJobChangeForm((prev) => ({ ...prev, newJobGradeId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectGradePlaceholder")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobGrades.length === 0 ? (
                      <div className="px-2 py-1.5 text-xs text-nx-ink-3">
                        {t("staffMember.profile.noJobGradesAvailable")}
                      </div>
                    ) : (
                      vm.jobGrades.map((g) => (
                        <SelectItem key={g.id} value={g.id}>
                          {g.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2 py-1">
              <Checkbox
                id="is-promotion"
                checked={vm.jobChangeForm.isPromotion}
                onCheckedChange={(checked) =>
                  vm.setJobChangeForm((prev) => ({ ...prev, isPromotion: !!checked }))
                }
              />
              <Label
                htmlFor="is-promotion"
                className="text-xs font-medium text-nx-ink cursor-pointer"
              >
                {t("staffMember.profile.officialPromotionLabel")}
              </Label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="job-effective-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.transferEffectiveDate")} *
                </Label>
                <div className="mt-1">
                  <DatePicker
                    id="job-effective-date"
                    value={vm.jobChangeForm.effectiveDate}
                    onChange={(val) =>
                      vm.setJobChangeForm((prev) => ({ ...prev, effectiveDate: val }))
                    }
                    locale={getHrmsDateLocale(language)}
                    required
                    aria-label={t("staffMember.profile.transferEffectiveDate")}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="job-change-reason" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.reason")}
                </Label>
                <Input
                  id="job-change-reason"
                  dir="auto"
                  placeholder={t("staffMember.profile.jobChangeReasonPlaceholder")}
                  value={vm.jobChangeForm.reason}
                  onChange={(e) =>
                    vm.setJobChangeForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="job-change-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.notes")}
              </Label>
              <Input
                id="job-change-notes"
                dir="auto"
                placeholder={t("staffMember.profile.notesPlaceholder")}
                value={vm.jobChangeForm.notes}
                onChange={(e) =>
                  vm.setJobChangeForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsJobChangeOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.profile.cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction}
              onClick={vm.handleExecuteJobChange}
              className="font-medium"
            >
              {vm.isSubmittingAction
                ? t("staffMember.profile.processing")
                : t("staffMember.profile.updatePosition")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 8. Change Manager Modal */}
      <Dialog open={vm.isManagerChangeOpen} onOpenChange={vm.setIsManagerChangeOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" />
              {t("staffMember.profile.managerChangeModalTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.newDirectManagerLabel")}
              </Label>
              <Select
                value={vm.managerChangeForm.newDirectManagerId || NONE_MANAGER_VALUE}
                onValueChange={(val) =>
                  vm.setManagerChangeForm((prev) => ({
                    ...prev,
                    newDirectManagerId: val === NONE_MANAGER_VALUE ? "" : val,
                  }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.profile.selectManagerOrNone")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value={NONE_MANAGER_VALUE}>
                    {t("staffMember.profile.noneUnassigned")}
                  </SelectItem>
                  {vm.managers.length === 0 ? (
                    <div className="px-2 py-1.5 text-xs text-nx-ink-3">
                      {t("staffMember.profile.noManagersAvailable")}
                    </div>
                  ) : (
                    vm.managers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="mgr-effective-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.transferEffectiveDate")} *
                </Label>
                <div className="mt-1">
                  <DatePicker
                    id="mgr-effective-date"
                    value={vm.managerChangeForm.effectiveDate}
                    onChange={(val) =>
                      vm.setManagerChangeForm((prev) => ({ ...prev, effectiveDate: val }))
                    }
                    locale={getHrmsDateLocale(language)}
                    required
                    aria-label={t("staffMember.profile.transferEffectiveDate")}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="mgr-change-reason" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.reason")}
                </Label>
                <Input
                  id="mgr-change-reason"
                  dir="auto"
                  placeholder={t("staffMember.profile.managerChangeReasonPlaceholder")}
                  value={vm.managerChangeForm.reason}
                  onChange={(e) =>
                    vm.setManagerChangeForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="mgr-change-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.notes")}
              </Label>
              <Input
                id="mgr-change-notes"
                dir="auto"
                placeholder={t("staffMember.profile.notesPlaceholder")}
                value={vm.managerChangeForm.notes}
                onChange={(e) =>
                  vm.setManagerChangeForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsManagerChangeOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.profile.cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction}
              onClick={vm.handleExecuteManagerChange}
              className="font-medium"
            >
              {vm.isSubmittingAction
                ? t("staffMember.profile.processing")
                : t("staffMember.profile.assignManager")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 9. Evaluate Probation Modal */}
      <Dialog open={vm.isProbationOpen} onOpenChange={vm.setIsProbationOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              {t("staffMember.profile.probationModalTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.evaluationOutcomeLabel")} *
              </Label>
              <Select
                value={vm.probationForm.outcome}
                onValueChange={(val: "Passed" | "Extended" | "Failed") =>
                  vm.setProbationForm((prev) => ({ ...prev, outcome: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.profile.selectOutcomePlaceholder")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Passed">
                    {t("staffMember.profile.probationOutcomePassedOption")}
                  </SelectItem>
                  <SelectItem value="Extended">
                    {t("staffMember.profile.probationOutcomeExtendedOption")}
                  </SelectItem>
                  <SelectItem value="Failed">
                    {t("staffMember.profile.probationOutcomeFailedOption")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {vm.probationForm.outcome === "Extended" && (
              <div>
                <Label
                  htmlFor="probation-extended-date"
                  className="text-xs font-medium text-nx-ink-2"
                >
                  {t("staffMember.profile.newProbationEndDateLabel")} *
                </Label>
                <div className="mt-1">
                  <DatePicker
                    id="probation-extended-date"
                    value={vm.probationForm.newProbationEndDate}
                    onChange={(val) =>
                      vm.setProbationForm((prev) => ({
                        ...prev,
                        newProbationEndDate: val,
                      }))
                    }
                    locale={getHrmsDateLocale(language)}
                    required
                    aria-label={t("staffMember.profile.newProbationEndDateLabel")}
                  />
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="probation-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.probationNotesLabel")}
              </Label>
              <Input
                id="probation-notes"
                dir="auto"
                placeholder={t("staffMember.profile.probationNotesPlaceholder")}
                value={vm.probationForm.notes}
                onChange={(e) =>
                  vm.setProbationForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsProbationOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.profile.cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction}
              onClick={vm.handleExecuteProbation}
              className="font-medium"
            >
              {vm.isSubmittingAction
                ? t("staffMember.profile.processing")
                : t("staffMember.profile.saveEvaluation")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 10. Terminate Employment Modal */}
      <Dialog open={vm.isTerminateOpen} onOpenChange={vm.setIsTerminateOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-destructive flex items-center gap-2">
              <UserX className="h-5 w-5 text-destructive" />
              {t("staffMember.profile.terminateModalTitle")}
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="terminate-date" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.terminationDate")} *
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="terminate-date"
                  minDate={vm.employee?.hireDate ? vm.employee.hireDate.split("T")[0] : undefined}
                  value={vm.terminateForm.endDate}
                  onChange={(val) => vm.setTerminateForm((prev) => ({ ...prev, endDate: val }))}
                  locale={getHrmsDateLocale(language)}
                  required
                  aria-label={t("staffMember.profile.terminationDate")}
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.terminationReasonLabel")} *
              </Label>
              <Select
                value={vm.terminateForm.terminationReason}
                onValueChange={(val) =>
                  vm.setTerminateForm((prev) => ({ ...prev, terminationReason: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue
                    placeholder={t("staffMember.profile.selectTerminationReasonPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Resignation">
                    {t("staffMember.profile.terminationReasons.resignation")}
                  </SelectItem>
                  <SelectItem value="End of Contract">
                    {t("staffMember.profile.terminationReasons.endOfContract")}
                  </SelectItem>
                  <SelectItem value="Mutual Agreement">
                    {t("staffMember.profile.terminationReasons.mutualAgreement")}
                  </SelectItem>
                  <SelectItem value="Dismissal">
                    {t("staffMember.profile.terminationReasons.dismissal")}
                  </SelectItem>
                  <SelectItem value="Probation Failure">
                    {t("staffMember.profile.terminationReasons.probationFailure")}
                  </SelectItem>
                  <SelectItem value="Retirement">
                    {t("staffMember.profile.terminationReasons.retirement")}
                  </SelectItem>
                  <SelectItem value="Other">
                    {t("staffMember.profile.terminationReasons.other")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="terminate-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.terminationNotesLabel")}
              </Label>
              <Input
                id="terminate-notes"
                dir="auto"
                placeholder={t("staffMember.profile.terminationNotesPlaceholder")}
                value={vm.terminateForm.terminationNotes}
                onChange={(e) =>
                  vm.setTerminateForm((prev) => ({ ...prev, terminationNotes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsTerminateOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.profile.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={vm.isSubmittingAction || !vm.terminateForm.endDate}
              onClick={vm.handleExecuteTerminate}
              className="font-medium"
            >
              {vm.isSubmittingAction
                ? t("staffMember.profile.processing")
                : t("staffMember.profile.confirmTermination")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── CONTRACT ACTION DIALOGS ────────────────────────────── */}
    </>
  );
}
