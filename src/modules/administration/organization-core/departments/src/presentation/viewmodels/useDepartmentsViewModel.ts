"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { organizationCoreContainer } from "../../../../di";
import type { Department } from "../../domain/entities/Department";
import type {
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
} from "../../domain/interfaces/IDepartmentService";
import type {
  DepartmentBranchOption,
  DepartmentPagedResult,
} from "../../domain/interfaces/IDepartmentRepository";

export type DepartmentStatusFilter = "all" | "active" | "inactive";

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export function useDepartmentsViewModel() {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const repo = organizationCoreContainer.departmentRepository;

  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState("");
  const [statusFilter, setStatusFilter] = useState<DepartmentStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [detailDepartment, setDetailDepartment] = useState<Department | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [deletingDepartment, setDeletingDepartment] = useState<Department | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isActiveParam =
    statusFilter === "active" ? true : statusFilter === "inactive" ? false : undefined;

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setBranchId("");
    setDetailDepartment(null);
    setIsDetailOpen(false);
    setDeletingDepartment(null);
    setPage(1);
  }, [tenantId]);

  const departmentsQuery = useQuery<DepartmentPagedResult>({
    queryKey: [
      "organization-departments",
      tenantScope,
      page,
      pageSize,
      search,
      branchId,
      statusFilter,
    ],
    queryFn: () =>
      repo.getAll({
        page,
        pageSize,
        search: search.trim() || undefined,
        branchId: branchId || undefined,
        isActive: isActiveParam,
      }),
  });

  const branchesQuery = useQuery<DepartmentBranchOption[]>({
    queryKey: ["organization-branches-options", tenantScope],
    queryFn: () => repo.getBranches(),
    staleTime: 5 * 60 * 1000,
  });

  const parentOptionsQuery = useQuery<DepartmentPagedResult>({
    queryKey: ["organization-departments-options", tenantScope],
    queryFn: () => repo.getAll({ page: 1, pageSize: 100 }),
    staleTime: 2 * 60 * 1000,
  });

  const detailDepartmentId = detailDepartment ? detailDepartment.id : "";
  const detailQuery = useQuery<Department>({
    queryKey: ["organization-department", tenantScope, detailDepartmentId],
    queryFn: () => repo.getById(detailDepartmentId),
    enabled: isDetailOpen && detailDepartmentId.length > 0,
  });

  const invalidateDepartments = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["organization-departments", tenantScope] }),
      queryClient.invalidateQueries({
        queryKey: ["organization-departments-options", tenantScope],
      }),
      queryClient.invalidateQueries({ queryKey: ["organization-department", tenantScope] }),
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "options", "departments"] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateDepartmentPayload) => repo.create(payload),
    onSuccess: async () => {
      setFormError(null);
      setActionError(null);
      setIsFormOpen(false);
      setEditingDepartment(null);
      await invalidateDepartments();
    },
    onError: (err) => {
      setFormError(extractErrorMessage(err, "Failed to create department."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDepartmentPayload }) =>
      repo.update(id, payload),
    onSuccess: async () => {
      setFormError(null);
      setActionError(null);
      setIsFormOpen(false);
      setEditingDepartment(null);
      await invalidateDepartments();
    },
    onError: (err) => {
      setFormError(extractErrorMessage(err, "Failed to update department."));
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      repo.setStatus(id, isActive),
    onSuccess: async () => {
      setActionError(null);
      await invalidateDepartments();
    },
    onError: (err) => {
      setActionError(extractErrorMessage(err, "Failed to update department status."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => repo.delete(id),
    onSuccess: async () => {
      setActionError(null);
      setDeletingDepartment(null);
      await invalidateDepartments();
    },
    onError: (err) => {
      setDeletingDepartment(null);
      setActionError(extractErrorMessage(err, "Failed to delete department."));
    },
  });

  const branches = branchesQuery.data ?? [];
  const allDepartmentOptions = parentOptionsQuery.data?.items ?? [];

  // Enrich branchName / parentDepartmentName locally if backend list response omits them
  const rawDepartments = departmentsQuery.data?.items ?? [];
  const departments = rawDepartments.map((dept) => {
    let enriched = dept;
    if (!dept.branchName && dept.branchId) {
      const matchedBranch = branches.find((b) => b.id === dept.branchId);
      if (matchedBranch) {
        enriched = enriched.copyWith({ branchName: matchedBranch.name });
      }
    }
    if (!dept.parentDepartmentName && dept.parentDepartmentId) {
      const matchedParent = allDepartmentOptions.find((p) => p.id === dept.parentDepartmentId);
      if (matchedParent) {
        enriched = enriched.copyWith({
          parentDepartmentName: matchedParent.nameEn || matchedParent.name,
        });
      }
    }
    return enriched;
  });

  const openCreateDialog = () => {
    setEditingDepartment(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditDialog = (department: Department) => {
    setEditingDepartment(department);
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeFormDialog = () => {
    setIsFormOpen(false);
    setEditingDepartment(null);
    setFormError(null);
  };

  const openDetailDialog = (department: Department) => {
    setDetailDepartment(department);
    setIsDetailOpen(true);
  };

  const closeDetailDialog = () => {
    setIsDetailOpen(false);
    setDetailDepartment(null);
  };

  const handleResetFilters = () => {
    setSearch("");
    setBranchId("");
    setStatusFilter("all");
    setPage(1);
  };

  const resolvedDetailDepartment = detailQuery.data ?? detailDepartment;

  return {
    // Filters & Pagination
    search,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    branchId,
    setBranchId: (val: string) => {
      setBranchId(val);
      setPage(1);
    },
    statusFilter,
    setStatusFilter: (val: DepartmentStatusFilter) => {
      setStatusFilter(val);
      setPage(1);
    },
    page,
    setPage,
    pageSize,
    handleResetFilters,

    // Data
    departments,
    totalCount: departmentsQuery.data?.totalCount ?? 0,
    totalPages: departmentsQuery.data?.totalPages ?? 1,
    isLoading: departmentsQuery.isLoading,
    isError: departmentsQuery.isError,
    queryError: departmentsQuery.error
      ? extractErrorMessage(departmentsQuery.error, "Failed to load departments.")
      : null,
    refetch: departmentsQuery.refetch,

    // Options
    branches,
    isLoadingBranches: branchesQuery.isLoading,
    parentDepartmentOptions: allDepartmentOptions,

    // Create / Edit Dialog
    isFormOpen,
    editingDepartment,
    formError,
    setFormError,
    openCreateDialog,
    openEditDialog,
    closeFormDialog,

    // Detail Dialog
    isDetailOpen,
    detailDepartment: resolvedDetailDepartment,
    isLoadingDetail: detailQuery.isLoading,
    openDetailDialog,
    closeDetailDialog,

    // Delete Dialog
    deletingDepartment,
    setDeletingDepartment,

    // Action error banner
    actionError,
    clearActionError: () => setActionError(null),

    // Mutations
    createDepartment: (payload: CreateDepartmentPayload) => createMutation.mutateAsync(payload),
    updateDepartment: (id: string, payload: UpdateDepartmentPayload) =>
      updateMutation.mutateAsync({ id, payload }),
    toggleStatus: (department: Department) =>
      toggleStatusMutation.mutateAsync({ id: department.id, isActive: !department.isActive }),
    deleteDepartment: (id: string) => deleteMutation.mutateAsync(id),
    isSubmittingForm: createMutation.isPending || updateMutation.isPending,
    isTogglingStatus: toggleStatusMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
