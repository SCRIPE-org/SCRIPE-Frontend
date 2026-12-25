/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Admin Roles ViewModel
 *
 * Handles logic for Assign/View/Remove roles dialogs.
 * Separates state and data fetching from the UI components.
 */
"use client";

import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { identityContainer } from "@modules/identity/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import { qk } from "@core/common/query-keys";
import type { Admin, AdminRoleData } from "../../domain/entities/Admin";
import type { AssignRoleRequest } from "../../domain/entities/AdminRequests";
import type { GenericSelectOption } from "@core/crud/components/generic-select";
import { resolveBilingualLabel } from "@core/common/utils";

/**
 * React hook/ViewModel orchestrating state and data flows for admin roles view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useAdminRolesViewModel(
  admin: Admin | null,
  onAssignRole: (request: AssignRoleRequest) => Promise<void>,
  onRemoveRole: (roleId: string, tenantId?: string) => Promise<void>,
  forcedTenantId?: string,
) {
  const { t, language } = useI18n();
  const tenantScope = useActiveTenantScopeKey();
  const { roleRepository, tenantRepository, adminRepository } = identityContainer;

  // Effective tenant context: explicit force > admin's own tenant
  const effectiveTenantId = forcedTenantId || admin?.tenantId;

  // ============ Assign Role Logic ============
  const [assignRoleIds, setAssignRoleIds] = useState<string[]>([]);
  const [assignTenantId, setAssignTenantId] = useState<string>("");
  const [inheritToChildren, setInheritToChildren] = useState(false);

  // Fetch roles for dropdown
  // Trigger fetch when:
  // 1. Dialog is open (enabled: !!admin)
  // 2. effectiveTenantId changes (forced context)
  // 3. assignTenantId changes (user selected scope)
  const targetTenantId = effectiveTenantId || assignTenantId;

  const { data: rolesData, isLoading: isLoadingRoles } = useQuery({
    queryKey: ["roles-for-select", tenantScope, targetTenantId],
    queryFn: () =>
      roleRepository.getAll({
        page: 1,
        pageSize: 100,
        tenantId: targetTenantId || undefined,
        strict: true,
      }),
    enabled: !!admin,
  });

  // Fetch tenants for dropdown (only if no tenant context determined)
  const { data: tenantsTree, isLoading: isLoadingTenants } = useQuery({
    queryKey: ["tenants-tree-for-select", tenantScope],
    queryFn: () => tenantRepository.getTree(),
    enabled: !!admin && !effectiveTenantId,
  });

  // Transform roles options
  const roleOptions: GenericSelectOption[] = useMemo(
    () =>
      (rolesData?.items ?? []).map((role) => ({
        value: role.id,
        label: resolveBilingualLabel(role.nameEn, role.nameAr, language),
        description: resolveBilingualLabel(
          role.descriptionEn ?? "",
          role.descriptionAr ?? "",
          language,
        ),
        uniqueKey: role.code, // Use code for stable selection if IDs rotate
      })),
    [rolesData, language],
  );

  // Transform tenants tree
  // Transform tenants tree
  const transformTenants = useCallback(function transform(nodes: any[]): GenericSelectOption[] {
    return nodes.map((node) => ({
      value: node.id,
      label: node.name,
      children: node.children?.length > 0 ? transform(node.children) : undefined,
    }));
  }, []);

  const tenantOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "", label: t("admin.role.globalScope") },
      ...(Array.isArray(tenantsTree) ? transformTenants(tenantsTree) : []),
    ],
    [tenantsTree, transformTenants, t],
  );

  const resetAssignForm = useCallback(() => {
    setAssignRoleIds([]);
    setAssignTenantId(effectiveTenantId || "");
    setInheritToChildren(false);
  }, [effectiveTenantId]);

  const handleAssignSubmit = async () => {
    if (assignRoleIds.length === 0) return;

    // AssignRoleRequest only accepts single roleId, so we must loop
    // In a real app, a bulk endpoint would be better
    const promises = assignRoleIds.map((roleId) =>
      onAssignRole({
        roleId: roleId,
        tenantId: assignTenantId || undefined,
        inheritToChildren: assignTenantId ? inheritToChildren : undefined,
      }),
    );

    try {
      await Promise.all(promises);
      resetAssignForm();
    } catch (error) {
      // Error is handled by the mutation wrapper in the View,
      // but we catch here to prevent reset if partial failure?
      // For now let it bubble up.
      throw error;
    }
  };

  // ============ View Roles Logic ============
  const {
    data: currentRoles = [],
    isLoading: isLoadingCurrentRoles,
    refetch: refetchRoles,
  } = useQuery({
    queryKey: [...qk.users.roles(admin?.id ?? ""), tenantScope],
    queryFn: async (): Promise<AdminRoleData[]> => {
      if (!admin?.id) return [];
      return adminRepository.getRoles(admin.id);
    },
    enabled: !!admin?.id,
  });

  // ============ Exports ============
  return {
    // Data
    roleOptions,
    tenantOptions,
    currentRoles,

    // Loading States
    isLoadingRoles,
    isLoadingTenants,
    isLoadingCurrentRoles,

    // Form State
    assignRoleIds,
    setAssignRoleIds,
    assignTenantId,
    setAssignTenantId,
    inheritToChildren,
    setInheritToChildren,
    effectiveTenantId,

    // Actions
    resetAssignForm,
    handleAssignSubmit,
    refetchRoles,

    t, // Pass t for UI
  };
}
