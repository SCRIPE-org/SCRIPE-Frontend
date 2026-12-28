"use client";

import React, { useState } from "react";
import Link from "@core/routing/link";
import { useRouter } from "@core/routing/navigation";
import { useQuery } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { DatePicker } from "@core/ui/date-picker";
import { formatDateLocal } from "@core/ui/calendar-dates";
import { fromDateInputValue } from "@core/common/utils";
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Switch } from "@core/ui/switch";
import { BranchDepartmentSelector } from "@core/ui/forms/branch-department-selector";
import { useI18n } from "@core/providers/i18n-provider";
import type { OptionItem } from "../../domain/interfaces/IStaffMemberService";
import { getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import {
  validateHrmsPhone,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";

interface QuickAddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchOptions: OptionItem[];
  departmentOptions?: OptionItem[];
  jobDefinitionOptions: OptionItem[];
  jobGradeOptions: OptionItem[];
  managerOptions: OptionItem[];
  canViewDepartments?: boolean;
  onLoadDepartments?: (branchId: string) => Promise<OptionItem[]>;
  onCreateEmployee?: (payload: Record<string, unknown>) => Promise<string>;
}

const NONE_DEPARTMENT_VALUE = "__none__";

export function QuickAddEmployeeModal({
  isOpen,
  onClose,
  branchOptions,
  departmentOptions,
  jobDefinitionOptions,
  jobGradeOptions,
  managerOptions,
  canViewDepartments = false,
  onLoadDepartments,
  onCreateEmployee,
}: QuickAddEmployeeModalProps) {
  const router = useRouter();
  const { t, language } = useI18n();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [homeBranchId, setHomeBranchId] = useState("");
  const [primaryDepartmentId, setPrimaryDepartmentId] = useState("");
  const [jobDefinitionId, setJobDefinitionId] = useState("");
  const [jobGradeId, setJobGradeId] = useState("");
  const [directManagerId, setDirectManagerId] = useState("");
  const [hireDate, setHireDate] = useState(() => formatDateLocal(new Date()));
  const [isActive, setIsActive] = useState(true);
  const [showContracting, setShowContracting] = useState(false);
  const [workerCategory, setWorkerCategory] = useState("0");
  const [tradeSpecialty, setTradeSpecialty] = useState("");
  const [subcontractorName, setSubcontractorName] = useState("");
  const [subcontractReference, setSubcontractReference] = useState("");
  const [isSubjectToSocialInsurance, setIsSubjectToSocialInsurance] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    setFullName("");
    setEmail("");
    setPhone("");
    setHomeBranchId("");
    setPrimaryDepartmentId("");
    setJobDefinitionId("");
    setJobGradeId("");
    setDirectManagerId("");
    setHireDate(formatDateLocal(new Date()));
    setIsActive(true);
    setShowContracting(false);
    setWorkerCategory("0");
    setTradeSpecialty("");
    setSubcontractorName("");
    setSubcontractReference("");
    setIsSubjectToSocialInsurance(true);
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [isOpen]);

  const tenantScope = useCurrentTenantId() ?? "platform";
  const branchDepartmentsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "quick-add", "departments", homeBranchId],
    queryFn: () =>
      onLoadDepartments
        ? onLoadDepartments(homeBranchId)
        : Promise.resolve(departmentOptions ?? []),
    enabled: isOpen && Boolean(homeBranchId),
    staleTime: 60 * 1000,
    retry: false,
  });

  const branchDepartments = branchDepartmentsQuery.data ?? [];
  const isLoadingDepartments = branchDepartmentsQuery.isLoading;
  const departmentLoadError = branchDepartmentsQuery.isError
    ? branchDepartmentsQuery.error instanceof Error && branchDepartmentsQuery.error.message
      ? branchDepartmentsQuery.error.message
      : t("staffMember.quickAdd.departmentLoadError")
    : null;

  const handleBranchChange = (nextBranchId: string) => {
    setHomeBranchId(nextBranchId);
    setPrimaryDepartmentId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !homeBranchId || !hireDate) {
      setErrorMessage(t("staffMember.quickAdd.requiredFields"));
      return;
    }

    const phoneValidation = validateHrmsPhone(phone.trim() || null);
    if (!phoneValidation.isValid) {
      setErrorMessage(getValidationErrorText(phoneValidation, language));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload: Record<string, unknown> = {
        fullName: fullName.trim(),
        email: email.trim() || null,
        phone: phoneValidation.normalized ?? null,
        homeBranchId,
        primaryDepartmentId: primaryDepartmentId || null,
        jobDefinitionId: jobDefinitionId || null,
        jobGradeId: jobGradeId || null,
        directManagerId: directManagerId || null,
        hireDate: fromDateInputValue(hireDate),
        isActive,
        workerCategory: Number(workerCategory),
        tradeSpecialty: tradeSpecialty.trim() || null,
        subcontractorName: workerCategory === "2" ? subcontractorName.trim() || null : null,
        subcontractReference: workerCategory === "2" ? subcontractReference.trim() || null : null,
        isSubjectToSocialInsurance,
      };

      if (!onCreateEmployee) {
        throw new Error(t("staffMember.quickAdd.createError"));
      }

      const newId = await onCreateEmployee(payload);

      onClose();
      router.push(`/hrms/employees/${newId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("staffMember.quickAdd.createError");
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 flex flex-col max-h-[90vh] sm:max-h-[85vh] border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle className="text-xl font-semibold text-nx-ink">
            {t("staffMember.quickAdd.title")}
          </DialogTitle>
          <DialogDescription className="text-sm text-nx-ink-3">
            {t("staffMember.quickAdd.description")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4">
            {errorMessage && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Legal Name */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.quickAdd.fullName")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t("staffMember.quickAdd.fullNamePlaceholder")}
                  required
                  dir="auto"
                  maxLength={300}
                  className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
                />
              </div>

              {/* Work Email */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.quickAdd.workEmail")}
                </Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("staffMember.quickAdd.workEmailPlaceholder")}
                  dir="ltr"
                  className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-start"
                />
              </div>

              {/* Phone Number */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.quickAdd.phone")}
                </Label>
                <PhoneInput
                  defaultCountry="EG"
                  value={phone}
                  onChange={(val) => setPhone(val)}
                  placeholder={t("staffMember.quickAdd.phonePlaceholder")}
                />
              </div>

              {/* Home Branch & Primary Department */}
              <BranchDepartmentSelector
                branches={branchOptions}
                departments={branchDepartments}
                branchId={homeBranchId}
                departmentId={primaryDepartmentId}
                onBranchChange={handleBranchChange}
                onDepartmentChange={setPrimaryDepartmentId}
                language={language}
                isLoadingDepartments={isLoadingDepartments}
                branchLabel={t("staffMember.quickAdd.homeBranch")}
                departmentLabel={t("staffMember.quickAdd.primaryDepartment")}
                selectBranchPlaceholder={t("staffMember.quickAdd.selectBranch")}
                selectBranchFirstPlaceholder={t("staffMember.quickAdd.selectBranchFirst")}
                loadingDepartmentsPlaceholder={t("staffMember.quickAdd.loadingDepartments")}
                selectDepartmentPlaceholder={t("staffMember.quickAdd.selectDepartment")}
                noneDepartmentLabel={t("staffMember.quickAdd.noneUnassigned")}
                branchRequired
                noneValue={NONE_DEPARTMENT_VALUE}
                departmentFooter={
                  <>
                    {departmentLoadError && (
                      <p className="text-[11px] text-warning">{departmentLoadError}</p>
                    )}
                    {homeBranchId &&
                      !isLoadingDepartments &&
                      !departmentLoadError &&
                      branchDepartments.length === 0 && (
                        <p className="text-[11px] text-nx-ink-3">
                          {t("staffMember.quickAdd.noDepartmentsForBranch")}{" "}
                          {canViewDepartments && (
                            <Link
                              href="/organization/departments"
                              onClick={onClose}
                              className="text-primary underline hover:opacity-80"
                            >
                              {t("staffMember.quickAdd.manageDepartmentsLink")}
                            </Link>
                          )}
                        </p>
                      )}
                  </>
                }
              />

              {/* Job Position */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.quickAdd.jobPosition")}
                </Label>
                <Select value={jobDefinitionId} onValueChange={setJobDefinitionId}>
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.quickAdd.selectPosition")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {jobDefinitionOptions.map((j) => (
                      <SelectItem key={j.id} value={j.id}>
                        {j.name} {j.code ? `(${j.code})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Job Grade */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.quickAdd.jobGrade")}
                </Label>
                <Select value={jobGradeId} onValueChange={setJobGradeId}>
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.quickAdd.selectGrade")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {jobGradeOptions.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name} {g.code ? `(${g.code})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Direct Manager */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.quickAdd.directManager")}
                </Label>
                <Select value={directManagerId} onValueChange={setDirectManagerId}>
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.quickAdd.selectManager")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {managerOptions.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name} {m.extra ? `— ${m.extra}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Hire Date */}
              <div className="space-y-1.5">
                <Label htmlFor="quick-add-hire-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.quickAdd.hireDate")} <span className="text-destructive">*</span>
                </Label>
                <DatePicker
                  id="quick-add-hire-date"
                  value={hireDate}
                  onChange={setHireDate}
                  locale={getHrmsDateLocale(language)}
                  required
                  aria-label={t("staffMember.quickAdd.hireDate")}
                />
              </div>

              {/* Active Switch */}
              <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-nx-line p-3">
                <div>
                  <p className="text-sm font-medium text-nx-ink">
                    {t("staffMember.quickAdd.activeStatus")}
                  </p>
                  <p className="text-xs text-nx-ink-3">
                    {t("staffMember.quickAdd.activeStatusDesc")}
                  </p>
                </div>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>

              {/* Optional Collapsible Contracting Classification */}
              <div className="sm:col-span-2 rounded-lg border border-nx-line">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowContracting((v) => !v)}
                  className="flex h-auto w-full items-center justify-between rounded-lg px-3 py-2.5 text-start text-xs font-medium text-nx-ink hover:bg-nx-raised"
                >
                  <span>{t("staffMember.quickAdd.contractingSection")}</span>
                  <span className="text-nx-ink-3">{showContracting ? "−" : "+"}</span>
                </Button>
                {showContracting && (
                  <div className="grid grid-cols-1 gap-3 border-t border-nx-line p-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-nx-ink-2">
                        {t("staffMember.quickAdd.workerCategory")}
                      </Label>
                      <Select value={workerCategory} onValueChange={setWorkerCategory}>
                        <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                          <SelectItem value="0">
                            {t("staffMember.quickAdd.workerCategories.regular")}
                          </SelectItem>
                          <SelectItem value="1">
                            {t("staffMember.quickAdd.workerCategories.dailyWage")}
                          </SelectItem>
                          <SelectItem value="2">
                            {t("staffMember.quickAdd.workerCategories.contractor")}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-nx-ink-2">
                        {t("staffMember.quickAdd.tradeSpecialty")}
                      </Label>
                      <Input
                        value={tradeSpecialty}
                        onChange={(e) => setTradeSpecialty(e.target.value)}
                        placeholder={t("staffMember.quickAdd.tradeSpecialtyPlaceholder")}
                        dir="auto"
                        maxLength={120}
                        className="border-nx-line bg-nx-surface text-nx-ink"
                      />
                    </div>
                    {workerCategory === "2" && (
                      <>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-nx-ink-2">
                            {t("staffMember.quickAdd.subcontractorName")}
                          </Label>
                          <Input
                            value={subcontractorName}
                            onChange={(e) => setSubcontractorName(e.target.value)}
                            placeholder={t("staffMember.quickAdd.subcontractorNamePlaceholder")}
                            dir="auto"
                            maxLength={150}
                            className="border-nx-line bg-nx-surface text-nx-ink"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-nx-ink-2">
                            {t("staffMember.quickAdd.subcontractReference")}
                          </Label>
                          <Input
                            value={subcontractReference}
                            onChange={(e) => setSubcontractReference(e.target.value)}
                            placeholder={t("staffMember.quickAdd.subcontractReferencePlaceholder")}
                            dir="ltr"
                            maxLength={80}
                            className="border-nx-line bg-nx-surface text-nx-ink"
                          />
                        </div>
                      </>
                    )}
                    <div className="sm:col-span-2 flex items-center justify-between rounded border border-nx-line px-3 py-2">
                      <span className="text-xs text-nx-ink">
                        {t("staffMember.quickAdd.subjectToSocialInsurance")}
                      </span>
                      <Switch
                        checked={isSubjectToSocialInsurance}
                        onCheckedChange={setIsSubjectToSocialInsurance}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-nx-line bg-nx-surface shrink-0 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="border-nx-line hover:bg-nx-raised"
            >
              {t("staffMember.quickAdd.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting} className="font-medium">
              {isSubmitting
                ? t("staffMember.quickAdd.submitting")
                : t("staffMember.quickAdd.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
