"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "@/modules/hrms/hrms/di";
import type {
  PayrollPeriod,
  PayrollRun,
  PayrollEmployeeDetail,
  EmployeePayslip,
} from "../../domain/entities/PayrollEntities";
import type {
  CreatePayrollPeriodRequest,
  GenerateDraftPayrollRunRequest,
  RecalculateDraftPayrollRunRequest,
} from "../../data/models/PayrollModels";

export interface UsePayrollViewModelReturn {
  // Periods
  periods: PayrollPeriod[];
  selectedPeriodId: string;
  setSelectedPeriodId: (id: string) => void;
  isLoadingPeriods: boolean;
  createPeriod: (request: CreatePayrollPeriodRequest) => Promise<string>;

  // Runs
  runs: PayrollRun[];
  selectedRun: PayrollRun | null;
  isLoadingRuns: boolean;
  isLoadingRunDetails: boolean;
  generateDraftRun: (request: GenerateDraftPayrollRunRequest) => Promise<string>;
  recalculateRun: (id: string, request: RecalculateDraftPayrollRunRequest) => Promise<string>;
  finalizeRun: (notes?: string, forceOverride?: boolean) => Promise<void>;
  recordPaymentReference: (
    referenceNumber: string,
    paymentMethod: string,
    notes?: string,
  ) => Promise<void>;
  selectRun: (runId: string) => Promise<void>;

  // Employee Breakdown
  selectedEmployeeDetail: PayrollEmployeeDetail | null;
  isLoadingEmployeeDetail: boolean;
  openEmployeeBreakdown: (runId: string, employeeResultId: string) => Promise<void>;
  closeEmployeeBreakdown: () => void;

  // Payslip
  selectedPayslip: EmployeePayslip | null;
  isLoadingPayslip: boolean;
  isPayslipOpen: boolean;
  openPayslip: (employeeResultId: string) => Promise<void>;
  closePayslip: () => void;

  // Modals & UI state
  isCreatePeriodOpen: boolean;
  setIsCreatePeriodOpen: (open: boolean) => void;
  isGenerateRunOpen: boolean;
  setIsGenerateRunOpen: (open: boolean) => void;
  isRecalculateOpen: boolean;
  setIsRecalculateOpen: (open: boolean) => void;
  isFinalizeOpen: boolean;
  setIsFinalizeOpen: (open: boolean) => void;
  isRecordPaymentOpen: boolean;
  setIsRecordPaymentOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterReviewOnly: boolean;
  setFilterReviewOnly: (filter: boolean) => void;

  // Refresh
  refresh: () => Promise<void>;
}

export function usePayrollViewModel(): UsePayrollViewModelReturn {
  const tenantId = useCurrentTenantId();
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const { payrollRepository } = hrmsContainer;

  const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [isLoadingPeriods, setIsLoadingPeriods] = useState<boolean>(false);

  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [isLoadingRuns, setIsLoadingRuns] = useState<boolean>(false);
  const [isLoadingRunDetails, setIsLoadingRunDetails] = useState<boolean>(false);

  const [selectedEmployeeDetail, setSelectedEmployeeDetail] =
    useState<PayrollEmployeeDetail | null>(null);
  const [isLoadingEmployeeDetail, setIsLoadingEmployeeDetail] = useState<boolean>(false);

  const [selectedPayslip, setSelectedPayslip] = useState<EmployeePayslip | null>(null);
  const [isLoadingPayslip, setIsLoadingPayslip] = useState<boolean>(false);
  const [isPayslipOpen, setIsPayslipOpen] = useState<boolean>(false);

  const [isCreatePeriodOpen, setIsCreatePeriodOpen] = useState<boolean>(false);
  const [isGenerateRunOpen, setIsGenerateRunOpen] = useState<boolean>(false);
  const [isRecalculateOpen, setIsRecalculateOpen] = useState<boolean>(false);
  const [isFinalizeOpen, setIsFinalizeOpen] = useState<boolean>(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterReviewOnly, setFilterReviewOnly] = useState<boolean>(false);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setPeriods([]);
    setSelectedPeriodId("");
    setRuns([]);
    setSelectedRun(null);
    setSelectedEmployeeDetail(null);
    setSelectedPayslip(null);
  }, [tenantId]);

  const loadPeriods = useCallback(async () => {
    setIsLoadingPeriods(true);
    try {
      const data = await payrollRepository.getPeriods();
      setPeriods(data);
      if (data.length > 0 && !selectedPeriodId) {
        setSelectedPeriodId(data[0].id);
      }
    } catch {
      // Handled via central error banner/telemetry
    } finally {
      setIsLoadingPeriods(false);
    }
  }, [payrollRepository, selectedPeriodId, tenantId]);

  const loadRuns = useCallback(
    async (periodId?: string) => {
      setIsLoadingRuns(true);
      try {
        const data = await payrollRepository.getRuns(periodId);
        setRuns(data);
        if (data.length > 0) {
          const detail = await payrollRepository.getRunById(data[0].id);
          setSelectedRun(detail);
        } else {
          setSelectedRun(null);
        }
      } catch {
        // Handled
      } finally {
        setIsLoadingRuns(false);
      }
    },
    [payrollRepository, tenantId],
  );

  useEffect(() => {
    loadPeriods();
  }, [loadPeriods]);

  useEffect(() => {
    if (selectedPeriodId) {
      loadRuns(selectedPeriodId);
    }
  }, [selectedPeriodId, loadRuns]);

  const selectRun = useCallback(
    async (runId: string) => {
      setIsLoadingRunDetails(true);
      try {
        const detail = await payrollRepository.getRunById(runId);
        setSelectedRun(detail);
      } catch {
        // Handled
      } finally {
        setIsLoadingRunDetails(false);
      }
    },
    [payrollRepository],
  );

  const createPeriod = useCallback(
    async (request: CreatePayrollPeriodRequest): Promise<string> => {
      try {
        const newId = await payrollRepository.createPeriod(request);
        await loadPeriods();
        setSelectedPeriodId(newId);
        setIsCreatePeriodOpen(false);
        toastSuccess({
          title: t("common.success"),
          description: t("hrms.payroll.createPeriod"),
        });
        return newId;
      } catch (err: unknown) {
        toastError(err instanceof Error ? err.message : t("common.unknownError"));
        throw err;
      }
    },
    [payrollRepository, loadPeriods, toastSuccess, toastError, t],
  );

  const generateDraftRun = useCallback(
    async (request: GenerateDraftPayrollRunRequest): Promise<string> => {
      try {
        const newId = await payrollRepository.generateDraftRun(request);
        await loadRuns(selectedPeriodId);
        await selectRun(newId);
        setIsGenerateRunOpen(false);
        toastSuccess({
          title: t("common.success"),
          description: t("hrms.payroll.generateDraft"),
        });
        return newId;
      } catch (err: unknown) {
        toastError(err instanceof Error ? err.message : t("common.unknownError"));
        throw err;
      }
    },
    [payrollRepository, loadRuns, selectRun, selectedPeriodId, toastSuccess, toastError, t],
  );

  const recalculateRun = useCallback(
    async (id: string, request: RecalculateDraftPayrollRunRequest): Promise<string> => {
      try {
        const resultId = await payrollRepository.recalculateRun(id, request);
        await loadRuns(selectedPeriodId);
        await selectRun(id);
        setIsRecalculateOpen(false);
        toastSuccess({
          title: t("common.success"),
          description: t("hrms.payroll.recalculate"),
        });
        return resultId;
      } catch (err: unknown) {
        toastError(err instanceof Error ? err.message : t("common.unknownError"));
        throw err;
      }
    },
    [payrollRepository, loadRuns, selectRun, selectedPeriodId, toastSuccess, toastError, t],
  );

  const finalizeRun = useCallback(
    async (notes?: string, forceOverride?: boolean): Promise<void> => {
      if (!selectedRun) return;
      try {
        const updatedRun = await payrollRepository.finalizeRun(selectedRun.id, {
          notes,
          forceOverrideReviewAlerts: forceOverride,
        });
        setSelectedRun(updatedRun);
        await loadRuns(selectedPeriodId);
        setIsFinalizeOpen(false);
        toastSuccess({
          title: t("common.success"),
          description: t("hrms.payroll.finalize"),
        });
      } catch (err: unknown) {
        toastError(err instanceof Error ? err.message : t("common.unknownError"));
        throw err;
      }
    },
    [selectedRun, payrollRepository, loadRuns, selectedPeriodId, toastSuccess, toastError, t],
  );

  const recordPaymentReference = useCallback(
    async (referenceNumber: string, paymentMethod: string, notes?: string): Promise<void> => {
      if (!selectedRun) return;
      try {
        const updatedRun = await payrollRepository.recordPaymentReference(selectedRun.id, {
          referenceNumber,
          paymentMethod,
          notes,
        });
        setSelectedRun(updatedRun);
        await loadRuns(selectedPeriodId);
        setIsRecordPaymentOpen(false);
        toastSuccess({
          title: t("common.success"),
          description: t("hrms.payroll.addPaymentReference"),
        });
      } catch (err: unknown) {
        toastError(err instanceof Error ? err.message : t("common.unknownError"));
        throw err;
      }
    },
    [selectedRun, payrollRepository, loadRuns, selectedPeriodId, toastSuccess, toastError, t],
  );

  const openEmployeeBreakdown = useCallback(
    async (runId: string, employeeResultId: string) => {
      setIsLoadingEmployeeDetail(true);
      try {
        const detail = await payrollRepository.getEmployeeBreakdown(runId, employeeResultId);
        setSelectedEmployeeDetail(detail);
      } catch {
        // Handled
      } finally {
        setIsLoadingEmployeeDetail(false);
      }
    },
    [payrollRepository],
  );

  const closeEmployeeBreakdown = useCallback(() => {
    setSelectedEmployeeDetail(null);
  }, []);

  const openPayslip = useCallback(
    async (employeeResultId: string) => {
      if (!selectedRun) return;
      setIsLoadingPayslip(true);
      setIsPayslipOpen(true);
      try {
        const payslip = await payrollRepository.getPayslip(selectedRun.id, employeeResultId);
        setSelectedPayslip(payslip);
      } catch {
        // Handled
      } finally {
        setIsLoadingPayslip(false);
      }
    },
    [payrollRepository, selectedRun],
  );

  const closePayslip = useCallback(() => {
    setIsPayslipOpen(false);
    setSelectedPayslip(null);
  }, []);

  const refresh = useCallback(async () => {
    await loadPeriods();
    if (selectedPeriodId) {
      await loadRuns(selectedPeriodId);
    }
  }, [loadPeriods, loadRuns, selectedPeriodId]);

  return {
    periods,
    selectedPeriodId,
    setSelectedPeriodId,
    isLoadingPeriods,
    createPeriod,

    runs,
    selectedRun,
    isLoadingRuns,
    isLoadingRunDetails,
    generateDraftRun,
    recalculateRun,
    finalizeRun,
    recordPaymentReference,
    selectRun,

    selectedEmployeeDetail,
    isLoadingEmployeeDetail,
    openEmployeeBreakdown,
    closeEmployeeBreakdown,

    selectedPayslip,
    isLoadingPayslip,
    isPayslipOpen,
    openPayslip,
    closePayslip,

    isCreatePeriodOpen,
    setIsCreatePeriodOpen,
    isGenerateRunOpen,
    setIsGenerateRunOpen,
    isRecalculateOpen,
    setIsRecalculateOpen,
    isFinalizeOpen,
    setIsFinalizeOpen,
    isRecordPaymentOpen,
    setIsRecordPaymentOpen,
    searchQuery,
    setSearchQuery,
    filterReviewOnly,
    setFilterReviewOnly,

    refresh,
  };
}
