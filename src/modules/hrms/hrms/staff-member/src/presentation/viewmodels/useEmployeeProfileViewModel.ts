"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { sanitizeFilename } from "@core/common/sanitize";
import { hrmsContainer } from "../../../../di";
import type { StaffMember } from "../../domain/entities/StaffMember";
import type { EmploymentLifecycleChange } from "../../domain/entities/EmploymentLifecycleChange";
import { EmploymentContract, ContractType } from "../../domain/entities/EmploymentContract";
import type { StaffPersonalRecord } from "../../domain/entities/StaffPersonalRecord";
import type { StaffDocument } from "../../domain/entities/StaffDocument";
import type { OptionItem } from "../../domain/interfaces/IStaffMemberService";
import type { LeaveBalance } from "../../../../leaves/src/domain/entities/LeaveBalance";
import type { LeaveRequest } from "../../../../leaves/src/domain/entities/LeaveRequest";
import type { LeaveType } from "../../../../leaves/src/domain/entities/LeaveType";
import type { CreateLeaveRequestPayload } from "../../../../leaves/src/domain/interfaces/ILeaveService";
import type {
  StaffCompensationSummary,
  RegisterCompensationRequestDto,
} from "../../domain/entities/CompensationRecord";
import type {
  CompensationComponentsSummary,
  CreateCompensationComponentRequestDto,
} from "../../domain/entities/CompensationComponent";
import type {
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
} from "../../data/models/CompensationComponentModels";
import {
  validateHrmsPhone,
  validateHrmsNationalId,
  validatePositiveMonetaryAmount,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";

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

export function useEmployeeProfileViewModel(id: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const { language, t } = useI18n();
  const { error: toastError } = useEnhancedToast();
  const repo = hrmsContainer.staffMemberRepository;
  const contractRepo = hrmsContainer.employmentContractRepository;
  const personalRecordRepo = hrmsContainer.personalRecordRepository;
  const documentRepo = hrmsContainer.staffDocumentRepository;
  const leaveRepo = hrmsContainer.leaveRepository;
  const compensationRepo = hrmsContainer.compensationRepository;
  const compensationComponentRepo = hrmsContainer.compensationComponentRepository;

  const [employee, setEmployee] = useState<StaffMember | null>(null);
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

  // Compensation State (Phase 05 Sprint 01)
  const [compensationSummary, setCompensationSummary] = useState<StaffCompensationSummary | null>(
    null,
  );
  const [isLoadingCompensation, setIsLoadingCompensation] = useState(false);
  const [compensationError, setCompensationError] = useState<string | null>(null);

  // Compensation Components State (Phase 05 Sprint 02)
  const [compensationComponentsSummary, setCompensationComponentsSummary] =
    useState<CompensationComponentsSummary | null>(null);
  const [isLoadingComponents, setIsLoadingComponents] = useState(false);
  const [componentsError, setComponentsError] = useState<string | null>(null);

  // History State
  const [history, setHistory] = useState<EmploymentLifecycleChange[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Edit State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Lifecycle Action Dialogs
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isJobChangeOpen, setIsJobChangeOpen] = useState(false);
  const [isManagerChangeOpen, setIsManagerChangeOpen] = useState(false);
  const [isProbationOpen, setIsProbationOpen] = useState(false);
  const [isTerminateOpen, setIsTerminateOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Lifecycle Action Form States
  const [transferForm, setTransferForm] = useState({
    newHomeBranchId: "",
    newPrimaryDepartmentId: "",
    newAdditionalDepartmentIds: [] as string[],
    effectiveDate: new Date().toISOString().split("T")[0],
    reason: "",
    notes: "",
  });

  const [jobChangeForm, setJobChangeForm] = useState({
    newJobDefinitionId: "",
    newJobGradeId: "",
    newJobTitle: "",
    effectiveDate: new Date().toISOString().split("T")[0],
    isPromotion: false,
    reason: "",
    notes: "",
  });

  const [managerChangeForm, setManagerChangeForm] = useState({
    newDirectManagerId: "",
    effectiveDate: new Date().toISOString().split("T")[0],
    reason: "",
    notes: "",
  });

  const [probationForm, setProbationForm] = useState({
    outcome: "Passed" as "Passed" | "Extended" | "Failed",
    newProbationEndDate: "",
    notes: "",
  });

  const [terminateForm, setTerminateForm] = useState({
    endDate: new Date().toISOString().split("T")[0],
    terminationReason: "Resignation",
    terminationNotes: "",
  });

  // Contracts State
  const [contracts, setContracts] = useState<EmploymentContract[]>([]);
  const [isLoadingContracts, setIsLoadingContracts] = useState(false);
  const [contractsError, setContractsError] = useState<string | null>(null);

  // Contract Action Dialogs
  const [isCreateContractOpen, setIsCreateContractOpen] = useState(false);
  const [isRenewContractOpen, setIsRenewContractOpen] = useState(false);
  const [isTerminateContractOpen, setIsTerminateContractOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<EmploymentContract | null>(null);
  const [isSubmittingContract, setIsSubmittingContract] = useState(false);
  const [contractActionError, setContractActionError] = useState<string | null>(null);

  const [createContractForm, setCreateContractForm] = useState({
    contractNumber: "",
    contractType: "FixedTerm" as ContractType,
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    signedDate: new Date().toISOString().split("T")[0],
    jobTitle: "",
    jobGradeId: "",
    legalEmployerName: "",
    workingHoursPerWeek: 40,
    noticePeriodDays: 30,
    baseSalary: "" as number | "",
    currency: "EGP",
    notes: "",
  });

  const [renewContractForm, setRenewContractForm] = useState({
    contractNumber: "",
    contractType: "FixedTerm" as ContractType,
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    signedDate: new Date().toISOString().split("T")[0],
    jobTitle: "",
    jobGradeId: "",
    legalEmployerName: "",
    workingHoursPerWeek: 40,
    noticePeriodDays: 30,
    baseSalary: "" as number | "",
    currency: "EGP",
    notes: "",
    amendmentReason: "",
  });

  const [terminateContractForm, setTerminateContractForm] = useState({
    terminationDate: new Date().toISOString().split("T")[0],
    reason: "",
  });

  // Options
  const [branches, setBranches] = useState<OptionItem[]>([]);
  const [departments, setDepartments] = useState<OptionItem[]>([]);
  const [transferDepartments, setTransferDepartments] = useState<OptionItem[]>([]);
  const [jobDefinitions, setJobDefinitions] = useState<OptionItem[]>([]);
  const [jobGrades, setJobGrades] = useState<OptionItem[]>([]);
  const [managers, setManagers] = useState<OptionItem[]>([]);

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

  const loadEmployee = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await repo.getById(id);
      setEmployee(data);
      // Prepopulate form data
      setFormData({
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
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load employee profile";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [id, repo]);

  const loadHistory = useCallback(async () => {
    if (!id) return;
    setIsLoadingHistory(true);
    try {
      const list = await repo.getHistory(id);
      setHistory(list);
    } catch (err) {
      console.error("Failed to load employee lifecycle history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [id, repo]);

  useEffect(() => {
    loadEmployee();
  }, [loadEmployee]);

  useEffect(() => {
    if (activeTab === "history") {
      loadHistory();
    }
  }, [activeTab, loadHistory]);

  const loadContracts = useCallback(async () => {
    if (!id) return;
    setIsLoadingContracts(true);
    setContractsError(null);
    try {
      const list = await contractRepo.getByStaffMemberId(id);
      setContracts(list);
    } catch (err: unknown) {
      setContractsError(err instanceof Error ? err.message : "Failed to load employment contracts");
    } finally {
      setIsLoadingContracts(false);
    }
  }, [id, contractRepo]);

  useEffect(() => {
    if (activeTab === "contracts") {
      loadContracts();
    }
  }, [activeTab, loadContracts]);

  // Load common lookup options
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [branchList, jobDefList, jobGradeList, mgrList] = await Promise.all([
          repo.getBranchOptions(),
          repo.getJobDefinitionOptions(),
          repo.getJobGradeOptions(),
          repo.getManagerOptions(),
        ]);
        setBranches(branchList);
        setJobDefinitions(jobDefList);
        setJobGrades(jobGradeList);
        setManagers(mgrList.filter((m: OptionItem) => m.id !== id));
      } catch (err) {
        console.error("Failed to load options:", err);
      }
    };

    loadOptions();
  }, [id, repo]);

  // Fallback name resolutions from loaded options if unpopulated in profile
  useEffect(() => {
    if (!employee) return;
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

    if (Object.keys(updates).length > 0) {
      setEmployee((prev) => (prev ? prev.copyWith(updates) : null));
    }
  }, [branches, departments, jobDefinitions, jobGrades, managers, employee]);

  // Load departments filtered by edit form branch
  useEffect(() => {
    if (!formData.homeBranchId) {
      setDepartments([]);
      return;
    }
    const loadDepts = async () => {
      try {
        const deptList = await repo.getDepartmentOptions(formData.homeBranchId, true);
        setDepartments(deptList);
      } catch (err) {
        console.error("Failed to load departments for branch:", err);
        setDepartments([]);
      }
    };
    loadDepts();
  }, [formData.homeBranchId, repo]);

  // Load departments filtered by transfer target branch
  useEffect(() => {
    if (!transferForm.newHomeBranchId) {
      setTransferDepartments([]);
      return;
    }
    const loadDepts = async () => {
      try {
        const deptList = await repo.getDepartmentOptions(transferForm.newHomeBranchId, true);
        setTransferDepartments(deptList);
      } catch (err) {
        console.error("Failed to load departments for transfer branch:", err);
        setTransferDepartments([]);
      }
    };
    loadDepts();
  }, [transferForm.newHomeBranchId, repo]);

  const openEditModal = useCallback(() => {
    if (employee) {
      setFormData({
        fullName: employee.fullName || employee.displayName || "",
        firstName: employee.firstName || "",
        lastName: employee.lastName || "",
        email: employee.email || "",
        phone: employee.phone || "",
        hireDate: employee.hireDate ? employee.hireDate.split("T")[0] : "",
        homeBranchId: employee.homeBranchId || "",
        primaryDepartmentId: employee.primaryDepartmentId || "",
        additionalDepartmentIds: employee.additionalDepartmentIds || [],
        jobDefinitionId: employee.jobDefinitionId || "",
        jobGradeId: employee.jobGradeId || "",
        directManagerId: employee.directManagerId || "",
        status: employee.status || "Active",
      });
    }
    setSaveError(null);
    setIsEditOpen(true);
  }, [employee]);

  const openTransferModal = useCallback(() => {
    setActionError(null);
    setTransferForm({
      newHomeBranchId: employee?.homeBranchId || "",
      newPrimaryDepartmentId: "",
      newAdditionalDepartmentIds: [],
      effectiveDate: new Date().toISOString().split("T")[0],
      reason: "",
      notes: "",
    });
    setIsTransferOpen(true);
  }, [employee]);

  const handleTransferAdditionalDepartmentToggle = (deptId: string) => {
    setTransferForm((prev) => {
      const exists = prev.newAdditionalDepartmentIds.includes(deptId);
      const updated = exists
        ? prev.newAdditionalDepartmentIds.filter((d) => d !== deptId)
        : [...prev.newAdditionalDepartmentIds, deptId];
      return { ...prev, newAdditionalDepartmentIds: updated };
    });
  };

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
      setSaveError(
        language === "ar" ? "الاسم القانوني الكامل مطلوب." : "Full Legal Name is required.",
      );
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
      const updatedFirstName = formData.firstName.trim() || updatedFullName || null;
      const updatedLastName = formData.lastName.trim() || null;

      const filteredAdditionalDepartmentIds = formData.additionalDepartmentIds.filter(
        (deptId) => deptId !== formData.primaryDepartmentId,
      );

      await repo.update(employee.id, {
        fullName: updatedFullName,
        firstName: updatedFirstName,
        lastName: updatedLastName,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() ? (phoneValidation.normalized ?? "") : "",
        hireDate: formData.hireDate ? new Date(formData.hireDate).toISOString() : null,
        homeBranchId: formData.homeBranchId || "",
        primaryDepartmentId: formData.primaryDepartmentId || "",
        additionalDepartmentIds: filteredAdditionalDepartmentIds,
        jobDefinitionId: formData.jobDefinitionId || "",
        jobGradeId: formData.jobGradeId || "",
        directManagerId: formData.directManagerId || "",
        status: formData.status,
        isActive: formData.status === "Active",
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

      // 1. Synchronize TanStack Query employee directory caches immediately for zero-latency UI
      queryClient.setQueriesData<{ items: StaffMember[]; totalCount: number }>(
        { queryKey: ["employees"] },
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
                    phone: formData.phone.trim() || null,
                    hireDate: formData.hireDate ? new Date(formData.hireDate).toISOString() : null,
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

      // 2. Invalidate all ["employees"] queries so background refetch confirms server persistence
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await queryClient.invalidateQueries({
        queryKey: ["hrms-overview", tenantScope],
        refetchType: "all",
      });
      await queryClient.invalidateQueries({
        queryKey: ["hrms", tenantScope, "options", "managers"],
      });

      setIsEditOpen(false);
      await loadEmployee();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save profile changes";
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  // Lifecycle Action Handlers
  const handleExecuteTransfer = async () => {
    if (!employee || !transferForm.newHomeBranchId) {
      setActionError("Target home branch is required.");
      return;
    }
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      const filteredTransferAdditionalIds = transferForm.newAdditionalDepartmentIds.filter(
        (deptId) => deptId !== transferForm.newPrimaryDepartmentId,
      );
      await repo.transfer(employee.id, {
        newHomeBranchId: transferForm.newHomeBranchId,
        newPrimaryDepartmentId: transferForm.newPrimaryDepartmentId || null,
        newAdditionalDepartmentIds: filteredTransferAdditionalIds,
        effectiveDate: new Date(transferForm.effectiveDate).toISOString(),
        reason: transferForm.reason.trim() || null,
        notes: transferForm.notes.trim() || null,
      });
      setIsTransferOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await queryClient.invalidateQueries({
        queryKey: ["hrms-overview", tenantScope],
        refetchType: "all",
      });
      await loadEmployee();
      if (activeTab === "history") await loadHistory();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to transfer employee");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleExecuteJobChange = async () => {
    if (!employee) return;
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      await repo.changeJob(employee.id, {
        newJobDefinitionId: jobChangeForm.newJobDefinitionId || null,
        newJobGradeId: jobChangeForm.newJobGradeId || null,
        newJobTitle: jobChangeForm.newJobTitle.trim() || null,
        effectiveDate: new Date(jobChangeForm.effectiveDate).toISOString(),
        isPromotion: jobChangeForm.isPromotion,
        reason: jobChangeForm.reason.trim() || null,
        notes: jobChangeForm.notes.trim() || null,
      });
      setIsJobChangeOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await loadEmployee();
      if (activeTab === "history") await loadHistory();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to change job");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleExecuteManagerChange = async () => {
    if (!employee) return;
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      await repo.changeManager(employee.id, {
        newDirectManagerId: managerChangeForm.newDirectManagerId || null,
        effectiveDate: new Date(managerChangeForm.effectiveDate).toISOString(),
        reason: managerChangeForm.reason.trim() || null,
        notes: managerChangeForm.notes.trim() || null,
      });
      setIsManagerChangeOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await queryClient.invalidateQueries({
        queryKey: ["hrms", tenantScope, "options", "managers"],
      });
      await loadEmployee();
      if (activeTab === "history") await loadHistory();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to update manager");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleExecuteProbation = async () => {
    if (!employee) return;
    if (probationForm.outcome === "Extended" && !probationForm.newProbationEndDate) {
      setActionError("New probation end date is required when extending probation.");
      return;
    }
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      await repo.evaluateProbation(employee.id, {
        outcome: probationForm.outcome,
        newProbationEndDate: probationForm.newProbationEndDate
          ? new Date(probationForm.newProbationEndDate).toISOString()
          : null,
        notes: probationForm.notes.trim() || null,
      });
      setIsProbationOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await loadEmployee();
      if (activeTab === "history") await loadHistory();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to evaluate probation");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleExecuteTerminate = async () => {
    if (!employee || !terminateForm.endDate || !terminateForm.terminationReason) {
      setActionError("End date and termination reason are required.");
      return;
    }
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      await repo.terminate(employee.id, {
        endDate: new Date(terminateForm.endDate).toISOString(),
        terminationReason: terminateForm.terminationReason,
        terminationNotes: terminateForm.terminationNotes.trim() || null,
      });
      setIsTerminateOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await queryClient.invalidateQueries({
        queryKey: ["hrms", tenantScope, "options", "managers"],
      });
      await loadEmployee();
      if (activeTab === "history") await loadHistory();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to terminate employment");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Contract Action Handlers
  const openCreateContract = () => {
    setContractActionError(null);
    setCreateContractForm({
      contractNumber: "",
      contractType: "FixedTerm",
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
      signedDate: new Date().toISOString().split("T")[0],
      jobTitle: employee?.jobTitle || "",
      jobGradeId: employee?.jobGradeId || "",
      legalEmployerName: "",
      workingHoursPerWeek: 40,
      noticePeriodDays: 30,
      baseSalary: "",
      currency: "EGP",
      notes: "",
    });
    setIsCreateContractOpen(true);
  };

  const openRenewContract = (contract: EmploymentContract) => {
    setSelectedContract(contract);
    setContractActionError(null);
    let nextStart = new Date().toISOString().split("T")[0];
    if (contract.endDate) {
      const endD = new Date(contract.endDate);
      endD.setDate(endD.getDate() + 1);
      nextStart = endD.toISOString().split("T")[0];
    }
    setRenewContractForm({
      contractNumber: "",
      contractType: contract.contractType,
      startDate: nextStart,
      endDate: "",
      signedDate: new Date().toISOString().split("T")[0],
      jobTitle: contract.jobTitle || employee?.jobTitle || "",
      jobGradeId: contract.jobGradeId || employee?.jobGradeId || "",
      legalEmployerName: contract.legalEmployerName || "",
      workingHoursPerWeek: contract.workingHoursPerWeek ?? 40,
      noticePeriodDays: contract.noticePeriodDays ?? 30,
      baseSalary: contract.baseSalary ?? "",
      currency: contract.currency || "EGP",
      notes: "",
      amendmentReason: "",
    });
    setIsRenewContractOpen(true);
  };

  const openTerminateContract = (contract: EmploymentContract) => {
    setSelectedContract(contract);
    setContractActionError(null);
    setTerminateContractForm({
      terminationDate: new Date().toISOString().split("T")[0],
      reason: "",
    });
    setIsTerminateContractOpen(true);
  };

  const handleCreateContract = async () => {
    if (!employee) return;
    if (!createContractForm.startDate) {
      setContractActionError(language === "ar" ? "تاريخ البدء مطلوب." : "Start date is required.");
      return;
    }
    const salaryValidation = validatePositiveMonetaryAmount(
      createContractForm.baseSalary === "" ? null : createContractForm.baseSalary,
      { allowEmpty: true },
    );
    if (!salaryValidation.isValid) {
      setContractActionError(getValidationErrorText(salaryValidation, language));
      return;
    }
    setIsSubmittingContract(true);
    setContractActionError(null);
    try {
      await contractRepo.create({
        staffMemberId: employee.id,
        contractNumber: createContractForm.contractNumber.trim() || null,
        contractType: createContractForm.contractType,
        startDate: new Date(createContractForm.startDate).toISOString(),
        endDate: createContractForm.endDate
          ? new Date(createContractForm.endDate).toISOString()
          : null,
        signedDate: createContractForm.signedDate
          ? new Date(createContractForm.signedDate).toISOString()
          : null,
        jobTitle: createContractForm.jobTitle.trim() || null,
        jobGradeId: createContractForm.jobGradeId || null,
        legalEmployerName: createContractForm.legalEmployerName.trim() || null,
        workingHoursPerWeek: Number(createContractForm.workingHoursPerWeek) || 40,
        noticePeriodDays: Number(createContractForm.noticePeriodDays) || 30,
        baseSalary:
          createContractForm.baseSalary !== "" ? Number(createContractForm.baseSalary) : null,
        currency: createContractForm.currency || "EGP",
        notes: createContractForm.notes.trim() || null,
      });
      setIsCreateContractOpen(false);
      await loadContracts();
    } catch (err: unknown) {
      setContractActionError(
        err instanceof Error ? err.message : "Failed to create employment contract",
      );
    } finally {
      setIsSubmittingContract(false);
    }
  };

  const handleRenewContract = async () => {
    if (!selectedContract) return;
    if (!renewContractForm.startDate) {
      setContractActionError("Start date is required.");
      return;
    }
    if (!renewContractForm.amendmentReason.trim()) {
      setContractActionError(
        language === "ar"
          ? "سبب التعديل / التجديد مطلوب."
          : "Amendment / renewal reason is required.",
      );
      return;
    }
    const renewSalaryValidation = validatePositiveMonetaryAmount(
      renewContractForm.baseSalary === "" ? null : renewContractForm.baseSalary,
      { allowEmpty: true },
    );
    if (!renewSalaryValidation.isValid) {
      setContractActionError(getValidationErrorText(renewSalaryValidation, language));
      return;
    }
    setIsSubmittingContract(true);
    setContractActionError(null);
    try {
      await contractRepo.renew({
        previousContractId: selectedContract.id,
        contractNumber: renewContractForm.contractNumber.trim() || null,
        contractType: renewContractForm.contractType,
        startDate: new Date(renewContractForm.startDate).toISOString(),
        endDate: renewContractForm.endDate
          ? new Date(renewContractForm.endDate).toISOString()
          : null,
        signedDate: renewContractForm.signedDate
          ? new Date(renewContractForm.signedDate).toISOString()
          : null,
        jobTitle: renewContractForm.jobTitle.trim() || null,
        jobGradeId: renewContractForm.jobGradeId || null,
        legalEmployerName: renewContractForm.legalEmployerName.trim() || null,
        workingHoursPerWeek: Number(renewContractForm.workingHoursPerWeek) || 40,
        noticePeriodDays: Number(renewContractForm.noticePeriodDays) || 30,
        baseSalary:
          renewContractForm.baseSalary !== "" ? Number(renewContractForm.baseSalary) : null,
        currency: renewContractForm.currency || "EGP",
        notes: renewContractForm.notes.trim() || null,
        amendmentReason: renewContractForm.amendmentReason.trim(),
      });
      setIsRenewContractOpen(false);
      await loadContracts();
    } catch (err: unknown) {
      setContractActionError(
        err instanceof Error ? err.message : "Failed to renew employment contract",
      );
    } finally {
      setIsSubmittingContract(false);
    }
  };

  const handleTerminateContract = async () => {
    if (!selectedContract) return;
    if (!terminateContractForm.terminationDate || !terminateContractForm.reason.trim()) {
      setContractActionError("Termination date and reason are required.");
      return;
    }
    setIsSubmittingContract(true);
    setContractActionError(null);
    try {
      await contractRepo.terminate(selectedContract.id, {
        terminationDate: new Date(terminateContractForm.terminationDate).toISOString(),
        reason: terminateContractForm.reason.trim(),
      });
      setIsTerminateContractOpen(false);
      await loadContracts();
    } catch (err: unknown) {
      setContractActionError(
        err instanceof Error ? err.message : "Failed to terminate employment contract",
      );
    } finally {
      setIsSubmittingContract(false);
    }
  };

  // ── Personal Records (Sprint 03) ───────────────────────────
  const [personalRecord, setPersonalRecord] = useState<StaffPersonalRecord | null>(null);
  const [isLoadingPersonal, setIsLoadingPersonal] = useState(false);
  const [personalError, setPersonalError] = useState<string | null>(null);
  const [isEditPersonalOpen, setIsEditPersonalOpen] = useState(false);
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);
  const [personalSaveError, setPersonalSaveError] = useState<string | null>(null);

  const [editPersonalForm, setEditPersonalForm] = useState({
    dateOfBirth: "",
    gender: "",
    nationality: "Egyptian",
    maritalStatus: "Single",
    militaryStatus: "NotApplicable",
    nationalId: "",
    socialInsuranceNumber: "",
    taxId: "",
    emergencyContactName: "",
    emergencyContactRelationship: "",
    emergencyContactPhone: "",
    dependentsCount: 0,
    bankName: "",
    bankAccountNumber: "",
    iban: "",
    swiftCode: "",
    medicalFitnessStatus: "Fit",
    medicalCertificateExpiryDate: "",
    medicalRestrictions: "",
    notes: "",
  });

  const loadPersonalRecord = useCallback(async () => {
    setIsLoadingPersonal(true);
    setPersonalError(null);
    try {
      const rec = await personalRecordRepo.getByStaffMemberId(id);
      setPersonalRecord(rec);
    } catch (err: unknown) {
      setPersonalError(err instanceof Error ? err.message : "Failed to load personal record");
    } finally {
      setIsLoadingPersonal(false);
    }
  }, [id, personalRecordRepo]);

  const openEditPersonal = () => {
    setPersonalSaveError(null);
    const masked = Boolean(personalRecord?.isMasked);
    setEditPersonalForm({
      dateOfBirth: personalRecord?.dateOfBirth ? personalRecord.dateOfBirth.split("T")[0] : "",
      gender: personalRecord?.gender || "",
      nationality: personalRecord?.nationality || "Egyptian",
      maritalStatus: personalRecord?.maritalStatus || "Single",
      militaryStatus: personalRecord?.militaryStatus || "NotApplicable",
      nationalId: masked ? "" : personalRecord?.nationalId || "",
      socialInsuranceNumber: masked ? "" : personalRecord?.socialInsuranceNumber || "",
      taxId: masked ? "" : personalRecord?.taxId || "",
      emergencyContactName: personalRecord?.emergencyContactName || "",
      emergencyContactRelationship: personalRecord?.emergencyContactRelationship || "",
      emergencyContactPhone: personalRecord?.emergencyContactPhone || "",
      dependentsCount: personalRecord?.dependentsCount ?? 0,
      bankName: personalRecord?.bankName || "",
      bankAccountNumber: masked ? "" : personalRecord?.bankAccountNumber || "",
      iban: masked ? "" : personalRecord?.iban || "",
      swiftCode: personalRecord?.swiftCode || "",
      medicalFitnessStatus: personalRecord?.medicalFitnessStatus || "Fit",
      medicalCertificateExpiryDate: personalRecord?.medicalCertificateExpiryDate
        ? personalRecord.medicalCertificateExpiryDate.split("T")[0]
        : "",
      medicalRestrictions: personalRecord?.medicalRestrictions || "",
      notes: personalRecord?.notes || "",
    });
    setIsEditPersonalOpen(true);
  };

  const handleSavePersonal = async () => {
    setPersonalSaveError(null);

    const maskedFields = [
      editPersonalForm.nationalId,
      editPersonalForm.socialInsuranceNumber,
      editPersonalForm.taxId,
      editPersonalForm.bankAccountNumber,
      editPersonalForm.iban,
    ];
    if (maskedFields.some((val) => val.includes("*"))) {
      setPersonalSaveError(
        language === "ar"
          ? "لا يمكن حفظ رموز الإخفاء (*) ضمن البيانات الحساسة."
          : "Masked placeholder characters (*) cannot be saved as sensitive values.",
      );
      return;
    }

    const nidInput = editPersonalForm.nationalId.trim() || null;
    const nidValidation = validateHrmsNationalId(
      nidInput,
      editPersonalForm.nationality.trim() || null,
    );
    if (!nidValidation.isValid) {
      setPersonalSaveError(getValidationErrorText(nidValidation, language));
      return;
    }

    const emergencyPhoneValidation = validateHrmsPhone(
      editPersonalForm.emergencyContactPhone.trim() || null,
    );
    if (!emergencyPhoneValidation.isValid) {
      setPersonalSaveError(getValidationErrorText(emergencyPhoneValidation, language));
      return;
    }

    setIsSavingPersonal(true);
    try {
      const updated = await personalRecordRepo.upsert(id, {
        dateOfBirth: editPersonalForm.dateOfBirth
          ? new Date(editPersonalForm.dateOfBirth).toISOString()
          : null,
        gender: editPersonalForm.gender.trim() || null,
        nationality: editPersonalForm.nationality.trim() || null,
        maritalStatus: editPersonalForm.maritalStatus.trim() || null,
        militaryStatus: editPersonalForm.militaryStatus,
        nationalId: nidValidation.normalized ?? null,
        socialInsuranceNumber: editPersonalForm.socialInsuranceNumber.trim() || null,
        taxId: editPersonalForm.taxId.trim() || null,
        emergencyContactName: editPersonalForm.emergencyContactName.trim() || null,
        emergencyContactRelationship: editPersonalForm.emergencyContactRelationship.trim() || null,
        emergencyContactPhone: emergencyPhoneValidation.normalized ?? null,
        dependentsCount: Number(editPersonalForm.dependentsCount) || 0,
        bankName: editPersonalForm.bankName.trim() || null,
        bankAccountNumber: editPersonalForm.bankAccountNumber.trim() || null,
        iban: editPersonalForm.iban.trim() || null,
        swiftCode: editPersonalForm.swiftCode.trim() || null,
        medicalFitnessStatus: editPersonalForm.medicalFitnessStatus,
        medicalCertificateExpiryDate: editPersonalForm.medicalCertificateExpiryDate
          ? new Date(editPersonalForm.medicalCertificateExpiryDate).toISOString()
          : null,
        medicalRestrictions: editPersonalForm.medicalRestrictions.trim() || null,
        notes: editPersonalForm.notes.trim() || null,
      });
      setPersonalRecord(updated);
      setIsEditPersonalOpen(false);
    } catch (err: unknown) {
      setPersonalSaveError(
        err instanceof Error ? err.message : "Failed to update personal records",
      );
    } finally {
      setIsSavingPersonal(false);
    }
  };

  // ── Employee Documents (Sprint 03) ─────────────────────────
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [isSubmittingDoc, setIsSubmittingDoc] = useState(false);
  const [docSubmitError, setDocSubmitError] = useState<string | null>(null);

  const [uploadDocForm, setUploadDocForm] = useState({
    documentType: "NationalId",
    title: "",
    documentMediaId: "",
    fileName: "",
    fileSize: 1024000,
    mimeType: "application/pdf",
    issueDate: new Date().toISOString().split("T")[0],
    expiryDate: "",
    isConfidential: true,
    notes: "",
  });

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocuments(true);
    setDocumentsError(null);
    try {
      const list = await documentRepo.getByStaffMemberId(id);
      setDocuments(list);
    } catch (err: unknown) {
      setDocumentsError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setIsLoadingDocuments(false);
    }
  }, [id, documentRepo]);

  const openUploadDoc = () => {
    setDocSubmitError(null);
    setUploadDocForm({
      documentType: "NationalId",
      title: "",
      documentMediaId: `doc-${Date.now()}`,
      fileName: "",
      fileSize: 1024000,
      mimeType: "application/pdf",
      issueDate: new Date().toISOString().split("T")[0],
      expiryDate: "",
      isConfidential: true,
      notes: "",
    });
    setIsUploadDocOpen(true);
  };

  const handleCreateDocument = async () => {
    if (!uploadDocForm.title.trim() || !uploadDocForm.fileName.trim()) {
      setDocSubmitError("Title and file name are required.");
      return;
    }
    setIsSubmittingDoc(true);
    setDocSubmitError(null);
    try {
      await documentRepo.create({
        staffMemberId: id,
        documentType: uploadDocForm.documentType,
        title: uploadDocForm.title.trim(),
        documentMediaId: uploadDocForm.documentMediaId.trim() || `doc-${Date.now()}`,
        fileName: uploadDocForm.fileName.trim(),
        fileSize: uploadDocForm.fileSize || null,
        mimeType: uploadDocForm.mimeType || "application/pdf",
        issueDate: uploadDocForm.issueDate ? new Date(uploadDocForm.issueDate).toISOString() : null,
        expiryDate: uploadDocForm.expiryDate
          ? new Date(uploadDocForm.expiryDate).toISOString()
          : null,
        isConfidential: uploadDocForm.isConfidential,
        notes: uploadDocForm.notes.trim() || null,
      });
      setIsUploadDocOpen(false);
      await loadDocuments();
    } catch (err: unknown) {
      setDocSubmitError(err instanceof Error ? err.message : "Failed to upload document");
    } finally {
      setIsSubmittingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      await documentRepo.delete(docId);
      await loadDocuments();
    } catch (err: unknown) {
      console.error("Failed to delete document:", err);
    }
  };

  const handleDownloadDocument = async (doc: StaffDocument) => {
    try {
      if (typeof window === "undefined") {
        toastError(t("staffMember.documents.downloadFailed"));
        return;
      }

      const blob = await documentRepo.downloadBlob(doc.id);
      const objectUrl = URL.createObjectURL(blob);
      try {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = sanitizeFilename(doc.fileName || doc.title || "staff-document");
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      toastError(t("staffMember.documents.downloadFailed"));
    }
  };

  // Clear cached employee profile sub-resources when active tenant changes
  const previousTenantRef = useRef<string | null | undefined>(tenantId);
  useEffect(() => {
    if (previousTenantRef.current === tenantId) return;
    previousTenantRef.current = tenantId;
    setEmployee(null);
    setHistory([]);
    setLeaveBalance(null);
    setLeaveRequests([]);
    setLeaveTypes([]);
  }, [tenantId]);

  // Leaves State & Handlers (Phase 04 Sprint 02)
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [isLoadingLeaves, setIsLoadingLeaves] = useState<boolean>(false);
  const [isSubmitLeaveOpen, setIsSubmitLeaveOpen] = useState<boolean>(false);
  const [isSubmittingLeave, setIsSubmittingLeave] = useState<boolean>(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  const loadLeaves = useCallback(async () => {
    if (!id) return;
    setIsLoadingLeaves(true);
    setLeaveError(null);
    try {
      const year = new Date().getFullYear();
      const [bal, reqs, types] = await Promise.all([
        leaveRepo.getStaffLeaveBalance(id, year).catch(() => null),
        leaveRepo
          .getLeaveRequests({ staffMemberId: id, pageSize: 50 })
          .catch(() => ({ items: [] })),
        leaveRepo.getLeaveTypes().catch(() => []),
      ]);
      setLeaveBalance(bal);
      setLeaveRequests(reqs?.items ?? []);
      setLeaveTypes(types ?? []);
    } catch (err: unknown) {
      setLeaveError(err instanceof Error ? err.message : "Failed to load leave records");
    } finally {
      setIsLoadingLeaves(false);
    }
  }, [id, leaveRepo]);

  const handleSubmitLeave = async (payload: CreateLeaveRequestPayload) => {
    setIsSubmittingLeave(true);
    setLeaveError(null);
    try {
      await leaveRepo.submitLeaveRequest(payload);
      setIsSubmitLeaveOpen(false);
      await loadLeaves();
    } catch (err: unknown) {
      setLeaveError(err instanceof Error ? err.message : "Failed to submit leave request");
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  const calculateWorkingDays = (params: {
    staffMemberId: string;
    startDate: string;
    endDate: string;
  }) => leaveRepo.calculateWorkingDays(params);

  const loadCompensation = useCallback(async () => {
    if (!id) return;
    setIsLoadingCompensation(true);
    setCompensationError(null);
    try {
      const summary = await compensationRepo.getStaffCompensation(id);
      setCompensationSummary(summary);
    } catch (err: unknown) {
      setCompensationError(
        err instanceof Error ? err.message : "Failed to load compensation records",
      );
    } finally {
      setIsLoadingCompensation(false);
    }
  }, [id, compensationRepo]);

  const registerCompensationRate = async (data: RegisterCompensationRequestDto) => {
    await compensationRepo.registerRate(data);
    await loadCompensation();
  };

  const loadCompensationComponents = useCallback(async () => {
    if (!id) return;
    setIsLoadingComponents(true);
    setComponentsError(null);
    try {
      const summary = await compensationComponentRepo.getStaffComponentsSummary(id);
      setCompensationComponentsSummary(summary);
    } catch (err: unknown) {
      setComponentsError(
        err instanceof Error ? err.message : "Failed to load compensation components",
      );
    } finally {
      setIsLoadingComponents(false);
    }
  }, [id, compensationComponentRepo]);

  const createCompensationComponent = async (data: CreateCompensationComponentRequestDto) => {
    await compensationComponentRepo.create(data);
    await loadCompensationComponents();
  };

  const updateCompensationComponent = async (
    componentId: string,
    data: UpdateCompensationComponentRequestDto,
  ) => {
    await compensationComponentRepo.update(componentId, data);
    await loadCompensationComponents();
  };

  const reviseCompensationComponent = async (
    componentId: string,
    data: ReviseCompensationComponentRequestDto,
  ) => {
    await compensationComponentRepo.revise(componentId, data);
    await loadCompensationComponents();
  };

  const cancelCompensationComponent = async (componentId: string, reason: string) => {
    await compensationComponentRepo.cancel(componentId, { cancellationReason: reason });
    await loadCompensationComponents();
  };

  // Auto-load on tab selection
  useEffect(() => {
    if (activeTab === "personal") {
      loadPersonalRecord();
    } else if (activeTab === "documents") {
      loadDocuments();
    } else if (activeTab === "leaves") {
      loadLeaves();
    } else if (activeTab === "compensation") {
      loadCompensation();
      loadCompensationComponents();
    }
  }, [
    activeTab,
    loadPersonalRecord,
    loadDocuments,
    loadLeaves,
    loadCompensation,
    loadCompensationComponents,
  ]);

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

    // Lifecycle Actions State & Handlers
    isTransferOpen,
    setIsTransferOpen,
    openTransferModal,
    handleTransferAdditionalDepartmentToggle,
    isJobChangeOpen,
    setIsJobChangeOpen,
    isManagerChangeOpen,
    setIsManagerChangeOpen,
    isProbationOpen,
    setIsProbationOpen,
    isTerminateOpen,
    setIsTerminateOpen,
    actionError,
    setActionError,
    isSubmittingAction,

    transferForm,
    setTransferForm,
    jobChangeForm,
    setJobChangeForm,
    managerChangeForm,
    setManagerChangeForm,
    probationForm,
    setProbationForm,
    terminateForm,
    setTerminateForm,

    handleExecuteTransfer,
    handleExecuteJobChange,
    handleExecuteManagerChange,
    handleExecuteProbation,
    handleExecuteTerminate,

    // Contracts State & Handlers
    contracts,
    isLoadingContracts,
    contractsError,
    loadContracts,
    isCreateContractOpen,
    setIsCreateContractOpen,
    isRenewContractOpen,
    setIsRenewContractOpen,
    isTerminateContractOpen,
    setIsTerminateContractOpen,
    selectedContract,
    setSelectedContract,
    isSubmittingContract,
    contractActionError,
    setContractActionError,

    createContractForm,
    setCreateContractForm,
    renewContractForm,
    setRenewContractForm,
    terminateContractForm,
    setTerminateContractForm,

    openCreateContract,
    openRenewContract,
    openTerminateContract,
    handleCreateContract,
    handleRenewContract,
    handleTerminateContract,

    // Personal Records (Sprint 03)
    personalRecord,
    isLoadingPersonal,
    personalError,
    loadPersonalRecord,
    isEditPersonalOpen,
    setIsEditPersonalOpen,
    isSavingPersonal,
    personalSaveError,
    setPersonalSaveError,
    editPersonalForm,
    setEditPersonalForm,
    openEditPersonal,
    handleSavePersonal,

    // Employee Documents (Sprint 03)
    documents,
    isLoadingDocuments,
    documentsError,
    loadDocuments,
    isUploadDocOpen,
    setIsUploadDocOpen,
    isSubmittingDoc,
    docSubmitError,
    setDocSubmitError,
    uploadDocForm,
    setUploadDocForm,
    openUploadDoc,
    handleCreateDocument,
    handleDeleteDocument,
    handleDownloadDocument,

    // Leaves (Phase 04 Sprint 02)
    leaveBalance,
    leaveRequests,
    leaveTypes,
    isLoadingLeaves,
    loadLeaves,
    isSubmitLeaveOpen,
    setIsSubmitLeaveOpen,
    isSubmittingLeave,
    leaveError,
    handleSubmitLeave,
    calculateWorkingDays,

    // Compensation (Phase 05 Sprint 01)
    compensationSummary,
    isLoadingCompensation,
    compensationError,
    loadCompensation,
    registerCompensationRate,

    // Compensation Components (Phase 05 Sprint 02)
    compensationComponentsSummary,
    isLoadingComponents,
    componentsError,
    loadCompensationComponents,
    createCompensationComponent,
    updateCompensationComponent,
    reviseCompensationComponent,
    cancelCompensationComponent,
  };
}
