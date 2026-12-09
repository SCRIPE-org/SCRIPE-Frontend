"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { useAppStore } from "@core/store/useAppStore";
import { getFinanceContainer } from "../../../di";
import type { FinanceScopeOption } from "../../domain/entities/Finance";
import { financeKeys } from "../utils/financeKeys";

function buildNameMap(items: FinanceScopeOption[] | undefined): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of items ?? []) {
    map.set(item.id, item.name);
  }
  return map;
}

/**
 * Resolves tenant cache scope via `useActiveTenantIdSafe()` (supporting both platform
 * drill-down context and direct tenant-admin login `user.tenantId`) while allowing
 * unauthenticated unit harnesses cleanly and keeping uncontexted platform admins fail-closed.
 */
export function useFinanceTenantScope(): string | null {
  const activeTenantId = useActiveTenantIdSafe();
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  return activeTenantId ?? (!isAuthenticated ? "standalone" : null);
}

/**
 * Loads authorized OrganizationCore Branch / Site / Department options for sovereign Finance filters
 * and invoice/payment scope attribution, strictly keyed by current tenant ID.
 */
export function useFinanceScopeOptions(selectedBranchId?: string) {
  const { scopeLookupRepository } = getFinanceContainer();
  const tenantScope = useFinanceTenantScope();
  const canViewBranches = usePermission(SYSTEM_PERMISSIONS.BRANCH_VIEW);
  const canViewSites = usePermission(SYSTEM_PERMISSIONS.SITE_VIEW);
  const canViewDepartments = usePermission(SYSTEM_PERMISSIONS.DEPARTMENT_VIEW);

  const branchesQuery = useQuery<FinanceScopeOption[]>({
    queryKey: financeKeys.branches(tenantScope ?? "none"),
    queryFn: () => scopeLookupRepository.listBranches(),
    enabled: Boolean(tenantScope) && canViewBranches,
    staleTime: 60_000,
  });

  const sitesQuery = useQuery<FinanceScopeOption[]>({
    queryKey: financeKeys.sites(tenantScope ?? "none"),
    queryFn: () => scopeLookupRepository.listSites(),
    enabled: Boolean(tenantScope) && canViewSites,
    staleTime: 60_000,
  });

  const normalizedBranch = selectedBranchId?.trim() || undefined;
  const departmentsQuery = useQuery<FinanceScopeOption[]>({
    queryKey: financeKeys.departments(tenantScope ?? "none", normalizedBranch),
    queryFn: () => scopeLookupRepository.listDepartments(normalizedBranch),
    enabled: Boolean(tenantScope) && canViewDepartments,
    staleTime: 60_000,
  });

  const branchItems = branchesQuery.data;
  const siteItems = sitesQuery.data;
  const departmentItems = departmentsQuery.data;

  const branchNameById = useMemo(() => buildNameMap(branchItems), [branchItems]);
  const siteNameById = useMemo(() => buildNameMap(siteItems), [siteItems]);
  const departmentNameById = useMemo(() => buildNameMap(departmentItems), [departmentItems]);

  return {
    tenantScope,
    canViewBranches,
    canViewSites,
    canViewDepartments,
    branches: branchItems ?? [],
    sites: siteItems ?? [],
    departments: departmentItems ?? [],
    loading: branchesQuery.isLoading || sitesQuery.isLoading || departmentsQuery.isLoading,
    branchNameById,
    siteNameById,
    departmentNameById,
  };
}
