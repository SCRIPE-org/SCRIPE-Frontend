"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Textarea } from "@core/ui/textarea";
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
import {
  CANDIDATE_SOURCES,
  type Candidate,
  type OptionItem,
  type SaveCandidateInput,
} from "../../domain/entities/Candidate";

interface CandidateFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  candidate: Candidate | null;
  branchOptions: OptionItem[];
  jobDefinitionOptions: OptionItem[];
  jobGradeOptions: OptionItem[];
  onLoadDepartments: (branchId: string) => Promise<OptionItem[]>;
  onSave: (input: SaveCandidateInput) => Promise<unknown>;
  isSubmitting?: boolean;
}

const NONE_VALUE = "__none__";

function isValidEmail(email: string): boolean {
  if (!email.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function toDateInputValue(iso?: string | null): string {
  if (!iso) return new Date().toISOString().split("T")[0];
  return iso.includes("T") ? iso.split("T")[0] : iso;
}

function CandidateFormInner({
  onClose,
  candidate,
  branchOptions,
  jobDefinitionOptions,
  jobGradeOptions,
  onLoadDepartments,
  onSave,
  isSubmitting,
}: Omit<CandidateFormDialogProps, "isOpen">) {
  const { t, language } = useI18n();
  const isEditing = Boolean(candidate);

  const [fullName, setFullName] = useState(candidate?.fullName ?? "");
  const [email, setEmail] = useState(candidate?.email ?? "");
  const [phone, setPhone] = useState(candidate?.phone ?? "");
  const [jobDefinitionId, setJobDefinitionId] = useState(
    candidate?.jobDefinitionId ?? ""
  );
  const [appliedJobTitle, setAppliedJobTitle] = useState(
    candidate?.appliedJobTitle ?? ""
  );
  const [jobGradeId, setJobGradeId] = useState(candidate?.jobGradeId ?? "");
  const [intendedBranchId, setIntendedBranchId] = useState(
    candidate?.intendedBranchId ?? ""
  );
  const [intendedDepartmentId, setIntendedDepartmentId] = useState(
    candidate?.intendedDepartmentId ?? ""
  );
  const [applicationDate, setApplicationDate] = useState(() =>
    toDateInputValue(candidate?.applicationDate)
  );
  const [source, setSource] = useState(candidate?.source ?? "Direct");
  const [notes, setNotes] = useState(candidate?.notes ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const branchDepartmentsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", "recruitment", "departments", intendedBranchId],
    queryFn: () => onLoadDepartments(intendedBranchId),
    enabled: Boolean(intendedBranchId),
    staleTime: 60 * 1000,
    retry: false,
  });

  const branchDepartments = branchDepartmentsQuery.data ?? [];
  const isLoadingDepartments = branchDepartmentsQuery.isLoading;

  const handleBranchChange = (nextBranchId: string) => {
    const resolved = nextBranchId === NONE_VALUE ? "" : nextBranchId;
    setIntendedBranchId(resolved);
    setIntendedDepartmentId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !applicationDate) {
      setErrorMessage(t("recruitment.form.requiredFields"));
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMessage(t("recruitment.form.invalidEmail"));
      return;
    }
    const phoneValidation = validateHrmsPhone(phone);
    if (!phoneValidation.isValid) {
      setErrorMessage(getValidationErrorText(phoneValidation, language));
      return;
    }

    setErrorMessage(null);
    try {
      await onSave({
        fullName: fullName.trim(),
        email: email.trim() || null,
        phone: phoneValidation.normalized ?? null,
        jobDefinitionId: jobDefinitionId || null,
        appliedJobTitle: appliedJobTitle.trim() || null,
        jobGradeId: jobGradeId || null,
        intendedBranchId: intendedBranchId || null,
        intendedDepartmentId: intendedDepartmentId || null,
        applicationDate: new Date(applicationDate).toISOString(),
        source: source || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to save candidate."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4">
        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.fullName")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t("recruitment.form.fullNamePlaceholder")}
              required
              dir="auto"
              maxLength={300}
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.email")}
            </Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("recruitment.form.emailPlaceholder")}
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-left"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.phone")}
            </Label>
            <PhoneInput
              defaultCountry="EG"
              value={phone}
              onChange={(val) => setPhone(val)}
              placeholder={t("recruitment.form.phonePlaceholder")}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.jobPosition")}
            </Label>
            <Select
              value={jobDefinitionId || NONE_VALUE}
              onValueChange={(val) =>
                setJobDefinitionId(val === NONE_VALUE ? "" : val)
              }
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("recruitment.form.selectJobPosition")} />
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
              {t("recruitment.form.appliedJobTitle")}
            </Label>
            <Input
              value={appliedJobTitle}
              onChange={(e) => setAppliedJobTitle(e.target.value)}
              placeholder={t("recruitment.form.appliedJobTitlePlaceholder")}
              dir="auto"
              maxLength={200}
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.jobGrade")}
            </Label>
            <Select
              value={jobGradeId || NONE_VALUE}
              onValueChange={(val) => setJobGradeId(val === NONE_VALUE ? "" : val)}
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("recruitment.form.selectJobGrade")} />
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

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.source")}
            </Label>
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("recruitment.form.selectSource")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                {CANDIDATE_SOURCES.map((src) => (
                  <SelectItem key={src} value={src}>
                    {t(`recruitment.source.${src}`, src)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.intendedBranch")}
            </Label>
            <Select
              value={intendedBranchId || NONE_VALUE}
              onValueChange={handleBranchChange}
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("recruitment.form.selectBranch")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value={NONE_VALUE}>{t("recruitment.noneOption")}</SelectItem>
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
              {t("recruitment.form.intendedDepartment")}
            </Label>
            <Select
              value={intendedBranchId ? intendedDepartmentId || NONE_VALUE : ""}
              onValueChange={(val) =>
                setIntendedDepartmentId(val === NONE_VALUE ? "" : val)
              }
              disabled={!intendedBranchId || isLoadingDepartments}
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue
                  placeholder={
                    !intendedBranchId
                      ? t("recruitment.form.branchFirstPlaceholder")
                      : isLoadingDepartments
                        ? t("recruitment.form.loadingDepartments")
                        : t("recruitment.form.selectDepartment")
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
            {branchDepartmentsQuery.isError && (
              <p className="text-xs text-destructive">
                {t("recruitment.form.departmentLoadError")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.applicationDate")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              type="date"
              value={applicationDate}
              onChange={(e) => setApplicationDate(e.target.value)}
              required
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-left"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.form.notes")}
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("recruitment.form.notesPlaceholder")}
              rows={3}
              dir="auto"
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
            ? t("recruitment.saving")
            : isEditing
              ? t("recruitment.saveButton")
              : t("recruitment.createButton")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CandidateFormDialog({
  isOpen,
  onClose,
  candidate,
  branchOptions,
  jobDefinitionOptions,
  jobGradeOptions,
  onLoadDepartments,
  onSave,
  isSubmitting = false,
}: CandidateFormDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(candidate);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 flex flex-col max-h-[90vh] sm:max-h-[85vh] border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle className="text-xl font-semibold text-nx-ink">
            {isEditing
              ? t("recruitment.form.editTitle")
              : t("recruitment.form.createTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm text-nx-ink-3">
            {isEditing
              ? t("recruitment.form.editDescription")
              : t("recruitment.form.createDescription")}
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <CandidateFormInner
            key={`${candidate?.id ?? "new-candidate"}-${candidate?.updatedAt ?? ""}-${candidate?.notes ?? ""}`}
            onClose={onClose}
            candidate={candidate}
            branchOptions={branchOptions}
            jobDefinitionOptions={jobDefinitionOptions}
            jobGradeOptions={jobGradeOptions}
            onLoadDepartments={onLoadDepartments}
            onSave={onSave}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
