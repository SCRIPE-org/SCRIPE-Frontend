"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinanceScopeOption } from "../../domain/entities/Finance";

const ALL_VALUE = "__all__";

/** Props for {@link FinanceScopeFilterBar}. */
export interface FinanceScopeFilterBarProps {
  branchId: string;
  siteId: string;
  departmentId: string;
  onBranchChange: (value: string) => void;
  onSiteChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onReset: () => void;
  branches: FinanceScopeOption[];
  sites: FinanceScopeOption[];
  departments: FinanceScopeOption[];
  canViewBranches: boolean;
  canViewSites: boolean;
  canViewDepartments: boolean;
}

/**
 * Operational scope filter strip (`Branch`, `Site`, `Department`) shared across
 * `/finance`, `/finance/receivables`, and `/finance/payments`.
 */
export function FinanceScopeFilterBar({
  branchId,
  siteId,
  departmentId,
  onBranchChange,
  onSiteChange,
  onDepartmentChange,
  onReset,
  branches,
  sites,
  departments,
  canViewBranches,
  canViewSites,
  canViewDepartments,
}: FinanceScopeFilterBarProps) {
  const { t } = useI18n();

  if (!canViewBranches && !canViewSites && !canViewDepartments) {
    return null;
  }

  const hasSelection = Boolean(branchId || siteId || departmentId);

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="finance-scope-filter-bar">
      {canViewBranches && (
        <div className="w-44">
          <Select
            value={branchId || ALL_VALUE}
            onValueChange={(val) => onBranchChange(val === ALL_VALUE ? "" : val)}
          >
            <SelectTrigger aria-label={t("finance.scope.branch")} className="h-9">
              <SelectValue placeholder={t("finance.scope.allBranches")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>{t("finance.scope.allBranches")}</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {canViewSites && (
        <div className="w-44">
          <Select
            value={siteId || ALL_VALUE}
            onValueChange={(val) => onSiteChange(val === ALL_VALUE ? "" : val)}
          >
            <SelectTrigger aria-label={t("finance.scope.site")} className="h-9">
              <SelectValue placeholder={t("finance.scope.allSites")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>{t("finance.scope.allSites")}</SelectItem>
              {sites.map((site) => (
                <SelectItem key={site.id} value={site.id}>
                  {site.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {canViewDepartments && (
        <div className="w-44">
          <Select
            value={departmentId || ALL_VALUE}
            onValueChange={(val) => onDepartmentChange(val === ALL_VALUE ? "" : val)}
          >
            <SelectTrigger aria-label={t("finance.scope.department")} className="h-9">
              <SelectValue placeholder={t("finance.scope.allDepartments")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>{t("finance.scope.allDepartments")}</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {hasSelection && (
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          <span>{t("finance.scope.resetScope")}</span>
        </Button>
      )}
    </div>
  );
}
