"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { useAppStore } from "@core/store/useAppStore";
import { getCatalogPricingContainer } from "../../../di";
import type { CatalogScopeOption } from "../../domain/entities/CatalogPricing";
import { catalogPricingKeys } from "../utils/catalogPricingKeys";

/**
 * Resolves tenant cache scope via `useActiveTenantIdSafe()` (supporting both platform
 * drill-down context and direct tenant-admin login `user.tenantId`) while allowing
 * unauthenticated unit harnesses cleanly and keeping uncontexted platform admins fail-closed.
 */
export function useCatalogTenantScope(): string | null {
  const activeTenantId = useActiveTenantIdSafe();
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  return activeTenantId ?? (!isAuthenticated ? "standalone" : null);
}

/**
 * Loads authorized OrganizationCore Branch / Site / Department options for CatalogPricing
 * pickers and filters, strictly scoped by current tenantId and caller permissions.
 */
export function useCatalogScopeOptions(selectedBranchId?: string) {
  const { scopeLookupRepository } = getCatalogPricingContainer();
  const tenantScope = useCatalogTenantScope();
  const canViewBranches = usePermission(SYSTEM_PERMISSIONS.BRANCH_VIEW);
  const canViewSites = usePermission(SYSTEM_PERMISSIONS.SITE_VIEW);
  const canViewDepartments = usePermission(SYSTEM_PERMISSIONS.DEPARTMENT_VIEW);

  const branchesQuery = useQuery<CatalogScopeOption[]>({
    queryKey: catalogPricingKeys.branches(tenantScope ?? "none"),
    queryFn: () => scopeLookupRepository.listBranches(),
    enabled: Boolean(tenantScope) && canViewBranches,
    staleTime: 60_000,
  });

  const sitesQuery = useQuery<CatalogScopeOption[]>({
    queryKey: catalogPricingKeys.sites(tenantScope ?? "none"),
    queryFn: () => scopeLookupRepository.listSites(),
    enabled: Boolean(tenantScope) && canViewSites,
    staleTime: 60_000,
  });

  const normalizedBranch = selectedBranchId?.trim() || undefined;
  const departmentsQuery = useQuery<CatalogScopeOption[]>({
    queryKey: catalogPricingKeys.departments(tenantScope ?? "none", normalizedBranch),
    queryFn: () => scopeLookupRepository.listDepartments(normalizedBranch),
    enabled: Boolean(tenantScope) && canViewDepartments,
    staleTime: 60_000,
  });

  const branchItems = branchesQuery.data;
  const branchNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const branch of branchItems ?? []) {
      map.set(branch.id, branch.name);
    }
    return map;
  }, [branchItems]);

  const siteItems = sitesQuery.data;
  const siteNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const site of siteItems ?? []) {
      map.set(site.id, site.name);
    }
    return map;
  }, [siteItems]);

  const departmentItems = departmentsQuery.data;
  const departmentNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const dept of departmentItems ?? []) {
      map.set(dept.id, dept.name);
    }
    return map;
  }, [departmentItems]);

  return {
    tenantScope,
    canViewBranches,
    canViewSites,
    canViewDepartments,
    branches: branchesQuery.data ?? [],
    sites: sitesQuery.data ?? [],
    departments: departmentsQuery.data ?? [],
    branchNameById,
    siteNameById,
    departmentNameById,
    isLoadingDepartments: departmentsQuery.isFetching,
  };
}
