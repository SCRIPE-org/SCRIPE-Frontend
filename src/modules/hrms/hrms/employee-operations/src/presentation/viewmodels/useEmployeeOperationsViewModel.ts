import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { hrmsContainer } from "@modules/hrms/di";

export function useEmployeeOperationsViewModel() {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const toast = useEnhancedToast();
  const qc = useQueryClient();

  const [advOpen, setAdvOpen] = useState(false);
  const [penOpen, setPenOpen] = useState(false);
  const [cstOpen, setCstOpen] = useState(false);
  const [retOpen, setRetOpen] = useState<string | null>(null);
  const [outstandingOnly, setOutstandingOnly] = useState(false);

  const now = new Date();
  const [advForm, setAdvForm] = useState({
    staffMemberId: "",
    principalAmount: "",
    installmentCount: "3",
    firstDeductionYear: String(now.getFullYear()),
    firstDeductionMonth: String(now.getMonth() + 1),
    reason: "",
  });
  const [penForm, setPenForm] = useState({
    staffMemberId: "",
    incidentDate: now.toISOString().slice(0, 10),
    penaltyType: "1",
    daysDeducted: "0.5",
    amount: "",
    reason: "",
    policyReference: "",
    applyYear: String(now.getFullYear()),
    applyMonth: String(now.getMonth() + 1),
  });
  const [cstForm, setCstForm] = useState({
    staffMemberId: "",
    assetCategory: "",
    assetName: "",
    assetCode: "",
    serialNumber: "",
    estimatedValue: "",
    issuedDate: now.toISOString().slice(0, 10),
    conditionAtIssue: "Good",
  });
  const [retForm, setRetForm] = useState({
    returnedDate: now.toISOString().slice(0, 10),
    outcome: "1",
    conditionAtReturn: "Good",
    returnNotes: "",
  });

  const advQ = useQuery({
    queryKey: ["hrms-advances", tenantScope],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.listAdvances(),
  });
  const penQ = useQuery({
    queryKey: ["hrms-penalties", tenantScope],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.listPenalties(),
  });
  const cstQ = useQuery({
    queryKey: ["hrms-custody", tenantScope, outstandingOnly],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.listCustody(outstandingOnly),
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["hrms-advances", tenantScope] });
    void qc.invalidateQueries({ queryKey: ["hrms-penalties", tenantScope] });
    void qc.invalidateQueries({ queryKey: ["hrms-custody", tenantScope] });
  };

  const runOp = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      toast.success(t("employeeOps.messages.updated"));
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("employeeOps.messages.error"));
    }
  };

  const advCreateM = useMutation({
    mutationFn: () =>
      hrmsContainer.contractingFinanceOpsRepository.createAdvance({
        staffMemberId: advForm.staffMemberId,
        principalAmount: Number(advForm.principalAmount),
        installmentCount: Number(advForm.installmentCount),
        firstDeductionYear: Number(advForm.firstDeductionYear),
        firstDeductionMonth: Number(advForm.firstDeductionMonth),
        reason: advForm.reason || undefined,
      }),
    onSuccess: () => {
      toast.success(t("employeeOps.messages.saved"));
      setAdvOpen(false);
      refresh();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("employeeOps.messages.error")),
  });

  const penCreateM = useMutation({
    mutationFn: () =>
      hrmsContainer.contractingFinanceOpsRepository.createPenalty({
        staffMemberId: penForm.staffMemberId,
        incidentDate: penForm.incidentDate,
        penaltyType: Number(penForm.penaltyType),
        daysDeducted: Number(penForm.daysDeducted || 0),
        amount: Number(penForm.amount || 0),
        reason: penForm.reason,
        policyReference: penForm.policyReference || undefined,
        applyYear: Number(penForm.applyYear),
        applyMonth: Number(penForm.applyMonth),
      }),
    onSuccess: () => {
      toast.success(t("employeeOps.messages.saved"));
      setPenOpen(false);
      refresh();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("employeeOps.messages.error")),
  });

  const cstCreateM = useMutation({
    mutationFn: () =>
      hrmsContainer.contractingFinanceOpsRepository.issueCustody({
        staffMemberId: cstForm.staffMemberId,
        assetCategory: cstForm.assetCategory,
        assetName: cstForm.assetName,
        assetCode: cstForm.assetCode,
        serialNumber: cstForm.serialNumber || undefined,
        estimatedValue: cstForm.estimatedValue ? Number(cstForm.estimatedValue) : undefined,
        issuedDate: cstForm.issuedDate,
        conditionAtIssue: cstForm.conditionAtIssue || "Good",
      }),
    onSuccess: () => {
      toast.success(t("employeeOps.messages.saved"));
      setCstOpen(false);
      refresh();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("employeeOps.messages.error")),
  });

  return {
    advOpen,
    setAdvOpen,
    penOpen,
    setPenOpen,
    cstOpen,
    setCstOpen,
    retOpen,
    setRetOpen,
    outstandingOnly,
    setOutstandingOnly,
    advForm,
    setAdvForm,
    penForm,
    setPenForm,
    cstForm,
    setCstForm,
    retForm,
    setRetForm,
    advances: advQ.data ?? [],
    isLoadingAdvances: advQ.isLoading,
    penalties: penQ.data ?? [],
    isLoadingPenalties: penQ.isLoading,
    custody: cstQ.data ?? [],
    isLoadingCustody: cstQ.isLoading,
    createAdvance: () => advCreateM.mutate(),
    isCreatingAdvance: advCreateM.isPending,
    submitAdvance: (id: string) =>
      void runOp(() => hrmsContainer.contractingFinanceOpsRepository.submitAdvance(id)),
    approveAdvance: (id: string) =>
      void runOp(() => hrmsContainer.contractingFinanceOpsRepository.approveAdvance(id)),
    disburseAdvance: (id: string) =>
      void runOp(() =>
        hrmsContainer.contractingFinanceOpsRepository.disburseAdvance(id, `DISB-${Date.now()}`),
      ),
    rejectAdvance: (id: string) =>
      void runOp(() =>
        hrmsContainer.contractingFinanceOpsRepository.rejectAdvance(id, "Rejected by HR"),
      ),
    createPenalty: () => penCreateM.mutate(),
    isCreatingPenalty: penCreateM.isPending,
    approvePenalty: (id: string) =>
      void runOp(() => hrmsContainer.contractingFinanceOpsRepository.approvePenalty(id)),
    waivePenalty: (id: string) =>
      void runOp(() => hrmsContainer.contractingFinanceOpsRepository.waivePenalty(id, "Waived")),
    issueCustody: () => cstCreateM.mutate(),
    isIssuingCustody: cstCreateM.isPending,
    returnCustody: () => {
      if (!retOpen) return;
      const targetId = retOpen;
      setRetOpen(null);
      void runOp(() =>
        hrmsContainer.contractingFinanceOpsRepository.returnCustody(targetId, {
          returnedDate: retForm.returnedDate,
          outcome: Number(retForm.outcome),
          conditionAtReturn: retForm.conditionAtReturn,
          returnNotes: retForm.returnNotes,
        }),
      );
    },
  };
}
