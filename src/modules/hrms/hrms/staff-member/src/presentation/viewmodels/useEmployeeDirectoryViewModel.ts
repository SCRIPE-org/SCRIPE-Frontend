"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "@core/routing/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { hrmsContainer } from "../../../../di";
import type { OptionItem } from "../../domain/interfaces/IStaffMemberService";

function normalizeStatusFilter(raw: string | null): string {
  if (!raw) return "";
  switch (raw.trim().toLowerCase()) {
    case "active":
      return "Active";
    case "inactive":
      return "Inactive";
    case "onleave":
      return "OnLeave";
    case "terminated":
      return "Terminated";
    case "ended":
      return "Ended";
    case "pendingstart":
      return "PendingStart";
    case "probation":
      return "Probation";
    default:
      return raw.trim();
  }
}

export interface EmployeeDirectoryFilters {
  search: string;
  homeBranchId: string;
  primaryDepartmentId: string;
  status: string;
  page: number;
  pageSize: number;
  sortBy: string;
  sortDirection: "asc" | "desc";
}

export function useEmployeeDirectoryViewModel() {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const searchParams = useSearchParams();
  const repo = hrmsContainer.staffMemberRepository;

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [homeBranchId, setHomeBranchId] = useState(() => searchParams.get("homeBranchId") ?? "");
  const [primaryDepartmentId, setPrimaryDepartmentId] = useState(
    () => searchParams.get("primaryDepartmentId") ?? "",
  );
  const [status, setStatus] = useState(() => normalizeStatusFilter(searchParams.get("status")));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState("firstName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setHomeBranchId("");
    setPrimaryDepartmentId("");
    setDeletingId(null);
    setPage(1);
  }, [tenantId]);

  // 1. Employees List Query
  const employeesQuery = useQuery({
    queryKey: [
      "employees",
      tenantScope,
      page,
      pageSize,
      search,
      homeBranchId,
      primaryDepartmentId,
      status,
      sortBy,
      sortDirection,
    ],
    queryFn: () =>
      repo.getAll({
        page,
        pageSize,
        search: search.trim() || undefined,
        homeBranchId: homeBranchId || undefined,
        primaryDepartmentId: primaryDepartmentId || undefined,
        status: status || undefined,
        sortBy,
        sortDirection,
      }),
  });

  // 2. Branch Options Query
  const branchOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "branches"],
    queryFn: () => repo.getBranchOptions(),
    staleTime: 5 * 60 * 1000,
  });

  // 3. Department Options Query (include inactive so directory filters retain historical assignments)
  const departmentOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "departments", homeBranchId, "include-inactive"],
    queryFn: () => repo.getDepartmentOptions(homeBranchId || undefined, false),
    staleTime: 5 * 60 * 1000,
  });

  // 4. Job Definitions Options Query
  const jobDefinitionOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "job-definitions"],
    queryFn: () => repo.getJobDefinitionOptions(),
    staleTime: 5 * 60 * 1000,
  });

  // 5. Job Grades Options Query
  const jobGradeOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "job-grades"],
    queryFn: () => repo.getJobGradeOptions(),
    staleTime: 5 * 60 * 1000,
  });

  // 6. Direct Manager Options Query
  const managerOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "managers"],
    queryFn: () => repo.getManagerOptions(),
    staleTime: 2 * 60 * 1000,
  });

  // 7. Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => repo.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees", tenantScope] });
      setDeletingId(null);
    },
  });

  const handleResetFilters = () => {
    setSearch("");
    setHomeBranchId("");
    setPrimaryDepartmentId("");
    setStatus("");
    setPage(1);
  };

  const handleBranchChange = (newBranchId: string) => {
    setHomeBranchId(newBranchId);
    setPrimaryDepartmentId(""); // Reset department when branch changes
    setPage(1);
  };

  return {
    // State & Setters
    search,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    homeBranchId,
    setHomeBranchId: handleBranchChange,
    primaryDepartmentId,
    setPrimaryDepartmentId: (val: string) => {
      setPrimaryDepartmentId(val);
      setPage(1);
    },
    status,
    setStatus: (val: string) => {
      setStatus(val);
      setPage(1);
    },
    page,
    setPage,
    pageSize,
    setPageSize,
    sortBy,
    setSortBy,
    sortDirection,
    setSortDirection,
    handleResetFilters,

    // Dialog state
    isQuickAddOpen,
    setIsQuickAddOpen,
    deletingId,
    setDeletingId,

    // Data & Queries
    employees: (employeesQuery.data?.items ?? []).map((emp) => {
      let enriched = emp;
      if (
        (!emp.homeBranchName || emp.homeBranchName === "—") &&
        emp.homeBranchId &&
        branchOptionsQuery.data
      ) {
        const branch = branchOptionsQuery.data.find((b) => b.id === emp.homeBranchId);
        if (branch) {
          enriched = enriched.copyWith({ homeBranchName: branch.name });
        }
      }
      if (
        (!emp.primaryDepartmentName || emp.primaryDepartmentName === "—") &&
        emp.primaryDepartmentId &&
        departmentOptionsQuery.data
      ) {
        const dept = departmentOptionsQuery.data.find((d) => d.id === emp.primaryDepartmentId);
        if (dept) {
          enriched = enriched.copyWith({
            primaryDepartmentName: dept.name,
            primaryDepartmentNameEn: dept.nameEn ?? dept.name,
            primaryDepartmentNameAr: dept.nameAr ?? null,
          });
        }
      }
      return enriched;
    }),
    totalCount: employeesQuery.data?.totalCount ?? 0,
    totalPages: employeesQuery.data?.totalPages ?? 1,
    isLoading: employeesQuery.isLoading,
    isError: employeesQuery.isError,
    refetch: employeesQuery.refetch,

    // Lookup Options
    branchOptions: branchOptionsQuery.data ?? [],
    departmentOptions: departmentOptionsQuery.data ?? [],
    jobDefinitionOptions: jobDefinitionOptionsQuery.data ?? [],
    jobGradeOptions: jobGradeOptionsQuery.data ?? [],
    managerOptions: managerOptionsQuery.data ?? [],

    // Actions
    loadBranchDepartments: (branchId: string) => repo.getDepartmentOptions(branchId, true),
    createEmployee: async (payload: Record<string, unknown>) => {
      const newId = await repo.create(payload);
      queryClient.invalidateQueries({ queryKey: ["employees", tenantScope] });
      queryClient.invalidateQueries({ queryKey: ["hrms-overview", tenantScope] });
      return newId;
    },
    deleteEmployee: (id: string) => deleteMutation.mutateAsync(id),
    isDeleting: deleteMutation.isPending,
  };
}
