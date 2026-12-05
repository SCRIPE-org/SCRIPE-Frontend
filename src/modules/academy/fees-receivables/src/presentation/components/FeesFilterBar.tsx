"use client";

import React from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Checkbox } from "@core/ui/checkbox";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { preferredName } from "@modules/academy/shared";
import type { AcademyFeeReceivableItem } from "../../domain/entities/AcademyReceivable";

const ALL_VALUE = "all";

interface FeesFilterBarProps {
  items: AcademyFeeReceivableItem[];
  branchFilter: string;
  programFilter: string;
  currencyFilter: string;
  overdueOnly: boolean;
  onBranchChange: (val: string) => void;
  onProgramChange: (val: string) => void;
  onCurrencyChange: (val: string) => void;
  onOverdueChange: (val: boolean) => void;
}

export function FeesFilterBar({
  items,
  branchFilter,
  programFilter,
  currencyFilter,
  overdueOnly,
  onBranchChange,
  onProgramChange,
  onCurrencyChange,
  onOverdueChange,
}: FeesFilterBarProps) {
  const { t, language } = useI18n();

  const branches = Array.from(new Set(items.map((i) => i.branchId).filter(Boolean)));
  const programs = Array.from(
    new Map(
      items.map((i) => [
        i.programId,
        preferredName(i.programNameEn, i.programNameAr, language) || i.programId,
      ]),
    ).entries(),
  );
  const currencies = Array.from(new Set(items.map((i) => i.priceCurrency).filter(Boolean)));

  return (
    <div className="flex flex-wrap items-center gap-2.5 text-xs">
      <Select
        value={branchFilter || ALL_VALUE}
        onValueChange={(val) => onBranchChange(val === ALL_VALUE ? "" : val)}
      >
        <SelectTrigger className="w-40" aria-label={t("academy.feesReceivables.filters.branch")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>
            {t("academy.feesReceivables.filters.allBranches")}
          </SelectItem>
          {branches.map((branchId, idx) => (
            <SelectItem key={branchId} value={branchId}>
              {`${t("academy.feesReceivables.filters.branch")} ${idx + 1}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={programFilter || ALL_VALUE}
        onValueChange={(val) => onProgramChange(val === ALL_VALUE ? "" : val)}
      >
        <SelectTrigger className="w-44" aria-label={t("academy.feesReceivables.filters.program")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>
            {t("academy.feesReceivables.filters.allPrograms")}
          </SelectItem>
          {programs.map(([id, name]) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={currencyFilter || ALL_VALUE}
        onValueChange={(val) => onCurrencyChange(val === ALL_VALUE ? "" : val)}
      >
        <SelectTrigger className="w-36" aria-label={t("academy.feesReceivables.filters.currency")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>
            {t("academy.feesReceivables.filters.allCurrencies")}
          </SelectItem>
          {currencies.map((curr) => (
            <SelectItem key={curr} value={curr}>
              {curr}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-nx-line bg-nx-raised">
        <Checkbox
          id="fees-overdue-only"
          checked={overdueOnly}
          onCheckedChange={(checked) => onOverdueChange(checked === true)}
        />
        <Label htmlFor="fees-overdue-only" className="text-xs cursor-pointer">
          {t("academy.feesReceivables.filters.overdueOnly")}
        </Label>
      </div>
    </div>
  );
}
