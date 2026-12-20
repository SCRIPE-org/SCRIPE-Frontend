"use client";
import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type { StaffMember } from "../../domain/entities/StaffMember";

export function useEmployeeLifecycle(
  employee: StaffMember | null,
  tenantScope: string,
  loadEmployee: () => Promise<void>,
  refreshHistory: (() => Promise<void>) | undefined,
  isCurrent: () => boolean,
) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const repo = hrmsContainer.staffMemberRepository;
  // Lifecycle Action Dialogs
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isJobChangeOpen, setIsJobChangeOpen] = useState(false);
  const [isManagerChangeOpen, setIsManagerChangeOpen] = useState(false);
  const [isProbationOpen, setIsProbationOpen] = useState(false);
  const [isTerminateOpen, setIsTerminateOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Lifecycle Action Form States
  const [transferForm, setTransferForm] = useState(() => ({
    newHomeBranchId: "",
    newPrimaryDepartmentId: "",
    newAdditionalDepartmentIds: [] as string[],
    effectiveDate: new Date().toISOString().split("T")[0],
    reason: "",
    notes: "",
  }));

  const [jobChangeForm, setJobChangeForm] = useState(() => ({
    newJobDefinitionId: "",
    newJobGradeId: "",
    newJobTitle: "",
    effectiveDate: new Date().toISOString().split("T")[0],
    isPromotion: false,
    reason: "",
    notes: "",
  }));

  const [managerChangeForm, setManagerChangeForm] = useState(() => ({
    newDirectManagerId: "",
    effectiveDate: new Date().toISOString().split("T")[0],
    reason: "",
    notes: "",
  }));

  const [probationForm, setProbationForm] = useState({
    outcome: "Passed" as "Passed" | "Extended" | "Failed",
    newProbationEndDate: "",
    notes: "",
  });

  const [terminateForm, setTerminateForm] = useState(() => ({
    endDate: new Date().toISOString().split("T")[0],
    terminationReason: "Resignation",
    terminationNotes: "",
  }));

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

  const handleExecuteTransfer = async () => {
    if (!employee || !transferForm.newHomeBranchId) {
      setActionError(t("staffMember.profileErrors.targetBranch"));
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
      await loadEmployee();
      await refreshHistory?.();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : t("staffMember.profileErrors.transfer"));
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
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await loadEmployee();
      await refreshHistory?.();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : t("staffMember.profileErrors.job"));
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
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["hrms", tenantScope, "options", "managers"],
      });
      await loadEmployee();
      await refreshHistory?.();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : t("staffMember.profileErrors.manager"));
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleExecuteProbation = async () => {
    if (!employee) return;
    if (probationForm.outcome === "Extended" && !probationForm.newProbationEndDate) {
      setActionError(t("staffMember.profileErrors.probationEnd"));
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
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      await loadEmployee();
      await refreshHistory?.();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : t("staffMember.profileErrors.probation"));
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleExecuteTerminate = async () => {
    if (!employee || !terminateForm.endDate || !terminateForm.terminationReason) {
      setActionError(t("staffMember.profileErrors.endReason"));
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
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["employees", tenantScope],
        refetchType: "all",
      });
      if (!isCurrent()) return;
      await queryClient.invalidateQueries({
        queryKey: ["hrms", tenantScope, "options", "managers"],
      });
      await loadEmployee();
      await refreshHistory?.();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : t("staffMember.profileErrors.termination"),
      );
    } finally {
      setIsSubmittingAction(false);
    }
  };

  return {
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
  };
}
