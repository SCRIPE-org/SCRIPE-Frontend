"use client";
import { useState, useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type { StaffMember } from "../../domain/entities/StaffMember";
import { EmploymentContract, ContractType } from "../../domain/entities/EmploymentContract";
import {
  validatePositiveMonetaryAmount,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";
import { toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";

export function useEmployeeContracts(
  id: string,
  isCurrent: () => boolean,
  employee: StaffMember | null,
) {
  const { language, t } = useI18n();
  const contractRepo = hrmsContainer.employmentContractRepository;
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

  const [createContractForm, setCreateContractForm] = useState(() => ({
    contractNumber: "",
    contractType: "FixedTerm" as ContractType,
    startDate: toLocalDateInputValue(),
    endDate: "",
    signedDate: toLocalDateInputValue(),
    jobTitle: "",
    jobGradeId: "",
    legalEmployerName: "",
    workingHoursPerWeek: 40,
    noticePeriodDays: 30,
    baseSalary: "" as number | "",
    currency: "EGP",
    notes: "",
  }));

  const [renewContractForm, setRenewContractForm] = useState(() => ({
    contractNumber: "",
    contractType: "FixedTerm" as ContractType,
    startDate: toLocalDateInputValue(),
    endDate: "",
    signedDate: toLocalDateInputValue(),
    jobTitle: "",
    jobGradeId: "",
    legalEmployerName: "",
    workingHoursPerWeek: 40,
    noticePeriodDays: 30,
    baseSalary: "" as number | "",
    currency: "EGP",
    notes: "",
    amendmentReason: "",
  }));

  const [terminateContractForm, setTerminateContractForm] = useState(() => ({
    terminationDate: toLocalDateInputValue(),
    reason: "",
  }));

  const loadContracts = useCallback(async () => {
    if (!isCurrent()) return;
    if (!id) return;
    setIsLoadingContracts(true);
    setContractsError(null);
    try {
      const list = await contractRepo.getByStaffMemberId(id);
      setContracts(list);
    } catch (err: unknown) {
      setContractsError(
        err instanceof Error ? err.message : t("staffMember.profileErrors.contracts"),
      );
    } finally {
      setIsLoadingContracts(false);
    }
  }, [id, contractRepo, isCurrent, t]);

  // Contract Action Handlers
  const openCreateContract = () => {
    setContractActionError(null);
    setCreateContractForm({
      contractNumber: "",
      contractType: "FixedTerm",
      startDate: toLocalDateInputValue(),
      endDate: "",
      signedDate: toLocalDateInputValue(),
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
    let nextStart = toLocalDateInputValue();
    if (contract.endDate) {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(contract.endDate);
      if (m) {
        const endD = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
        endD.setUTCDate(endD.getUTCDate() + 1);
        nextStart = endD.toISOString().split("T")[0];
      }
    }
    setRenewContractForm({
      contractNumber: "",
      contractType: contract.contractType,
      startDate: nextStart,
      endDate: "",
      signedDate: toLocalDateInputValue(),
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
      terminationDate: toLocalDateInputValue(),
      reason: "",
    });
    setIsTerminateContractOpen(true);
  };

  const handleCreateContract = async () => {
    if (!employee) return;
    if (!createContractForm.startDate) {
      setContractActionError(t("staffMember.profileErrors.start"));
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
        err instanceof Error ? err.message : t("staffMember.profileErrors.createContract"),
      );
    } finally {
      setIsSubmittingContract(false);
    }
  };

  const handleRenewContract = async () => {
    if (!selectedContract) return;
    if (!renewContractForm.startDate) {
      setContractActionError(t("staffMember.profileErrors.start"));
      return;
    }
    if (!renewContractForm.amendmentReason.trim()) {
      setContractActionError(t("staffMember.profileErrors.renewalReason"));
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
        err instanceof Error ? err.message : t("staffMember.profileErrors.renewContract"),
      );
    } finally {
      setIsSubmittingContract(false);
    }
  };

  const handleTerminateContract = async () => {
    if (!selectedContract) return;
    if (!terminateContractForm.terminationDate || !terminateContractForm.reason.trim()) {
      setContractActionError(t("staffMember.profileErrors.terminationDate"));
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
        err instanceof Error ? err.message : t("staffMember.profileErrors.terminateContract"),
      );
    } finally {
      setIsSubmittingContract(false);
    }
  };

  return {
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
  };
}
