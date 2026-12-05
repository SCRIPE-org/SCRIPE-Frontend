"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type { LeaveType } from "../../domain/entities/LeaveType";
import type { PublicHoliday } from "../../domain/entities/PublicHoliday";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type { LeaveRequest } from "../../domain/entities/LeaveRequest";
import type {
  AdjustBalancePayload,
  SetOpeningBalancePayload,
  CalculateEntitlementPayload,
  CreateLeaveRequestPayload,
  ApproveLeaveRequestPayload,
  RejectLeaveRequestPayload,
  CancelLeaveRequestPayload,
  AnnualLeaveCalculationPreviewModel,
  ExecuteCarryoverRequest,
  RecordLeaveSettlementRequest,
} from "../../domain/interfaces/ILeaveService";

export function useLeaveManagementViewModel() {
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const repo = hrmsContainer.leaveRepository;

  const [activeTab, setActiveTab] = useState<
    "balances" | "requests" | "types" | "holidays" | "reports"
  >("balances");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  // Leave Requests state & filters
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>("");
  const [requestStaffFilter, setRequestStaffFilter] = useState<string>("");
  const [requestLeaveTypeFilter, setRequestLeaveTypeFilter] = useState<string>("");
  const [requestPage, setRequestPage] = useState<number>(1);

  // Modal States
  const [adjustModalStaff, setAdjustModalStaff] = useState<LeaveBalance | null>(null);
  const [openingModalStaff, setOpeningModalStaff] = useState<LeaveBalance | null>(null);
  const [entitlementModalStaff, setEntitlementModalStaff] = useState<LeaveBalance | null>(null);

  const [leaveTypeModalOpen, setLeaveTypeModalOpen] = useState<boolean>(false);
  const [editingLeaveType, setEditingLeaveType] = useState<LeaveType | null>(null);

  const [holidayModalOpen, setHolidayModalOpen] = useState<boolean>(false);
  const [editingHoliday, setEditingHoliday] = useState<PublicHoliday | null>(null);

  const [submitRequestModalOpen, setSubmitRequestModalOpen] = useState<boolean>(false);
  const [decisionModalAction, setDecisionModalAction] = useState<
    "approve" | "reject" | "cancel" | null
  >(null);
  const [decisionModalRequest, setDecisionModalRequest] = useState<LeaveRequest | null>(null);

  // Sprint 03 Modal & Report States
  const [carryoverModalOpen, setCarryoverModalOpen] = useState<boolean>(false);
  const [settlementModalStaff, setSettlementModalStaff] = useState<{
    staffMemberId: string;
    employeeCode: string;
    fullName: string;
    remainingDays: number;
    year: number;
  } | null>(null);
  const [upcomingDaysFilter, setUpcomingDaysFilter] = useState<number>(30);
  const [reportBranchFilter, setReportBranchFilter] = useState<string>("");

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setRequestStaffFilter("");
    setRequestLeaveTypeFilter("");
    setReportBranchFilter("");
    setAdjustModalStaff(null);
    setOpeningModalStaff(null);
    setEntitlementModalStaff(null);
    setDecisionModalRequest(null);
    setSettlementModalStaff(null);
    setPage(1);
    setRequestPage(1);
  }, [tenantId]);

  // ── Queries ─────────────────────────────────────────────────────────────

  const balancesQuery = useQuery({
    queryKey: ["hrms", tenantScope, "leave-balances", selectedYear, searchTerm, page],
    queryFn: () =>
      repo.getLeaveBalances({
        year: selectedYear,
        search: searchTerm || undefined,
        page,
        pageSize: 20,
      }),
  });

  const requestsQuery = useQuery({
    queryKey: [
      "hrms",
      tenantScope,
      "leave-requests",
      requestStatusFilter,
      requestStaffFilter,
      requestLeaveTypeFilter,
      requestPage,
    ],
    queryFn: () =>
      repo.getLeaveRequests({
        status: requestStatusFilter || undefined,
        staffMemberId: requestStaffFilter || undefined,
        leaveTypeId: requestLeaveTypeFilter || undefined,
        page: requestPage,
        pageSize: 20,
      }),
  });

  const typesQuery = useQuery({
    queryKey: ["hrms", tenantScope, "leave-types"],
    queryFn: () => repo.getLeaveTypes(true),
  });

  const holidaysQuery = useQuery({
    queryKey: ["hrms", tenantScope, "public-holidays", selectedYear],
    queryFn: () => repo.getPublicHolidays(selectedYear),
  });

  const summaryReportQuery = useQuery({
    queryKey: ["hrms", tenantScope, "leave-reports-summary", selectedYear, reportBranchFilter],
    queryFn: () => repo.getSummaryReport(selectedYear, reportBranchFilter || undefined),
    enabled: activeTab === "reports",
  });

  const upcomingLeavesQuery = useQuery({
    queryKey: [
      "hrms",
      tenantScope,
      "leave-reports-upcoming",
      upcomingDaysFilter,
      reportBranchFilter,
    ],
    queryFn: () =>
      repo.getUpcomingApprovedLeaves(upcomingDaysFilter, reportBranchFilter || undefined),
    enabled: activeTab === "reports",
  });

  // ── Mutations ────────────────────────────────────────────────────────────

  const adjustBalanceMutation = useMutation({
    mutationFn: ({
      staffMemberId,
      year,
      payload,
    }: {
      staffMemberId: string;
      year: number;
      payload: AdjustBalancePayload;
    }) => repo.adjustBalance(staffMemberId, year, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      setAdjustModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.adjustBalance"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const setOpeningBalanceMutation = useMutation({
    mutationFn: ({
      staffMemberId,
      year,
      payload,
    }: {
      staffMemberId: string;
      year: number;
      payload: SetOpeningBalancePayload;
    }) => repo.setOpeningBalance(staffMemberId, year, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      setOpeningModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.setOpening"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const calculateEntitlementMutation = useMutation({
    mutationFn: ({
      staffMemberId,
      year,
      payload,
    }: {
      staffMemberId: string;
      year: number;
      payload: CalculateEntitlementPayload;
    }) => repo.calculateEntitlement(staffMemberId, year, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      setEntitlementModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.calculateEntitlement"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const previewEntitlement = async (
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<AnnualLeaveCalculationPreviewModel> => {
    return repo.previewEntitlement(staffMemberId, year, payload);
  };

  const createLeaveTypeMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => repo.createLeaveType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-types"] });
      setLeaveTypeModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.newLeaveType"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const updateLeaveTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      repo.updateLeaveType(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-types"] });
      setLeaveTypeModalOpen(false);
      setEditingLeaveType(null);
      toastSuccess(t("common.success"));
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const seedDefaultTypesMutation = useMutation({
    mutationFn: () => repo.seedDefaultLeaveTypes(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-types"] });
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.seedDefaults"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const createHolidayMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => repo.createPublicHoliday(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "public-holidays"] });
      setHolidayModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.newHoliday"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const updateHolidayMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      repo.updatePublicHoliday(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "public-holidays"] });
      setHolidayModalOpen(false);
      setEditingHoliday(null);
      toastSuccess(t("common.success"));
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: (id: string) => repo.deletePublicHoliday(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "public-holidays"] });
      toastSuccess(t("common.success"));
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  // Leave Requests mutations
  const submitRequestMutation = useMutation({
    mutationFn: (payload: CreateLeaveRequestPayload) => repo.submitLeaveRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-requests"] });
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      setSubmitRequestModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.submitRequest"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const approveRequestMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ApproveLeaveRequestPayload }) =>
      repo.approveLeaveRequest(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-requests"] });
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      setDecisionModalAction(null);
      setDecisionModalRequest(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.approve"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RejectLeaveRequestPayload }) =>
      repo.rejectLeaveRequest(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-requests"] });
      setDecisionModalAction(null);
      setDecisionModalRequest(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.reject"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const cancelRequestMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CancelLeaveRequestPayload }) =>
      repo.cancelLeaveRequest(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-requests"] });
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      setDecisionModalAction(null);
      setDecisionModalRequest(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.cancelRequest"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const executeCarryoverMutation = useMutation({
    mutationFn: (payload: ExecuteCarryoverRequest) => repo.executeCarryover(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-reports-summary"] });
      setCarryoverModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.executeCarryover"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  const recordSettlementMutation = useMutation({
    mutationFn: (payload: RecordLeaveSettlementRequest) => repo.recordSettlement(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-balances"] });
      queryClient.invalidateQueries({ queryKey: ["hrms", tenantScope, "leave-reports-summary"] });
      setSettlementModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.recordSettlement"),
      });
    },
    onError: (err: unknown) => {
      toastError(err instanceof Error ? err.message : t("common.unknownError"));
    },
  });

  return {
    // State
    activeTab,
    setActiveTab,
    selectedYear,
    setSelectedYear,
    searchTerm,
    setSearchTerm,
    page,
    setPage,

    // Leave Requests filter state
    requestStatusFilter,
    setRequestStatusFilter,
    requestStaffFilter,
    setRequestStaffFilter,
    requestLeaveTypeFilter,
    setRequestLeaveTypeFilter,
    requestPage,
    setRequestPage,

    // Data
    balances: balancesQuery.data?.items ?? [],
    balancesPagination: {
      totalCount: balancesQuery.data?.totalCount ?? 0,
      page: balancesQuery.data?.page ?? 1,
      pageSize: balancesQuery.data?.pageSize ?? 20,
      totalPages: balancesQuery.data?.totalPages ?? 1,
    },
    isBalancesLoading: balancesQuery.isLoading,

    requests: requestsQuery.data?.items ?? [],
    requestsPagination: {
      totalCount: requestsQuery.data?.totalCount ?? 0,
      page: requestsQuery.data?.page ?? 1,
      pageSize: requestsQuery.data?.pageSize ?? 20,
      totalPages: requestsQuery.data?.totalPages ?? 1,
    },
    isRequestsLoading: requestsQuery.isLoading,

    leaveTypes: typesQuery.data ?? [],
    isLeaveTypesLoading: typesQuery.isLoading,
    holidays: holidaysQuery.data ?? [],
    isHolidaysLoading: holidaysQuery.isLoading,

    // Modal Triggers
    adjustModalStaff,
    setAdjustModalStaff,
    openingModalStaff,
    setOpeningModalStaff,
    entitlementModalStaff,
    setEntitlementModalStaff,

    leaveTypeModalOpen,
    setLeaveTypeModalOpen,
    editingLeaveType,
    setEditingLeaveType,

    holidayModalOpen,
    setHolidayModalOpen,
    editingHoliday,
    setEditingHoliday,

    submitRequestModalOpen,
    setSubmitRequestModalOpen,
    decisionModalAction,
    setDecisionModalAction,
    decisionModalRequest,
    setDecisionModalRequest,

    // Actions
    adjustBalance: (payload: AdjustBalancePayload) => {
      if (!adjustModalStaff) return;
      adjustBalanceMutation.mutate({
        staffMemberId: adjustModalStaff.staffMemberId,
        year: selectedYear,
        payload,
      });
    },
    isAdjusting: adjustBalanceMutation.isPending,

    setOpeningBalance: (payload: SetOpeningBalancePayload) => {
      if (!openingModalStaff) return;
      setOpeningBalanceMutation.mutate({
        staffMemberId: openingModalStaff.staffMemberId,
        year: selectedYear,
        payload,
      });
    },
    isSettingOpening: setOpeningBalanceMutation.isPending,

    calculateEntitlement: (payload: CalculateEntitlementPayload) => {
      if (!entitlementModalStaff) return;
      calculateEntitlementMutation.mutate({
        staffMemberId: entitlementModalStaff.staffMemberId,
        year: selectedYear,
        payload,
      });
    },
    isCalculatingEntitlement: calculateEntitlementMutation.isPending,
    previewEntitlement,

    saveLeaveType: (data: Record<string, unknown>) => {
      if (editingLeaveType) {
        updateLeaveTypeMutation.mutate({ id: editingLeaveType.id, data });
      } else {
        createLeaveTypeMutation.mutate(data);
      }
    },
    isSavingLeaveType: createLeaveTypeMutation.isPending || updateLeaveTypeMutation.isPending,

    seedDefaultTypes: () => seedDefaultTypesMutation.mutate(),
    isSeedingDefaults: seedDefaultTypesMutation.isPending,

    saveHoliday: (data: Record<string, unknown>) => {
      if (editingHoliday) {
        updateHolidayMutation.mutate({ id: editingHoliday.id, data });
      } else {
        createHolidayMutation.mutate(data);
      }
    },
    isSavingHoliday: createHolidayMutation.isPending || updateHolidayMutation.isPending,

    deleteHoliday: (id: string) => deleteHolidayMutation.mutate(id),
    isDeletingHoliday: deleteHolidayMutation.isPending,

    // Leave Requests actions
    submitLeaveRequest: (payload: CreateLeaveRequestPayload) => {
      submitRequestMutation.mutate(payload);
    },
    isSubmittingRequest: submitRequestMutation.isPending,

    openDecisionModal: (request: LeaveRequest, action: "approve" | "reject" | "cancel") => {
      setDecisionModalRequest(request);
      setDecisionModalAction(action);
    },

    executeDecision: (reason: string) => {
      if (!decisionModalRequest || !decisionModalAction) return;

      if (decisionModalAction === "approve") {
        approveRequestMutation.mutate({
          id: decisionModalRequest.id,
          payload: { decisionReason: reason || undefined },
        });
      } else if (decisionModalAction === "reject") {
        rejectRequestMutation.mutate({
          id: decisionModalRequest.id,
          payload: { reason },
        });
      } else if (decisionModalAction === "cancel") {
        cancelRequestMutation.mutate({
          id: decisionModalRequest.id,
          payload: { reason },
        });
      }
    },
    isExecutingDecision:
      approveRequestMutation.isPending ||
      rejectRequestMutation.isPending ||
      cancelRequestMutation.isPending,

    // Sprint 03 Reports, Carryover & Settlement
    carryoverModalOpen,
    setCarryoverModalOpen,
    settlementModalStaff,
    setSettlementModalStaff,
    upcomingDaysFilter,
    setUpcomingDaysFilter,
    reportBranchFilter,
    setReportBranchFilter,
    summaryReport: summaryReportQuery.data,
    isLoadingSummaryReport: summaryReportQuery.isLoading,
    upcomingLeaves: upcomingLeavesQuery.data || [],
    isLoadingUpcomingLeaves: upcomingLeavesQuery.isLoading,
    executeCarryover: (payload: ExecuteCarryoverRequest) =>
      executeCarryoverMutation.mutate(payload),
    isExecutingCarryover: executeCarryoverMutation.isPending,
    recordSettlement: (payload: RecordLeaveSettlementRequest) =>
      recordSettlementMutation.mutate(payload),
    isRecordingSettlement: recordSettlementMutation.isPending,
    calculateWorkingDays: (params: { staffMemberId: string; startDate: string; endDate: string }) =>
      repo.calculateWorkingDays(params),
  };
}
