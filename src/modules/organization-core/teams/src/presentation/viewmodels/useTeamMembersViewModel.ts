"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { usePermissions } from "@core/providers/permission-provider";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { organizationCoreContainer } from "../../../../di";
import type {
  TeamUserOption,
  TeamMember,
  UpsertTeamMemberPayload,
} from "../../domain/entities/Team";

export function useTeamMembersViewModel(teamId: string | null) {
  const queryClient = useQueryClient();
  const tenantScope = useActiveTenantScopeKey();
  const { activeTenantId } = useAdminContext();
  const { isPlatformSuperAdmin, hasPermission } = usePermissions();
  const repo = organizationCoreContainer.teamRepository;
  const [mutationError, setMutationError] = useState<string | null>(null);

  const canReadUsers =
    isPlatformSuperAdmin || hasPermission(SYSTEM_PERMISSIONS.USERS_VIEW ?? "users.view");

  const membersQuery = useQuery<TeamMember[]>({
    queryKey: ["organization-team-members", tenantScope, teamId],
    queryFn: () => repo.getMembers(teamId!),
    enabled: Boolean(teamId),
  });

  const usersQuery = useQuery<TeamUserOption[]>({
    queryKey: ["organization-team-user-options", tenantScope, activeTenantId],
    queryFn: () => repo.getTenantUserOptions(activeTenantId),
    enabled: Boolean(teamId) && canReadUsers,
    staleTime: 60_000,
  });

  const userOptions = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const userLookup = useMemo(() => {
    const map = new Map<string, TeamUserOption>();
    for (const opt of userOptions) {
      map.set(opt.id, opt);
    }
    return map;
  }, [userOptions]);

  const upsertMutation = useMutation({
    mutationFn: (payload: UpsertTeamMemberPayload) => repo.upsertMember(teamId!, payload),
    onSuccess: async () => {
      setMutationError(null);
      await queryClient.invalidateQueries({
        queryKey: ["organization-team-members", tenantScope, teamId],
      });
    },
    onError: (err) => {
      setMutationError(
        err instanceof Error && err.message ? err.message : "Failed to save member.",
      );
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (userId: string) => repo.revokeMember(teamId!, userId),
    onSuccess: async () => {
      setMutationError(null);
      await queryClient.invalidateQueries({
        queryKey: ["organization-team-members", tenantScope, teamId],
      });
    },
    onError: (err) => {
      setMutationError(
        err instanceof Error && err.message ? err.message : "Failed to revoke member.",
      );
    },
  });

  return {
    members: membersQuery.data ?? [],
    isLoadingMembers: membersQuery.isLoading,
    membersError: membersQuery.error instanceof Error ? membersQuery.error.message : null,
    refetchMembers: membersQuery.refetch,
    userOptions,
    userLookup,
    isLoadingUsers: usersQuery.isLoading,
    canReadUsers,
    mutationError,
    clearMutationError: () => setMutationError(null),
    upsertMember: (payload: UpsertTeamMemberPayload) => upsertMutation.mutateAsync(payload),
    revokeMember: (userId: string) => revokeMutation.mutateAsync(userId),
    isSavingMember: upsertMutation.isPending,
    isRevokingMember: revokeMutation.isPending,
  };
}
