/**
 * ViewModel hook for ValueExportButton.
 * Encapsulates entity-types query and permission gating.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { usePermissions } from "@core/hooks/use-permission";
import { getCustomFieldsContainer } from "../../../../di";
import { isEntityTypeViewableForValueExport } from "./useValueExportViewModel";

/**
 * Documentation for module export
 */
export function useValueExportButtonViewModel() {
  const { has: hasPermission } = usePermissions();
  const { customFieldRepository } = getCustomFieldsContainer();
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const { data: entityTypes } = useQuery({
    queryKey: ["customFields", "entityTypes", tenantScope],
    queryFn: () => customFieldRepository.getEntityTypes(),
    enabled: isScopeReady,
    staleTime: 1000 * 60 * 60,
  });

  const canExport =
    entityTypes?.some((item) => isEntityTypeViewableForValueExport(item, hasPermission)) ?? false;

  return { canExport };
}
