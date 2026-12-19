"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "@core/routing/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { hrmsContainer } from "../../../../di";
import {
  computePipelineSummary,
  type Candidate,
  type OptionItem,
  type SaveCandidateInput,
} from "../../domain/entities/Candidate";

export function useRecruitmentDirectoryViewModel() {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const searchParams = useSearchParams();
  const recruitmentRepo = hrmsContainer.recruitmentRepository;
  const staffRepo = hrmsContainer.staffMemberRepository;

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [status, setStatus] = useState(() => searchParams.get("status") ?? "");
  const [intendedBranchId, setIntendedBranchId] = useState(
    () => searchParams.get("intendedBranchId") ?? "",
  );
  const [intendedDepartmentId, setIntendedDepartmentId] = useState(
    () => searchParams.get("intendedDepartmentId") ?? "",
  );
  const [jobDefinitionId, setJobDefinitionId] = useState(
    () => searchParams.get("jobDefinitionId") ?? "",
  );
  const [source, setSource] = useState(() => searchParams.get("source") ?? "");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [deletingCandidate, setDeletingCandidate] = useState<Candidate | null>(null);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setIntendedBranchId("");
    setIntendedDepartmentId("");
    setJobDefinitionId("");
    setDeletingCandidate(null);
    setPage(1);
  }, [tenantId]);

  const candidatesQuery = useQuery({
    queryKey: [
      "candidates",
      tenantScope,
      page,
      pageSize,
      search,
      status,
      intendedBranchId,
      intendedDepartmentId,
      jobDefinitionId,
      source,
    ],
    queryFn: () =>
      recruitmentRepo.getAll({
        page,
        pageSize,
        search: search.trim() || undefined,
        status: status || undefined,
        intendedBranchId: intendedBranchId || undefined,
        intendedDepartmentId: intendedDepartmentId || undefined,
        jobDefinitionId: jobDefinitionId || undefined,
        source: source || undefined,
      }),
  });

  const branchOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "branches"],
    queryFn: () => staffRepo.getBranchOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const departmentOptionsQuery = useQuery<OptionItem[]>({
    queryKey: [
      "hrms",
      tenantScope,
      "options",
      "departments",
      intendedBranchId,
      "recruitment-filter",
    ],
    queryFn: () => staffRepo.getDepartmentOptions(intendedBranchId || undefined, false),
    staleTime: 5 * 60 * 1000,
  });

  const jobDefinitionOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "job-definitions"],
    queryFn: () => staffRepo.getJobDefinitionOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const jobGradeOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "job-grades"],
    queryFn: () => staffRepo.getJobGradeOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: (input: SaveCandidateInput) => recruitmentRepo.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["candidates", tenantScope] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: SaveCandidateInput }) =>
      recruitmentRepo.update(id, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["candidates", tenantScope] });
      queryClient.invalidateQueries({ queryKey: ["candidate", tenantScope, variables.id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => recruitmentRepo.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["candidates", tenantScope] });
      setDeletingCandidate(null);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status: nextStatus }: { id: string; status: string }) =>
      recruitmentRepo.updateStatus(id, {
        status: nextStatus as import("../../domain/entities/Candidate").CandidateStatus,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["candidates", tenantScope] });
    },
  });

  const candidates = candidatesQuery.data?.items ?? [];
  const totalCount = candidatesQuery.data?.totalCount ?? 0;
  const pipelineSummary =
    candidatesQuery.data?.pipelineSummary ?? computePipelineSummary(candidates, totalCount);

  const handleBranchChange = (nextBranchId: string) => {
    setIntendedBranchId(nextBranchId);
    setIntendedDepartmentId("");
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatus("");
    setIntendedBranchId("");
    setIntendedDepartmentId("");
    setJobDefinitionId("");
    setSource("");
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingCandidate(null);
    setIsFormOpen(true);
  };

  const openEditModal = async (candidate: Candidate) => {
    setEditingCandidate(candidate);
    setIsFormOpen(true);
    try {
      const fullCandidate = await recruitmentRepo.getById(candidate.id);
      setEditingCandidate(fullCandidate);
    } catch {
      // Keep list candidate data if background hydration fails
    }
  };

  const closeFormModal = () => {
    setIsFormOpen(false);
    setEditingCandidate(null);
  };

  return {
    candidates,
    totalCount,
    page,
    pageSize,
    totalPages: candidatesQuery.data?.totalPages ?? 1,
    pipelineSummary,
    isLoading: candidatesQuery.isLoading,
    isFetching: candidatesQuery.isFetching,
    error: candidatesQuery.error instanceof Error ? candidatesQuery.error.message : null,

    search,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    status,
    setStatus: (val: string) => {
      setStatus(val);
      setPage(1);
    },
    intendedBranchId,
    setIntendedBranchId: handleBranchChange,
    intendedDepartmentId,
    setIntendedDepartmentId: (val: string) => {
      setIntendedDepartmentId(val);
      setPage(1);
    },
    jobDefinitionId,
    setJobDefinitionId: (val: string) => {
      setJobDefinitionId(val);
      setPage(1);
    },
    source,
    setSource: (val: string) => {
      setSource(val);
      setPage(1);
    },
    setPage,
    handleResetFilters,

    branchOptions: branchOptionsQuery.data ?? [],
    departmentOptions: departmentOptionsQuery.data ?? [],
    loadBranchDepartments: (branchId: string) => staffRepo.getDepartmentOptions(branchId, true),
    jobDefinitionOptions: jobDefinitionOptionsQuery.data ?? [],
    jobGradeOptions: jobGradeOptionsQuery.data ?? [],

    isFormOpen,
    editingCandidate,
    openCreateModal,
    openEditModal,
    closeFormModal,

    saveCandidate: async (input: SaveCandidateInput) => {
      if (editingCandidate) {
        await updateMutation.mutateAsync({ id: editingCandidate.id, input });
        return editingCandidate.id;
      }
      const res = await createMutation.mutateAsync(input);
      return res.id;
    },
    isSaving: createMutation.isPending || updateMutation.isPending,

    deletingCandidate,
    setDeletingCandidate,
    updateCandidateStatus: (id: string, nextStatus: string) =>
      updateStatusMutation.mutateAsync({ id, status: nextStatus }),
    isUpdatingStatus: updateStatusMutation.isPending,
    deleteCandidate: (id: string) => deleteMutation.mutateAsync(id),
    isDeleting: deleteMutation.isPending,
  };
}
