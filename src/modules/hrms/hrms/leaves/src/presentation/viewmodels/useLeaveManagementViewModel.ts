import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { hrmsContainer } from "../../../../di";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type { LeaveRequest } from "../../domain/entities/LeaveRequest";
import type {
  AdjustBalancePayload,
  SetOpeningBalancePayload,
  CalculateEntitlementPayload,
  CreateLeaveRequestPayload,
  AnnualLeaveCalculationPreviewModel,
  ExecuteCarryoverRequest,
  RecordLeaveSettlementRequest,
} from "../../domain/interfaces/ILeaveService";
import { useCallback, useLayoutEffect } from "react";
import { useLeaveAccess, leaveTabs, type LeaveTab } from "./useLeaveAccess";
import { useLeaveModals } from "./useLeaveModals";
import { useLeaveMutations } from "./useLeaveMutations";

export function useLeaveManagementViewModel() {
  return useLeaveWorkspace(useLeaveAccess());
}
export function useLeaveWorkspace({
  key,
  tenantScope,
  userId,
  tabs,
  permissions,
}: ReturnType<typeof useLeaveAccess>) {
  const active = useRef<string | null>(null);
  useLayoutEffect(() => {
    active.current = key;
    return () => {
      active.current = null;
    };
  }, [key]);
  const scope = { tenantScope, isCurrent: () => active.current === key };
  const [selectedTab, setActiveTab] = useState<LeaveTab>("balances");
  const activeTab = tabs[selectedTab] ? selectedTab : leaveTabs.find((tab) => tabs[tab]);
  const repo = hrmsContainer.leaveRepository;
  const modals = useLeaveModals();
  const {
    adjustModalStaff,
    openingModalStaff,
    entitlementModalStaff,
    editingLeaveType,
    editingHoliday,
    decisionModalAction,
    decisionModalRequest,
    setDecisionModalAction,
    setDecisionModalRequest,
    submitRequestModalOpen,
  } = modals;
  const {
    adjustBalanceMutation,
    setOpeningBalanceMutation,
    calculateEntitlementMutation,
    createLeaveTypeMutation,
    updateLeaveTypeMutation,
    seedDefaultTypesMutation,
    createHolidayMutation,
    updateHolidayMutation,
    deleteHolidayMutation,
    submitRequestMutation,
    approveRequestMutation,
    rejectRequestMutation,
    cancelRequestMutation,
    executeCarryoverMutation,
    recordSettlementMutation,
  } = useLeaveMutations(scope, permissions, modals);
  const calculateWorkingDays = useCallback(
    (params: { staffMemberId: string; startDate: string; endDate: string }) =>
      repo.calculateWorkingDays(params),
    [repo],
  );
  function canDecide(request: LeaveRequest, action: "approve" | "reject" | "cancel") {
    if (!scope.isCurrent() || !tabs.requests) return false;
    switch (action) {
      case "approve":
        return permissions.canApproveRequest && request.canApprove;
      case "reject":
        return permissions.canRejectRequest && request.canReject;
      case "cancel":
        return permissions.canCancelRequest && request.canCancel;
    }
  }
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  // Leave Requests state & filters
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>("");
  const [requestStaffFilter, setRequestStaffFilter] = useState<string>("");
  const [requestLeaveTypeFilter, setRequestLeaveTypeFilter] = useState<string>("");
  const [requestPage, setRequestPage] = useState<number>(1);
  const [upcomingDaysFilter, setUpcomingDaysFilter] = useState<number>(30);
  const [reportBranchFilter, setReportBranchFilter] = useState<string>("");
  const balancesQuery = useQuery({
    enabled: activeTab === "balances",
    queryKey: ["hrms", tenantScope, "leave-balances", userId, selectedYear, searchTerm, page],
    queryFn: () =>
      repo.getLeaveBalances({
        year: selectedYear,
        search: searchTerm || undefined,
        page,
        pageSize: 20,
      }),
  });

  const requestsQuery = useQuery({
    enabled: activeTab === "requests",
    queryKey: [
      "hrms",
      tenantScope,
      "leave-requests",
      userId,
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
    enabled:
      tabs.types && (activeTab === "types" || activeTab === "requests" || submitRequestModalOpen),
    queryKey: ["hrms", tenantScope, "leave-types", userId],
    queryFn: () => repo.getLeaveTypes(true),
  });

  const holidaysQuery = useQuery({
    enabled: activeTab === "holidays",
    queryKey: ["hrms", tenantScope, "public-holidays", userId, selectedYear],
    queryFn: () => repo.getPublicHolidays(selectedYear),
  });

  const branchesQuery = useQuery({
    enabled: activeTab === "holidays" || modals.holidayModalOpen,
    queryKey: ["hrms", tenantScope, "branch-options"],
    queryFn: () => hrmsContainer.staffMemberRepository.getBranchOptions(),
    staleTime: 60 * 1000,
    retry: false,
  });

  const summaryReportQuery = useQuery({
    queryKey: [
      "hrms",
      tenantScope,
      "leave-reports-summary",
      userId,
      selectedYear,
      reportBranchFilter,
    ],
    queryFn: () => repo.getSummaryReport(selectedYear, reportBranchFilter || undefined),
    enabled: activeTab === "reports",
  });

  const upcomingLeavesQuery = useQuery({
    queryKey: [
      "hrms",
      tenantScope,
      "leave-reports-upcoming",
      userId,
      upcomingDaysFilter,
      reportBranchFilter,
    ],
    queryFn: () =>
      repo.getUpcomingApprovedLeaves(upcomingDaysFilter, reportBranchFilter || undefined),
    enabled: activeTab === "reports",
  });
  const previewEntitlement = async (
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<AnnualLeaveCalculationPreviewModel> => {
    return repo.previewEntitlement(staffMemberId, year, payload);
  };
  return {
    // State
    activeTab,
    permissions,
    tabs,
    setActiveTab,
    selectedYear,
    setSelectedYear: (year: number) => {
      setSelectedYear(year);
      setPage(1);
    },
    searchTerm,
    setSearchTerm: (term: string) => {
      setSearchTerm(term);
      setPage(1);
    },
    page,
    setPage,

    // Leave Requests filter state
    requestStatusFilter,
    setRequestStatusFilter: (val: string) => {
      setRequestStatusFilter(val);
      setRequestPage(1);
    },
    requestStaffFilter,
    setRequestStaffFilter: (val: string) => {
      setRequestStaffFilter(val);
      setRequestPage(1);
    },
    requestLeaveTypeFilter,
    setRequestLeaveTypeFilter: (val: string) => {
      setRequestLeaveTypeFilter(val);
      setRequestPage(1);
    },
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
    branches: branchesQuery.data ?? [],

    ...modals,
    openAdjustModal: (staff: LeaveBalance | null) => {
      modals.setAdjustModalStaff(staff);
      modals.setAdjustModalOpen(true);
    },
    closeAdjustModal: () => {
      modals.setAdjustModalOpen(false);
      modals.setAdjustModalStaff(null);
    },
    openOpeningModal: (staff: LeaveBalance | null) => {
      modals.setOpeningModalStaff(staff);
      modals.setOpeningModalOpen(true);
    },
    closeOpeningModal: () => {
      modals.setOpeningModalOpen(false);
      modals.setOpeningModalStaff(null);
    },
    openEntitlementModal: (staff: LeaveBalance | null) => {
      modals.setEntitlementModalStaff(staff);
      modals.setEntitlementModalOpen(true);
    },
    closeEntitlementModal: () => {
      modals.setEntitlementModalOpen(false);
      modals.setEntitlementModalStaff(null);
    },
    adjustBalance: (payload: AdjustBalancePayload, staffMemberId?: string) => {
      const targetId = staffMemberId ?? adjustModalStaff?.staffMemberId;
      if (!targetId) return;
      adjustBalanceMutation.mutate({
        staffMemberId: targetId,
        year: selectedYear,
        payload,
      });
    },
    isAdjusting: adjustBalanceMutation.isPending,

    setOpeningBalance: (payload: SetOpeningBalancePayload, staffMemberId?: string) => {
      const targetId = staffMemberId ?? openingModalStaff?.staffMemberId;
      if (!targetId) return;
      setOpeningBalanceMutation.mutate({
        staffMemberId: targetId,
        year: selectedYear,
        payload,
      });
    },
    isSettingOpening: setOpeningBalanceMutation.isPending,

    calculateEntitlement: (payload: CalculateEntitlementPayload, staffMemberId?: string) => {
      const targetId = staffMemberId ?? entitlementModalStaff?.staffMemberId;
      if (!targetId) return;
      calculateEntitlementMutation.mutate({
        staffMemberId: targetId,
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
      if (!canDecide(request, action)) return;
      setDecisionModalRequest(request);
      setDecisionModalAction(action);
    },

    executeDecision: (reason: string) => {
      if (
        !decisionModalRequest ||
        !decisionModalAction ||
        !canDecide(decisionModalRequest, decisionModalAction)
      )
        return;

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
    calculateWorkingDays,
  };
}
