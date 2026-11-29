"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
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
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { Switch } from "@core/ui/switch";
import { useI18n } from "@core/providers/i18n-provider";
import type { OptionItem } from "../../domain/interfaces/IStaffMemberService";
import { validateHrmsPhone, getValidationErrorText } from "../../../../shared/validation/egyptValidation";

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
  const [hireDate, setHireDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [isActive, setIsActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const branchDepartmentsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", "quick-add", "departments", homeBranchId],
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
        hireDate: new Date(hireDate).toISOString(),
        isActive,
      };

      if (!onCreateEmployee) {
        throw new Error("Employee creation handler is unavailable.");
      }

      const newId = await onCreateEmployee(payload);

      onClose();
      router.push(`/hrms/employees/${newId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to create employee profile. Please check requirements.";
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
                {t("staffMember.quickAdd.fullName")}{" "}
                <span className="text-destructive">*</span>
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
                className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-left"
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

            {/* Home Branch */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.quickAdd.homeBranch")}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Select value={homeBranchId} onValueChange={handleBranchChange} required>
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.quickAdd.selectBranch")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  {branchOptions.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} {b.code ? `(${b.code})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Primary Department */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.quickAdd.primaryDepartment")}
              </Label>
              <Select
                value={homeBranchId ? primaryDepartmentId || NONE_DEPARTMENT_VALUE : ""}
                onValueChange={(val) =>
                  setPrimaryDepartmentId(val === NONE_DEPARTMENT_VALUE ? "" : val)
                }
                disabled={!homeBranchId || isLoadingDepartments}
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue
                    placeholder={
                      !homeBranchId
                        ? t("staffMember.quickAdd.selectBranchFirst")
                        : isLoadingDepartments
                        ? t("staffMember.quickAdd.loadingDepartments")
                        : t("staffMember.quickAdd.selectDepartment")
                    }
                  />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value={NONE_DEPARTMENT_VALUE}>
                    {t("staffMember.quickAdd.noneUnassigned")}
                  </SelectItem>
                  {branchDepartments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {language === "ar"
                        ? d.nameAr || d.nameEn || d.name
                        : d.nameEn || d.name || d.nameAr}
                      {d.code ? ` (${d.code})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            </div>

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
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.quickAdd.hireDate")}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                type="date"
                value={hireDate}
                onChange={(e) => setHireDate(e.target.value)}
                required
                className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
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
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90"
            >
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
