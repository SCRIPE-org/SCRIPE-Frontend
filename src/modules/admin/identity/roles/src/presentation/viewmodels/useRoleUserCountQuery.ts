import { useQuery } from "@tanstack/react-query";
import { identityContainer } from "@modules/identity/di";
import type { IRoleRepository } from "../../domain/interfaces/IRoleRepository";

export interface UseRoleUserCountQueryOptions {
  roleId?: string | null;
  scopeKey: string;
  enabled?: boolean;
  roleRepository?: Pick<IRoleRepository, "getUserCount">;
}

/**
 * Shared TanStack Query hook returning the count of operational users assigned to a role.
 * Scoped by roleId and active tenant/platform scope key for cache isolation.
 */
export function useRoleUserCountQuery({
  roleId,
  scopeKey,
  enabled = true,
  roleRepository,
}: UseRoleUserCountQueryOptions) {
  return useQuery({
    queryKey: ["role-user-count", roleId, scopeKey],
    queryFn: async () => {
      if (!roleId) return 0;
      const repo = roleRepository ?? identityContainer.roleRepository;
      return repo.getUserCount(roleId);
    },
    enabled: enabled && Boolean(roleId),
  });
}
