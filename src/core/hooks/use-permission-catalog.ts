"use client";

import { useModuleQueryScope } from "@core/cache/use-module-query-scope";

import { skipToken, useQuery } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { usePermissions } from "@core/hooks/use-permission";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { useTenantContext } from "@core/providers/tenant-context-provider";
import { getPermissionRepository } from "@core/services/module-bridges";

export interface PermissionCatalogItem {
  id: string;
  code: string;
  displayNameEn?: string;
  displayNameAr?: string;
  nameEn?: string;
  nameAr?: string;
  module?: string;
  resource?: string;
  platformOnly?: boolean;
}

export function usePermissionCatalog(options?: { enabled?: boolean }) {
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const userTenantId = useAppStore((s) => s.user?.tenantId);
  const { isPlatformSuperUser, has: hasPerm } = usePermissions();
  const { currentTenant, isInTenantWorld } = useTenantContext();
  const isSystemCatalogMode = !userTenantId && !isInTenantWorld;
  const effectiveTenantId = isInTenantWorld ? currentTenant?.id : userTenantId;
  const catalogReady =
    (options?.enabled ?? true) && isScopeReady && (isSystemCatalogMode || !!effectiveTenantId);
  const useCrossTenantEndpoint = Boolean(
    !isSystemCatalogMode &&
    effectiveTenantId &&
    (isPlatformSuperUser ||
      (effectiveTenantId !== userTenantId && hasPerm(SYSTEM_PERMISSIONS.TENANTS_VIEW))),
  );

  return useQuery<PermissionCatalogItem[]>({
    queryKey: [
      "permissions",
      "catalog",
      isSystemCatalogMode ? "system" : "tenant",
      effectiveTenantId,
      tenantScope,
      useCrossTenantEndpoint,
    ],
    queryFn: !catalogReady
      ? skipToken
      : async () => {
          const permissionRepository = await getPermissionRepository();
          const items =
            !useCrossTenantEndpoint || !effectiveTenantId
              ? ((await permissionRepository.getAll()) as unknown as PermissionCatalogItem[])
              : ((await permissionRepository.getForTenant(
                  effectiveTenantId,
                )) as unknown as PermissionCatalogItem[]);
          if (isSystemCatalogMode) return items;
          return items.filter((p) => (p as { platformOnly?: boolean }).platformOnly !== true);
        },
    staleTime: 10 * 60 * 1000,
  });
}
