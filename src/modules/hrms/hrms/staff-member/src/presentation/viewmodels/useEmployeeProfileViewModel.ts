"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "@core/routing/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { fromDateInputValue } from "@core/common/utils";
import { hrmsContainer } from "../../../../di";
import type { StaffMember } from "../../domain/entities/StaffMember";
import type { EmploymentLifecycleChange } from "../../domain/entities/EmploymentLifecycleChange";
import type { OptionItem } from "../../domain/interfaces/IStaffMemberService";
import {
  validateHrmsPhone,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";
import { useEmployeeContracts } from "./useEmployeeContracts";
import { useEmployeePersonalRecord } from "./useEmployeePersonalRecord";
import { useEmployeeDocuments } from "./useEmployeeDocuments";
import { useEmployeeLeaves } from "./useEmployeeLeaves";
import { useEmployeeCompensation } from "./useEmployeeCompensation";
import { useEmployeeLifecycle } from "./useEmployeeLifecycle";
import { useEmployeeDepartments } from "./useEmployeeDepartments";
import { useLayoutEffect, useEffectEvent } from "react";
export interface EditEmployeeFormData {
  fullName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  hireDate: string;
  homeBranchId: string;
  primaryDepartmentId: string;
  additionalDepartmentIds: string[];
  jobDefinitionId: string;
  jobGradeId: string;
  directManagerId: string;
  status: string;
}

async function readEmployee(repo: typeof hrmsContainer.staffMemberRepository, id: string) {
  try {
    return { data: await repo.getById(id) } as const;
  } catch (error) {
    return { error } as const;
  }
}

function employeeForm(data: StaffMember): EditEmployeeFormData {
  return {
    fullName: data.fullName || data.displayName || "",
    firstName: data.firstName || "",
    lastName: data.lastName || "",
    email: data.email || "",
    phone: data.phone || "",
    hireDate: data.hireDate ? data.hireDate.split("T")[0] : "",
    homeBranchId: data.homeBranchId || "",
    primaryDepartmentId: data.primaryDepartmentId || "",
    additionalDepartmentIds: data.additionalDepartmentIds || [],
    jobDefinitionId: data.jobDefinitionId || "",
    jobGradeId: data.jobGradeId || "",
    directManagerId: data.directManagerId || "",
    status: data.status || "Active",
  };
}
function resolveProfileNames(
  employee: StaffMember | null,
  branches: OptionItem[],
  departments: OptionItem[],
  jobDefinitions: OptionItem[],
  jobGrades: OptionItem[],
  managers: OptionItem[],
) {
  if (!employee) return null;
  const updates: Record<string, unknown> = {};

  if (
    (!employee.homeBranchName || employee.homeBranchName === "—") &&
    employee.homeBranchId &&
    branches.length > 0
  ) {
    const b = branches.find((item) => item.id === employee.homeBranchId);
    if (b) updates.homeBranchName = b.name;
  }

  if (
    (!employee.primaryDepartmentName || employee.primaryDepartmentName === "—") &&
    employee.primaryDepartmentId &&
    departments.length > 0
  ) {
    const d = departments.find((item) => item.id === employee.primaryDepartmentId);
    if (d) {
      updates.primaryDepartmentName = d.name;
      updates.primaryDepartmentNameEn = d.nameEn ?? d.name;
      updates.primaryDepartmentNameAr = d.nameAr ?? null;
    }
  }

  if (
    (!employee.jobTitle || employee.jobTitle === "—") &&
    employee.jobDefinitionId &&
    jobDefinitions.length > 0
  ) {
    const jd = jobDefinitions.find((item) => item.id === employee.jobDefinitionId);
    if (jd) updates.jobTitle = jd.name;
  }

  if (
    (!employee.jobGradeLabel || employee.jobGradeLabel === "—") &&
    employee.jobGradeId &&
    jobGrades.length > 0
  ) {
    const jg = jobGrades.find((item) => item.id === employee.jobGradeId);
    if (jg) updates.jobGradeLabel = jg.name;
  }

  if (
    (!employee.directManagerName || employee.directManagerName === "—") &&
    employee.directManagerId &&
    managers.length > 0
  ) {
    const mgr = managers.find((item) => item.id === employee.directManagerId);
    if (mgr) updates.directManagerName = mgr.name;
  }

  return Object.keys(updates).length ? employee.copyWith(updates) : employee;
}
export function useEmployeeProfileViewModel(id: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const { language, t } = useI18n();
  const repo = hrmsContainer.staffMemberRepository;
  const [record, setEmployee] = useState<StaffMember | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    | "overview"
    | "employment"
    | "history"
    | "contracts"
    | "personal"
    | "documents"
    | "leaves"
    | "compensation"
  >("overview");

  const {
    data: history = [],
    isFetching: isLoadingHistory,
    refetch: refreshHistory,
  } = useQuery<EmploymentLifecycleChange[]>({
    queryKey: ["hrms", tenantScope, "employee-history", id],
    queryFn: () => repo.getHistory(id),
    enabled: Boolean(id) && activeTab === "history",
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  // Edit State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Options (loaded lazily when an edit or lifecycle dialog opens)
  const [branches, setBranches] = useState<OptionItem[]>([]);
  const [jobDefinitions, setJobDefinitions] = useState<OptionItem[]>([]);
  const [jobGrades, setJobGrades] = useState<OptionItem[]>([]);
  const [managers, setManagers] = useState<OptionItem[]>([]);
  const optionsLoadedForTenantRef = useRef<string | null>(null);
  const [needsLookupOptions, setNeedsLookupOptions] = useState(false);

  // Edit Form
  const [formData, setFormData] = useState<EditEmployeeFormData>({
    fullName: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    hireDate: "",
    homeBranchId: "",
    primaryDepartmentId: "",
    additionalDepartmentIds: [],
    jobDefinitionId: "",
    jobGradeId: "",
    directManagerId: "",
    status: "Active",
  });

  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const isCurrent = useCallback(() => mounted.current, []);
  const departments = useEmployeeDepartments(isEditOpen ? formData.homeBranchId : "");
  const latestProfileRequest = useRef(0);
  const requestEmployee = useCallback(async () => {
    if (!id || !isCurrent()) return;
    const request = ++latestProfileRequest.current;

    return readEmployee(repo, id).then((result) => {
      if (request !== latestProfileRequest.current || !isCurrent()) return;
      if ("error" in result) {
        setError(
          result.error instanceof Error
            ? result.error.message
            : t("staffMember.profileErrors.load"),
        );
      } else {
        setEmployee(result.data);
        setFormData(employeeForm(result.data));
      }
      setIsLoading(false);
    });
  }, [id, repo, isCurrent, t]);

  const loadHistory = useCallback(async () => {
    if (id && isCurrent()) await refreshHistory();
  }, [id, isCurrent, refreshHistory]);
  const loadEmployee = useCallback(async () => {
    if (!id || !isCurrent()) return;
    setIsLoading(true);
    setError(null);
    await requestEmployee();
  }, [id, isCurrent, requestEmployee]);
  // Re-render translations without refetching a profile over an unsaved draft.
  const fetchProfile = useEffectEvent(() => {
    void requestEmployee();
  });
  useEffect(() => {
    fetchProfile();
  }, [id, tenantId]);
  // Load lookup options lazily when an edit or lifecycle modal needs them (avoids 5 eager requests on view).
  useEffect(() => {
    if (!needsLookupOptions) return;
    const scopeKey = `${tenantScope}:${id}`;
    if (optionsLoadedForTenantRef.current === scopeKey) return;
    optionsLoadedForTenantRef.current = scopeKey;

    const loadOptions = async () => {
      try {
        const [branchList, jobDefList, jobGradeList, mgrList] = await Promise.all([
          repo.getBranchOptions(),
          repo.getJobDefinitionOptions(),
          repo.getJobGradeOptions(),
          repo.getManagerOptions(),
        ]);
        if (!isCurrent()) return;
        setBranches(branchList);
        setJobDefinitions(jobDefList);
        setJobGrades(jobGradeList);
        setManagers(mgrList.filter((m: OptionItem) => m.id !== id));
      } catch (err) {
        optionsLoadedForTenantRef.current = null;
        console.error("Failed to load options:", err);
      }
    };

    void loadOptions();
  }, [needsLookupOptions, tenantScope, id, repo, isCurrent]);

  const employee = resolveProfileNames(
    record,
    branches,
    departments,
    jobDefinitions,
    jobGrades,
    managers,
  );
  const openEditModal = useCallback(() => {
    if (employee) {
      setFormData(employeeForm(employee));
    }
    setSaveError(null);
    setIsEditOpen(true);
  }, [employee]);

  const handleBranchChange = (branchId: string) => {
    setFormData((prev) => ({
      ...prev,
      homeBranchId: branchId,
      primaryDepartmentId: "",
      additionalDepartmentIds: [],
    }));
  };

  const handleAdditionalDepartmentToggle = (deptId: string) => {
    setFormData((prev) => {
      const exists = prev.additionalDepartmentIds.includes(deptId);
      const updated = exists
        ? prev.additionalDepartmentIds.filter((d) => d !== deptId)
        : [...prev.additionalDepartmentIds, deptId];
      return { ...prev, additionalDepartmentIds: updated };
    });
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!employee) return;

    if (!formData.fullName.trim() && (!formData.firstName.trim() || !formData.lastName.trim())) {
      setSaveError(t("staffMember.profileErrors.legalName"));
      return;
    }

    const phoneValidation = validateHrmsPhone(formData.phone.trim() || null);
    if (!phoneValidation.isValid) {
      setSaveError(getValidationErrorText(phoneValidation, language));
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      const updatedFullName = formData.fullName.trim() || null;
      const initialFullName = (
        employee.fullName ||
        `${employee.firstName ?? ""} ${employee.lastName ?? ""}`.trim()
      ).trim();
      const fullNameChanged = (updatedFullName ?? "") !== initialFullName;
      let updatedFirstName = formData.firstName.trim() || updatedFullName || null;
      let updatedLastName = formData.lastName.trim() || null;
      if (fullNameChanged && updatedFullName) {
        const splitIdx = updatedFullName.indexOf(" ");
        updatedFirstName = splitIdx > 0 ? updatedFullName.slice(0, splitIdx).trim() : updatedFullName;
        updatedLastName = splitIdx > 0 ? updatedFullName.slice(splitIdx + 1).trim() : "";
      }

      const filteredAdditionalDepartmentIds = formData.additionalDepartmentIds.filter(
        (deptId) => deptId !== formData.primaryDepartmentId,
      );

      const initialHireDate = employee.hireDate ? employee.hireDate.split("T")[0] : "";
      const hireDateChanged = formData.hireDate !== initialHireDate;
      const nextHireDateIso = hireDateChanged
        ? formData.hireDate
          ? fromDateInputValue(formData.hireDate)
          : null
        : employee.hireDate;

      const nextIsActive = !["Inactive", "Ended", "Terminated"].includes(formData.status);

      await repo.update(employee.id, {
        fullName: updatedFullName,
        firstName: updatedFirstName,
        lastName: updatedLastName,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() ? (phoneValidation.normalized ?? "") : "",
        ...(hireDateChanged ? { hireDate: nextHireDateIso } : {}),
        homeBranchId: formData.homeBranchId || "",
        primaryDepartmentId: formData.primaryDepartmentId || "",
        additionalDepartmentIds: filteredAdditionalDepartmentIds,
        jobDefinitionId: formData.jobDefinitionId || "",
        jobGradeId: formData.jobGradeId || "",
        directManagerId: formData.directManagerId || "",
        status: formData.status,
        isActive: nextIsActive,
        rowVersion: employee.rowVersion ?? null,
      });

      const selectedBranch = branches.find((b) => b.id === formData.homeBranchId);
      const selectedDept = formData.primaryDepartmentId
        ? departments.find((d) => d.id === formData.primaryDepartmentId)
        : undefined;
      const selectedAdditionalDeptNames = filteredAdditionalDepartmentIds
        .map((deptId) => departments.find((d) => d.id === deptId)?.name)
        .filter((name): name is string => Boolean(name));
      const selectedJobDef = jobDefinitions.find((j) => j.id === formData.jobDefinitionId);
      const selectedGrade = jobGrades.find((g) => g.id === formData.jobGradeId);
      const selectedMgr = managers.find((m) => m.id === formData.directManagerId);

      if (!isCurrent()) return;
      // 1. Synchronize TanStack Query employee directory caches immediately for zero-latency UI
      queryClient.setQueriesData<{ items: StaffMember[]; totalCount: number }>(
        { queryKey: ["employees", tenantScope] },
        (old) => {
          if (!old || !Array.isArray(old.items)) return old;
          return {
            ...old,
            items: old.items.map((item) =>
              item.id === employee.id
                ? item.copyWith({
                    fullName: updatedFullName,
                    firstName: updatedFirstName,
                    lastName: updatedLastName,
                    email: formData.email.trim() || null,
                    phone: formData.phone.trim()
                      ? (phoneValidation.normalized ?? formData.phone.trim())
                      : null,
                    hireDate: nextHireDateIso,
                    homeBranchId: formData.homeBranchId || null,
                    homeBranchName: formData.homeBranchId
                      ? (selectedBranch?.name ?? item.homeBranchName)
                      : null,
                    primaryDepartmentId: formData.primaryDepartmentId || null,
                    primaryDepartmentName: formData.primaryDepartmentId
                      ? (selectedDept?.name ?? item.primaryDepartmentName)
                      : null,
                    primaryDepartmentNameEn: formData.primaryDepartmentId
                      ? (selectedDept?.nameEn ?? selectedDept?.name ?? item.primaryDepartmentNameEn)
                      : null,
                    primaryDepartmentNameAr: formData.primaryDepartmentId
                      ? (selectedDept?.nameAr ?? item.primaryDepartmentNameAr)
                      : null,
                    additionalDepartmentIds: filteredAdditionalDepartmentIds,
                    additionalDepartmentNames: selectedAdditionalDeptNames,
                    jobDefinitionId: formData.jobDefinitionId || null,
                    jobTitle: formData.jobDefinitionId
                      ? (selectedJobDef?.name ?? item.jobTitle)
                      : null,
                    jobGradeId: formData.jobGradeId || null,
                    jobGradeLabel: formData.jobGradeId
                      ? (selectedGrade?.name ?? item.jobGradeLabel)
                      : null,
                    directManagerId: formData.directManagerId || null,
                    directManagerName: formData.directManagerId
                      ? (selectedMgr?.name ?? item.directManagerName)
                      : null,
                    status: formData.status,
                    isActive: formData.status === "Active",
                  })
                : item,
            ),
          };
        },
      );

      // 2. Invalidate this tenant’s employee queries so background refetch confirms server persistence
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["hrms-overview", tenantScope],
        refetchType: "all",
      });
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["hrms", tenantScope, "options", "managers"],
      });

      setIsEditOpen(false);
      await loadEmployee();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t("staffMember.profileErrors.save");
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const lifecycle = useEmployeeLifecycle(
    employee,
    tenantScope,
    loadEmployee,
    activeTab === "history" ? loadHistory : undefined,
    isCurrent,
  );
  useEffect(() => {
    if (
      isEditOpen ||
      lifecycle.isTransferOpen ||
      lifecycle.isJobChangeOpen ||
      lifecycle.isManagerChangeOpen
    ) {
      setNeedsLookupOptions(true);
    }
  }, [
    isEditOpen,
    lifecycle.isTransferOpen,
    lifecycle.isJobChangeOpen,
    lifecycle.isManagerChangeOpen,
  ]);
  const transferDepartments = useEmployeeDepartments(
    lifecycle.isTransferOpen ? lifecycle.transferForm.newHomeBranchId : "",
  );
  const contracts = useEmployeeContracts(id, isCurrent, employee);
  const personal = useEmployeePersonalRecord(id, isCurrent);
  const documents = useEmployeeDocuments(id, isCurrent);
  const leaves = useEmployeeLeaves(id, isCurrent);
  const pay = useEmployeeCompensation(id, isCurrent);
  const fetchTab = useEffectEvent(() => {
    switch (activeTab) {
      case "contracts":
        void contracts.loadContracts();
        break;
      case "personal":
        void personal.loadPersonalRecord();
        break;
      case "documents":
        void documents.loadDocuments();
        break;
      case "leaves":
        void leaves.loadLeaves();
        break;
      case "compensation":
        void contracts.loadContracts();
        void pay.loadCompensation();
        void pay.loadCompensationComponents();
        break;
    }
  });
  useEffect(() => {
    fetchTab();
  }, [activeTab, id, tenantId]);
  return {
    employee,
    isLoading,
    error,
    activeTab,
    setActiveTab,
    history,
    isLoadingHistory,
    loadHistory,
    isEditOpen,
    setIsEditOpen,
    openEditModal,
    isSaving,
    saveError,
    setSaveError,
    branches,
    departments,
    transferDepartments,
    jobDefinitions,
    jobGrades,
    managers,
    formData,
    setFormData,
    handleBranchChange,
    handleAdditionalDepartmentToggle,
    handleSave,
    loadEmployee,
    backToDirectory: () => {
      router.push("/hrms/employees");
      router.refresh();
    },

    ...lifecycle,
    ...contracts,
    ...personal,
    ...documents,
    ...leaves,
    ...pay,
  };
}
