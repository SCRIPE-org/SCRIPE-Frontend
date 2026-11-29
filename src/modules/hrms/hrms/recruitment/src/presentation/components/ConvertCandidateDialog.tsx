"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { PhoneInput } from "@core/ui/phone-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import {
  validateHrmsPhone,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";
import type {
  Candidate,
  CandidateConversionResult,
  ConvertCandidateInput,
  OptionItem,
} from "../../domain/entities/Candidate";

interface ConvertCandidateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  candidate: Candidate;
  branchOptions: OptionItem[];
  jobDefinitionOptions: OptionItem[];
  jobGradeOptions: OptionItem[];
  managerOptions: OptionItem[];
  onLoadDepartments: (branchId: string) => Promise<OptionItem[]>;
  conversionSuccess: CandidateConversionResult | null;
  onConvert: (input: ConvertCandidateInput) => Promise<CandidateConversionResult>;
  onNavigateToEmployee: (staffMemberId: string) => void;
  isSubmitting?: boolean;
}

const NONE_VALUE = "__none__";

export function isFutureHireDate(hireDateStr: string): boolean {
  if (!hireDateStr) return false;
  const now = new Date();
  const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return hireDateStr > todayLocal;
}

function ConvertCandidateFormInner({
  onClose,
  candidate,
  branchOptions,
  jobDefinitionOptions,
  jobGradeOptions,
  managerOptions,
  onLoadDepartments,
  conversionSuccess,
  onConvert,
  onNavigateToEmployee,
  isSubmitting,
}: Omit<ConvertCandidateDialogProps, "isOpen">) {
  const { t, language } = useI18n();

  const [fullName, setFullName] = useState(candidate.fullName);
  const [email, setEmail] = useState(candidate.email);
  const [phone, setPhone] = useState(candidate.phone);
  const [hireDate, setHireDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [homeBranchId, setHomeBranchId] = useState(
    candidate.intendedBranchId ?? ""
  );
  const [primaryDepartmentId, setPrimaryDepartmentId] = useState(
    candidate.intendedDepartmentId ?? ""
  );
  const [jobDefinitionId, setJobDefinitionId] = useState(
    candidate.jobDefinitionId ?? ""
  );
  const [jobGradeId, setJobGradeId] = useState(candidate.jobGradeId ?? "");
  const [jobTitle, setJobTitle] = useState(
    candidate.appliedJobTitle ?? candidate.jobDefinitionTitle ?? ""
  );
  const [directManagerId, setDirectManagerId] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const branchDepartmentsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", "convert", "departments", homeBranchId],
    queryFn: () => onLoadDepartments(homeBranchId),
    enabled: Boolean(homeBranchId) && !conversionSuccess,
    staleTime: 60 * 1000,
    retry: false,
  });

  const branchDepartments = branchDepartmentsQuery.data ?? [];
  const isLoadingDepartments = branchDepartmentsQuery.isLoading;
  const futureHire = isFutureHireDate(hireDate);

  const handleBranchChange = (nextBranchId: string) => {
    setHomeBranchId(nextBranchId);
    setPrimaryDepartmentId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !hireDate || !homeBranchId) {
      setErrorMessage(t("recruitment.profile.convert.requiredFields"));
      return;
    }

    const phoneValidation = validateHrmsPhone(phone);
    if (!phoneValidation.isValid) {
      setErrorMessage(getValidationErrorText(phoneValidation, language));
      return;
    }

    setErrorMessage(null);
    try {
      await onConvert({
        fullName: fullName.trim(),
        email: email.trim() || null,
        phone: phoneValidation.normalized ?? null,
        hireDate: new Date(hireDate).toISOString(),
        homeBranchId,
        primaryDepartmentId: primaryDepartmentId || null,
        additionalDepartmentIds: [],
        jobDefinitionId: jobDefinitionId || null,
        jobGradeId: jobGradeId || null,
        directManagerId: directManagerId || null,
        jobTitle: jobTitle.trim() || null,
      });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to convert candidate."
      );
    }
  };

  if (conversionSuccess) {
    return (
      <div className="px-6 py-6 space-y-6">
        <div className="rounded-xl border border-success/20 bg-success/10 p-5 flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-success shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-nx-ink">
              {t("recruitment.profile.convert.successTitle")}
            </p>
            <p className="text-sm text-nx-ink-2">
              {t("recruitment.profile.convert.successDesc", {
                name: fullName || candidate.fullName,
                code: conversionSuccess.employeeCode,
                status:
                  language === "ar"
                    ? conversionSuccess.lifecycleStatus === "PendingStart"
                      ? "بانتظار المباشرة"
                      : conversionSuccess.lifecycleStatus === "Active"
                        ? "نشط"
                        : conversionSuccess.lifecycleStatus
                    : conversionSuccess.lifecycleStatus,
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="border-nx-line text-nx-ink hover:border-nx-line-hi"
          >
            {t("recruitment.profile.convert.stayHere")}
          </Button>
          <Button
            type="button"
            onClick={() => onNavigateToEmployee(conversionSuccess.staffMemberId)}
            className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
          >
            {t("recruitment.profile.convert.goToEmployee")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4">
        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        {futureHire && (
          <div className="rounded-lg border border-info/20 bg-info/10 p-3 flex items-start gap-2.5 text-sm text-info">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              {t("recruitment.profile.convert.pendingStartNotice", {
                date: hireDate,
              })}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.fullName")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              dir="auto"
              maxLength={300}
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.email")}
            </Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-left"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.phone")}
            </Label>
            <PhoneInput
              defaultCountry="EG"
              value={phone}
              onChange={(val) => setPhone(val)}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.hireDate")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              type="date"
              value={hireDate}
              onChange={(e) => setHireDate(e.target.value)}
              required
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-left"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.homeBranch")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Select value={homeBranchId} onValueChange={handleBranchChange} required>
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue
                  placeholder={t("recruitment.profile.convert.selectBranch")}
                />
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

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.primaryDepartment")}
            </Label>
            <Select
              value={homeBranchId ? primaryDepartmentId || NONE_VALUE : ""}
              onValueChange={(val) =>
                setPrimaryDepartmentId(val === NONE_VALUE ? "" : val)
              }
              disabled={!homeBranchId || isLoadingDepartments}
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue
                  placeholder={
                    !homeBranchId
                      ? t("recruitment.form.branchFirstPlaceholder")
                      : isLoadingDepartments
                        ? t("recruitment.form.loadingDepartments")
                        : t("recruitment.profile.convert.selectDepartment")
                  }
                />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value={NONE_VALUE}>{t("recruitment.noneOption")}</SelectItem>
                {branchDepartments.length === 0 && !isLoadingDepartments && (
                  <SelectItem value="__empty__" disabled>
                    {t("recruitment.form.noDepartmentsFound")}
                  </SelectItem>
                )}
                {branchDepartments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {language === "ar"
                      ? d.nameAr || d.nameEn || d.name
                      : d.nameEn || d.name || d.nameAr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.directManager")}
            </Label>
            <Select
              value={directManagerId || NONE_VALUE}
              onValueChange={(val) =>
                setDirectManagerId(val === NONE_VALUE ? "" : val)
              }
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue
                  placeholder={t("recruitment.profile.convert.selectManager")}
                />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value={NONE_VALUE}>{t("recruitment.noneOption")}</SelectItem>
                {managerOptions.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} {m.code ? `(${m.code})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.jobPosition")}
            </Label>
            <Select
              value={jobDefinitionId || NONE_VALUE}
              onValueChange={(val) =>
                setJobDefinitionId(val === NONE_VALUE ? "" : val)
              }
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue
                  placeholder={t("recruitment.profile.convert.selectPosition")}
                />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value={NONE_VALUE}>{t("recruitment.noneOption")}</SelectItem>
                {jobDefinitionOptions.map((j) => (
                  <SelectItem key={j.id} value={j.id}>
                    {j.name} {j.code ? `(${j.code})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.jobGrade")}
            </Label>
            <Select
              value={jobGradeId || NONE_VALUE}
              onValueChange={(val) =>
                setJobGradeId(val === NONE_VALUE ? "" : val)
              }
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue
                  placeholder={t("recruitment.profile.convert.selectGrade")}
                />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value={NONE_VALUE}>{t("recruitment.noneOption")}</SelectItem>
                {jobGradeOptions.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name} {g.code ? `(${g.code})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.convert.jobTitle")}
            </Label>
            <Input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder={t("recruitment.profile.convert.jobTitlePlaceholder")}
              dir="auto"
              maxLength={200}
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
            />
          </div>
        </div>
      </div>

      <DialogFooter className="border-t border-nx-line px-6 py-4 flex justify-end gap-2 shrink-0 bg-nx-surface">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="border-nx-line text-nx-ink hover:border-nx-line-hi"
        >
          {t("recruitment.cancelButton")}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
        >
          {isSubmitting
            ? t("recruitment.profile.convert.converting")
            : t("recruitment.profile.convert.submit")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ConvertCandidateDialog({
  isOpen,
  onClose,
  candidate,
  branchOptions,
  jobDefinitionOptions,
  jobGradeOptions,
  managerOptions,
  onLoadDepartments,
  conversionSuccess,
  onConvert,
  onNavigateToEmployee,
  isSubmitting = false,
}: ConvertCandidateDialogProps) {
  const { t } = useI18n();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 flex flex-col max-h-[90vh] sm:max-h-[85vh] border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle className="text-xl font-semibold text-nx-ink">
            {conversionSuccess
              ? t("recruitment.profile.convert.successTitle")
              : t("recruitment.profile.convert.title")}
          </DialogTitle>
          <DialogDescription className="text-sm text-nx-ink-3">
            {conversionSuccess
              ? t("recruitment.profile.convert.successDesc", {
                  name: candidate.fullName,
                  code: conversionSuccess.employeeCode,
                  status: conversionSuccess.lifecycleStatus,
                })
              : t("recruitment.profile.convert.description")}
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <ConvertCandidateFormInner
            key={candidate.id}
            onClose={onClose}
            candidate={candidate}
            branchOptions={branchOptions}
            jobDefinitionOptions={jobDefinitionOptions}
            jobGradeOptions={jobGradeOptions}
            managerOptions={managerOptions}
            onLoadDepartments={onLoadDepartments}
            conversionSuccess={conversionSuccess}
            onConvert={onConvert}
            onNavigateToEmployee={onNavigateToEmployee}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
