"use client";

import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinanceScopeLevel } from "../../domain/entities/Finance";
import { useFinanceScopeOptions } from "../hooks/useFinanceScopeOptions";

const SCOPE_LEVELS: FinanceScopeLevel[] = ["Tenant", "Branch", "Site", "Department"];
const NONE_VALUE = "__none__";

/** Props for {@link FinanceStandaloneScopePickers}. */
export interface FinanceStandaloneScopePickersProps {
  scopeLevel: FinanceScopeLevel;
  onScopeLevelChange: (value: FinanceScopeLevel) => void;
  branchId: string;
  onBranchChange: (value: string) => void;
  siteId: string;
  onSiteChange: (value: string) => void;
  departmentId: string;
  onDepartmentChange: (value: string) => void;
}

/**
 * ScopeLevel + cascading Branch/Site/Department pickers for standalone Finance payments.
 */
export function FinanceStandaloneScopePickers({
  scopeLevel,
  onScopeLevelChange,
  branchId,
  onBranchChange,
  siteId,
  onSiteChange,
  departmentId,
  onDepartmentChange,
}: FinanceStandaloneScopePickersProps) {
  const { t } = useI18n();
  const scopeOptions = useFinanceScopeOptions(branchId);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label>{t("finance.scope.scopeLevel")}</Label>
        <Select
          value={scopeLevel}
          onValueChange={(val) => onScopeLevelChange(val as FinanceScopeLevel)}
        >
          <SelectTrigger aria-label={t("finance.scope.scopeLevel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SCOPE_LEVELS.map((lvl) => (
              <SelectItem key={lvl} value={lvl}>
                {t(`finance.scope.levels.${lvl}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {scopeOptions.canViewBranches && (
        <div className="space-y-1.5">
          <Label>{t("finance.scope.branch")}</Label>
          <Select
            value={branchId || NONE_VALUE}
            onValueChange={(val) => onBranchChange(val === NONE_VALUE ? "" : val)}
          >
            <SelectTrigger aria-label={t("finance.scope.branch")}>
              <SelectValue placeholder={t("finance.scope.allBranches")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>{t("finance.scope.allBranches")}</SelectItem>
              {scopeOptions.branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {scopeOptions.canViewSites && (
        <div className="space-y-1.5">
          <Label>{t("finance.scope.site")}</Label>
          <Select
            value={siteId || NONE_VALUE}
            onValueChange={(val) => onSiteChange(val === NONE_VALUE ? "" : val)}
          >
            <SelectTrigger aria-label={t("finance.scope.site")}>
              <SelectValue placeholder={t("finance.scope.allSites")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>{t("finance.scope.allSites")}</SelectItem>
              {scopeOptions.sites.map((site) => (
                <SelectItem key={site.id} value={site.id}>
                  {site.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {scopeOptions.canViewDepartments && (
        <div className="space-y-1.5">
          <Label>{t("finance.scope.department")}</Label>
          <Select
            value={departmentId || NONE_VALUE}
            onValueChange={(val) => onDepartmentChange(val === NONE_VALUE ? "" : val)}
          >
            <SelectTrigger aria-label={t("finance.scope.department")}>
              <SelectValue placeholder={t("finance.scope.allDepartments")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>{t("finance.scope.allDepartments")}</SelectItem>
              {scopeOptions.departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
