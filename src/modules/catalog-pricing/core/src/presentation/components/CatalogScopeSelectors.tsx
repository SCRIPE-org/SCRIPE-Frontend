"use client";

import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import type { CatalogScopeOption } from "../../domain/entities/CatalogPricing";

const NONE_VALUE = "__none__";

/** Props for {@link CatalogScopeSelectors}. */
export interface CatalogScopeSelectorsProps {
  idPrefix: string;
  branches: readonly CatalogScopeOption[];
  sites: readonly CatalogScopeOption[];
  departments: readonly CatalogScopeOption[];
  branchId: string;
  siteId: string;
  departmentId: string;
  onBranchChange: (value: string) => void;
  onSiteChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  showBranches: boolean;
  showSites: boolean;
  showDepartments: boolean;
  disabled?: boolean;
  labels: {
    branch: string;
    site: string;
    department: string;
    noneScope: string;
  };
}

/**
 * Shared optional Branch / Site / Department scope selectors for Offerings and Quotes.
 * Renders only scopes the caller is authorized to browse.
 */
export function CatalogScopeSelectors({
  idPrefix,
  branches,
  sites,
  departments,
  branchId,
  siteId,
  departmentId,
  onBranchChange,
  onSiteChange,
  onDepartmentChange,
  showBranches,
  showSites,
  showDepartments,
  disabled = false,
  labels,
}: CatalogScopeSelectorsProps) {
  if (!showBranches && !showSites && !showDepartments) {
    return null;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {showBranches && (
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-branch`}>{labels.branch}</Label>
          <Select
            value={branchId || NONE_VALUE}
            onValueChange={(val) => onBranchChange(val === NONE_VALUE ? "" : val)}
            disabled={disabled}
          >
            <SelectTrigger id={`${idPrefix}-branch`}>
              <SelectValue placeholder={labels.noneScope} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>{labels.noneScope}</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.code ? `${branch.name} (${branch.code})` : branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {showSites && (
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-site`}>{labels.site}</Label>
          <Select
            value={siteId || NONE_VALUE}
            onValueChange={(val) => onSiteChange(val === NONE_VALUE ? "" : val)}
            disabled={disabled}
          >
            <SelectTrigger id={`${idPrefix}-site`}>
              <SelectValue placeholder={labels.noneScope} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>{labels.noneScope}</SelectItem>
              {sites.map((site) => (
                <SelectItem key={site.id} value={site.id}>
                  {site.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {showDepartments && (
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-department`}>{labels.department}</Label>
          <Select
            value={departmentId || NONE_VALUE}
            onValueChange={(val) => onDepartmentChange(val === NONE_VALUE ? "" : val)}
            disabled={disabled}
          >
            <SelectTrigger id={`${idPrefix}-department`}>
              <SelectValue placeholder={labels.noneScope} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>{labels.noneScope}</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department.id} value={department.id}>
                  {department.code ? `${department.name} (${department.code})` : department.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
