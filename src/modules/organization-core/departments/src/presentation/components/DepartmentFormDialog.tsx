"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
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
import { Textarea } from "@core/ui/textarea";
import { Switch } from "@core/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { Department } from "../../domain/entities/Department";
import type { DepartmentBranchOption } from "../../domain/interfaces/IDepartmentRepository";
import type {
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
} from "../../domain/interfaces/IDepartmentService";

interface DepartmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department: Department | null;
  branches: DepartmentBranchOption[];
  parentOptions: Department[];
  isSubmitting: boolean;
  serverError: string | null;
  onClearError: () => void;
  onSubmit: (payload: CreateDepartmentPayload | UpdateDepartmentPayload) => Promise<unknown>;
}

const NONE_PARENT_VALUE = "__none__";

function DepartmentFormBody({
  department,
  branches,
  parentOptions,
  isSubmitting,
  serverError,
  onClearError,
  onCancel,
  onSubmit,
}: Omit<DepartmentFormDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const { t, language } = useI18n();
  const isEdit = Boolean(department);

  const [code, setCode] = useState(() => department?.code || "");
  const [nameEn, setNameEn] = useState(() => department?.nameEn || department?.name || "");
  const [nameAr, setNameAr] = useState(() => department?.nameAr || "");
  const [branchId, setBranchId] = useState(() => department?.branchId || "");
  const [parentDepartmentId, setParentDepartmentId] = useState(
    () => department?.parentDepartmentId || ""
  );
  const [description, setDescription] = useState(() => department?.description || "");
  const [isActive, setIsActive] = useState(() => (department ? department.isActive : true));
  const [validationError, setValidationError] = useState<string | null>(null);

  const availableParents = parentOptions.filter((opt) => {
    if (department && opt.id === department.id) return false;
    if (branchId && opt.branchId && opt.branchId !== branchId) return false;
    return true;
  });

  const handleBranchChange = (nextBranchId: string) => {
    setBranchId(nextBranchId);
    if (parentDepartmentId) {
      const currentParent = parentOptions.find((p) => p.id === parentDepartmentId);
      if (currentParent && currentParent.branchId && currentParent.branchId !== nextBranchId) {
        setParentDepartmentId("");
      }
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();

    const trimmedCode = code.trim();
    const trimmedNameEn = nameEn.trim();
    const trimmedNameAr = nameAr.trim();
    const trimmedDesc = description.trim();

    if (!trimmedCode) {
      setValidationError(t("departments.validation.codeRequired"));
      return;
    }
    if (trimmedCode.length > 50) {
      setValidationError(t("departments.validation.codeMaxLength"));
      return;
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(trimmedCode)) {
      setValidationError(t("departments.validation.codeInvalid"));
      return;
    }
    if (!trimmedNameEn) {
      setValidationError(t("departments.validation.nameEnRequired"));
      return;
    }
    if (!trimmedNameAr) {
      setValidationError(t("departments.validation.nameArRequired"));
      return;
    }
    if (trimmedNameEn.length > 200 || trimmedNameAr.length > 200) {
      setValidationError(t("departments.validation.nameMaxLength"));
      return;
    }
    if (trimmedDesc.length > 500) {
      setValidationError(t("departments.validation.descriptionMaxLength"));
      return;
    }
    if (!branchId) {
      setValidationError(t("departments.validation.branchRequired"));
      return;
    }

    setValidationError(null);

    try {
      await onSubmit({
        code: trimmedCode,
        nameEn: trimmedNameEn,
        nameAr: trimmedNameAr,
        name: trimmedNameEn,
        branchId,
        parentDepartmentId: parentDepartmentId || null,
        description: description.trim() || null,
        isActive,
      });
    } catch {
      // Server errors are surfaced via serverError prop from the ViewModel mutation
    }
  };

  const displayedError = validationError || serverError;

  return (
    <form onSubmit={handleFormSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4">
        {displayedError && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{displayedError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Code */}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="dept-code" className="text-xs font-medium text-nx-ink-2">
              {t("departments.fields.code")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dept-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t("departments.placeholders.code")}
              maxLength={50}
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink font-mono text-left"
            />
          </div>

          {/* English Name */}
          <div className="space-y-1.5">
            <Label htmlFor="dept-name-en" className="text-xs font-medium text-nx-ink-2">
              {t("departments.fields.nameEn")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dept-name-en"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder={t("departments.placeholders.nameEn")}
              maxLength={200}
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink text-left"
            />
          </div>

          {/* Arabic Name */}
          <div className="space-y-1.5">
            <Label htmlFor="dept-name-ar" className="text-xs font-medium text-nx-ink-2">
              {t("departments.fields.nameAr")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dept-name-ar"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder={t("departments.placeholders.nameAr")}
              maxLength={200}
              dir="rtl"
              className="border-nx-line bg-nx-surface text-nx-ink text-right"
            />
          </div>

          {/* Branch */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("departments.fields.branch")} <span className="text-destructive">*</span>
            </Label>
            <Select value={branchId} onValueChange={handleBranchChange}>
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("departments.placeholders.selectBranch")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                {branches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {language === "ar" ? b.nameAr || b.nameEn || b.name : b.nameEn || b.name}
                    {b.code ? ` (${b.code})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {branches.length === 0 && (
              <p className="text-[11px] text-nx-ink-3">{t("departments.noBranchesHint")}</p>
            )}
          </div>

          {/* Parent Department */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("departments.fields.parentDepartment")}
            </Label>
            <Select
              value={parentDepartmentId || NONE_PARENT_VALUE}
              onValueChange={(val) =>
                setParentDepartmentId(val === NONE_PARENT_VALUE ? "" : val)
              }
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("departments.placeholders.selectParent")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value={NONE_PARENT_VALUE}>{t("departments.noParent")}</SelectItem>
                {availableParents.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.displayName(language)} {p.code ? `(${p.code})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="dept-description" className="text-xs font-medium text-nx-ink-2">
              {t("departments.fields.description")}
            </Label>
            <Textarea
              id="dept-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("departments.placeholders.description")}
              maxLength={500}
              dir="auto"
              className="border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          {/* Active Switch */}
          <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-nx-line bg-nx-raised/40 p-3">
            <div className="space-y-0.5 pe-3">
              <Label htmlFor="dept-active" className="text-sm font-medium text-nx-ink">
                {t("departments.fields.isActive")}
              </Label>
              <p className="text-xs text-nx-ink-3">
                {t("departments.descriptions.isActive")}
              </p>
            </div>
            <Switch
              id="dept-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>
        </div>
      </div>

      <DialogFooter className="px-6 py-4 border-t border-nx-line bg-nx-surface shrink-0 flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
          className="border-nx-line text-nx-ink hover:bg-nx-raised"
        >
          {t("departments.cancel")}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90"
        >
          {isSubmitting
            ? t("departments.saving")
            : isEdit
            ? t("departments.save")
            : t("departments.create")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DepartmentFormDialog({
  open,
  onOpenChange,
  department,
  branches,
  parentOptions,
  isSubmitting,
  serverError,
  onClearError,
  onSubmit,
}: DepartmentFormDialogProps) {
  const { t } = useI18n();
  const isEdit = Boolean(department);
  const formKey = `${open ? "open" : "closed"}-${department?.id ?? "new"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 flex flex-col max-h-[90vh] border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle className="text-lg font-bold text-nx-ink">
            {isEdit ? t("departments.editTitle") : t("departments.createTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm text-nx-ink-3">
            {t("departments.descriptions.formSubtitle")}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <DepartmentFormBody
            key={formKey}
            department={department}
            branches={branches}
            parentOptions={parentOptions}
            isSubmitting={isSubmitting}
            serverError={serverError}
            onClearError={onClearError}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
