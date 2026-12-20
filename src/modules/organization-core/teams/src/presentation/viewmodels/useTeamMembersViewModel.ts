"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { usePermissions } from "@core/providers/permission-provider";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { organizationCoreContainer } from "../../../../di";
import type {
  TeamAdminOption,
  TeamMember,
  UpsertTeamMemberPayload,
} from "../../domain/entities/Team";

export function useTeamMembersViewModel(teamId: string | null) {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const { activeTenantId } = useAdminContext();
  const { isPlatformSuperAdmin, hasPermission } = usePermissions();
  const repo = organizationCoreContainer.teamRepository;
  const [mutationError, setMutationError] = useState<string | null>(null);

  const canReadAdmins =
    isPlatformSuperAdmin || hasPermission(SYSTEM_PERMISSIONS.ADMINS_VIEW ?? "admins.view");

  const membersQuery = useQuery<TeamMember[]>({
    queryKey: ["organization-team-members", tenantScope, teamId],
    queryFn: () => repo.getMembers(teamId!),
    enabled: Boolean(teamId),
  });

  const adminsQuery = useQuery<TeamAdminOption[]>({
    queryKey: ["organization-team-admin-options", tenantScope, activeTenantId],
    queryFn: () => repo.getTenantAdminOptions(activeTenantId),
    enabled: Boolean(teamId) && canReadAdmins,
    staleTime: 60_000,
  });

  const adminOptions = useMemo(() => adminsQuery.data ?? [], [adminsQuery.data]);

  const adminLookup = useMemo(() => {
    const map = new Map<string, TeamAdminOption>();
    for (const opt of adminOptions) {
      map.set(opt.id, opt);
    }
    return map;
  }, [adminOptions]);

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
    mutationFn: (adminId: string) => repo.revokeMember(teamId!, adminId),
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
    adminOptions,
    adminLookup,
    isLoadingAdmins: adminsQuery.isLoading,
    canReadAdmins,
    mutationError,
    clearMutationError: () => setMutationError(null),
    upsertMember: (payload: UpsertTeamMemberPayload) => upsertMutation.mutateAsync(payload),
    revokeMember: (adminId: string) => revokeMutation.mutateAsync(adminId),
    isSavingMember: upsertMutation.isPending,
    isRevokingMember: revokeMutation.isPending,
  };
}
