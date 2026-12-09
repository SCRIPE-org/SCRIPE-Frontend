"use client";

import React from "react";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { SiteBranchOption } from "../../domain/interfaces/ISiteRepository";

const NONE_BRANCH_VALUE = "__none__";

interface SiteBranchFieldProps {
  id: string;
  value: string;
  onChange: (branchId: string) => void;
  branches: SiteBranchOption[];
  disabled?: boolean;
}

/**
 * Shared operational branch selector for Site create/edit and quick-create dialogs.
 */
export function SiteBranchField({
  id,
  value,
  onChange,
  branches,
  disabled = false,
}: SiteBranchFieldProps) {
  const { t } = useI18n();

  if (branches.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium">
        {t("site.fields.branchId")}
      </Label>
      <Select
        value={value || NONE_BRANCH_VALUE}
        onValueChange={(next) => onChange(next === NONE_BRANCH_VALUE ? "" : next)}
        disabled={disabled}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder={t("site.placeholders.branch")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE_BRANCH_VALUE}>{t("site.placeholders.branch")}</SelectItem>
          {branches.map((branch) => (
            <SelectItem key={branch.id} value={branch.id}>
              {branch.code ? `${branch.name} (${branch.code})` : branch.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{t("site.descriptions.branch")}</p>
    </div>
  );
}
