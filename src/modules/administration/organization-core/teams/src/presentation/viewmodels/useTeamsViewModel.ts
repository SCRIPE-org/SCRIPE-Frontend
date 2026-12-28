"use client";

import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { organizationCoreContainer } from "../../../../di";
import type { CreateTeamPayload, Team, UpdateTeamPayload } from "../../domain/entities/Team";
import type { TeamPagedResult } from "../../domain/interfaces/ITeamRepository";
import type { DepartmentPagedResult } from "../../../../departments";

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export function useTeamsViewModel() {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const repo = organizationCoreContainer.teamRepository;
  const deptRepo = organizationCoreContainer.departmentRepository;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [managingTeam, setManagingTeam] = useState<Team | null>(null);
  const [deletingTeam, setDeletingTeam] = useState<Team | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setIsFormOpen(false);
    setEditingTeamId(null);
    setManagingTeam(null);
    setDeletingTeam(null);
    setPage(1);
  }, [tenantId]);

  const teamsQuery = useQuery<TeamPagedResult>({
    queryKey: ["organization-teams", tenantScope, page, pageSize, search],
    queryFn: () =>
      repo.getAll({
        page,
        pageSize,
        search: search.trim() || undefined,
      }),
  });

  const departmentsQuery = useQuery<DepartmentPagedResult>({
    queryKey: ["organization-departments-options", tenantScope],
    queryFn: () => deptRepo.getAll({ page: 1, pageSize: 100 }),
    staleTime: 2 * 60 * 1000,
  });

  const editingTeamQuery = useQuery({
    queryKey: ["organization-team-detail", tenantScope, editingTeamId],
    queryFn: () => repo.getById(editingTeamId!),
    enabled: isFormOpen && Boolean(editingTeamId),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateTeamPayload) => repo.create(payload),
    onSuccess: async () => {
      setFormError(null);
      setIsFormOpen(false);
      setEditingTeamId(null);
      await queryClient.invalidateQueries({ queryKey: ["organization-teams", tenantScope] });
    },
    onError: (err) => setFormError(extractErrorMessage(err, "Failed to create team.")),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTeamPayload }) =>
      repo.update(id, payload),
    onSuccess: async () => {
      setFormError(null);
      setIsFormOpen(false);
      setEditingTeamId(null);
      await queryClient.invalidateQueries({ queryKey: ["organization-teams", tenantScope] });
      await queryClient.invalidateQueries({
        queryKey: ["organization-team-detail", tenantScope],
      });
    },
    onError: (err) => setFormError(extractErrorMessage(err, "Failed to update team.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => repo.delete(id),
    onSuccess: async () => {
      setActionError(null);
      setDeletingTeam(null);
      await queryClient.invalidateQueries({ queryKey: ["organization-teams", tenantScope] });
    },
    onError: (err) => {
      setActionError(extractErrorMessage(err, "Failed to delete team."));
      setDeletingTeam(null);
    },
  });

  const openCreateDialog = () => {
    setEditingTeamId(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditDialog = (team: Team) => {
    setEditingTeamId(team.id);
    setFormError(null);
    setIsFormOpen(true);
  };

  return {
    teams: teamsQuery.data?.items ?? [],
    totalCount: teamsQuery.data?.totalCount ?? 0,
    departments: departmentsQuery.data?.items ?? [],
    page,
    pageSize,
    search,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    setPage,
    handleResetFilters: () => {
      setSearch("");
      setPage(1);
    },
    isLoading: teamsQuery.isLoading,
    isError: teamsQuery.isError,
    queryError: teamsQuery.error
      ? extractErrorMessage(teamsQuery.error, "Failed to load teams.")
      : null,
    refetch: teamsQuery.refetch,

    isFormOpen,
    setIsFormOpen: (open: boolean) => {
      setIsFormOpen(open);
      if (!open) {
        setEditingTeamId(null);
        setFormError(null);
      }
    },
    editingTeam: editingTeamId ? (editingTeamQuery.data ?? null) : null,
    isLoadingDetail: Boolean(editingTeamId) && editingTeamQuery.isLoading,
    formError,
    clearFormError: () => setFormError(null),
    isSubmitting: createMutation.isPending || updateMutation.isPending,
    openCreateDialog,
    openEditDialog,
    createTeam: (payload: CreateTeamPayload) => createMutation.mutateAsync(payload),
    updateTeam: (id: string, payload: UpdateTeamPayload) =>
      updateMutation.mutateAsync({ id, payload }),

    managingTeam,
    openMembersDialog: (team: Team) => setManagingTeam(team),
    closeMembersDialog: () => setManagingTeam(null),

    deletingTeam,
    requestDeleteTeam: (team: Team) => setDeletingTeam(team),
    cancelDeleteTeam: () => setDeletingTeam(null),
    confirmDeleteTeam: () =>
      deletingTeam ? deleteMutation.mutateAsync(deletingTeam.id) : Promise.resolve(),
    isDeleting: deleteMutation.isPending,

    actionError,
    clearActionError: () => setActionError(null),
  };
}
