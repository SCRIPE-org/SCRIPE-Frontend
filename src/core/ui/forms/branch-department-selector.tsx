"use client";

import * as React from "react";
import { Label } from "@core/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";

export interface BranchOptionItem {
  id: string;
  name: string;
  code?: string | null;
}

export interface DepartmentOptionItem {
  id: string;
  name?: string;
  nameEn?: string | null;
  nameAr?: string | null;
  code?: string | null;
}

export interface BranchDepartmentSelectorProps {
  branches: readonly BranchOptionItem[];
  departments: readonly DepartmentOptionItem[];
  branchId: string;
  departmentId: string;
  onBranchChange: (branchId: string) => void;
  onDepartmentChange: (departmentId: string) => void;
  language?: string;
  isLoadingDepartments?: boolean;
  branchLabel: string;
  departmentLabel: string;
  selectBranchPlaceholder: string;
  selectBranchFirstPlaceholder: string;
  loadingDepartmentsPlaceholder: string;
  selectDepartmentPlaceholder: string;
  noneDepartmentLabel: string;
  noneBranchLabel?: string;
  emptyDepartmentsLabel?: string;
  departmentFooter?: React.ReactNode;
  branchRequired?: boolean;
  disabled?: boolean;
  noneValue?: string;
}

/**
 * Reusable cascading Branch -> Department selector with RTL-safe layout and bilingual department names.
 */
export function BranchDepartmentSelector({
  branches,
  departments,
  branchId,
  departmentId,
  onBranchChange,
  onDepartmentChange,
  language = "en",
  isLoadingDepartments = false,
  branchLabel,
  departmentLabel,
  selectBranchPlaceholder,
  selectBranchFirstPlaceholder,
  loadingDepartmentsPlaceholder,
  selectDepartmentPlaceholder,
  noneDepartmentLabel,
  noneBranchLabel,
  emptyDepartmentsLabel,
  departmentFooter,
  branchRequired = false,
  disabled = false,
  noneValue = "__none__",
}: BranchDepartmentSelectorProps) {
  const deptPlaceholder = !branchId
    ? selectBranchFirstPlaceholder
    : isLoadingDepartments
      ? loadingDepartmentsPlaceholder
      : selectDepartmentPlaceholder;

  return (
    <>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-nx-ink-2">
          {branchLabel}
          {branchRequired && <span className="ms-1 text-destructive">*</span>}
        </Label>
        <Select
          value={branchRequired ? branchId : branchId || noneValue}
          onValueChange={(val) => onBranchChange(val === noneValue ? "" : val)}
          required={branchRequired}
          disabled={disabled}
        >
          <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
            <SelectValue placeholder={selectBranchPlaceholder} />
          </SelectTrigger>
          <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
            {!branchRequired && noneBranchLabel && (
              <SelectItem value={noneValue}>{noneBranchLabel}</SelectItem>
            )}
            {branches.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name} {b.code ? `(${b.code})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-nx-ink-2">{departmentLabel}</Label>
        <Select
          value={branchId ? departmentId || noneValue : ""}
          onValueChange={(val) => onDepartmentChange(val === noneValue ? "" : val)}
          disabled={disabled || !branchId || isLoadingDepartments}
        >
          <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
            <SelectValue placeholder={deptPlaceholder} />
          </SelectTrigger>
          <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
            <SelectItem value={noneValue}>{noneDepartmentLabel}</SelectItem>
            {emptyDepartmentsLabel &&
              departments.length === 0 &&
              !isLoadingDepartments && (
                <SelectItem value="__empty__" disabled>
                  {emptyDepartmentsLabel}
                </SelectItem>
              )}
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {language === "ar"
                  ? d.nameAr || d.nameEn || d.name
                  : d.nameEn || d.name || d.nameAr}
                {d.code ? ` (${d.code})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {departmentFooter}
      </div>
    </>
  );
}
