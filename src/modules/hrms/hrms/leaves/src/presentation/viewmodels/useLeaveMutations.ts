import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type {
  AdjustBalancePayload,
  SetOpeningBalancePayload,
  CalculateEntitlementPayload,
  CreateLeaveRequestPayload,
  ApproveLeaveRequestPayload,
  RejectLeaveRequestPayload,
  CancelLeaveRequestPayload,
  ExecuteCarryoverRequest,
  RecordLeaveSettlementRequest,
} from "../../domain/interfaces/ILeaveService";
import type { useLeaveAccess } from "./useLeaveAccess";
import type { useLeaveModals } from "./useLeaveModals";

const balance = ["leave-balances", "leave-reports-summary"];
const requests = [...balance, "leave-requests", "leave-reports-upcoming"];
interface Scope {
  tenantScope: string;
  isCurrent: () => boolean;
}
function useLeaveMutation<T = void>(
  scope: Scope & { reportError: (err: unknown) => void },
  allowed: boolean,
  resources: readonly string[],
  run: (payload: T) => Promise<unknown>,
  success: () => void,
) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (payload: T) => {
      if (!allowed || !scope.isCurrent())
        throw new DOMException("Leave action unavailable", "AbortError");
      return run(payload);
    },
    onSuccess: () => {
      for (const resource of resources)
        void client.invalidateQueries({ queryKey: ["hrms", scope.tenantScope, resource] });
      if (scope.isCurrent()) success();
    },
    onError: (err: unknown) => {
      if (scope.isCurrent() && allowed) scope.reportError(err);
    },
  });
}

export function useLeaveMutations(
  context: Scope,
  permissions: ReturnType<typeof useLeaveAccess>["permissions"],
  modals: ReturnType<typeof useLeaveModals>,
) {
  const {
    setAdjustModalOpen,
    setAdjustModalStaff,
    setOpeningModalOpen,
    setOpeningModalStaff,
    setEntitlementModalOpen,
    setEntitlementModalStaff,
    setLeaveTypeModalOpen,
    setEditingLeaveType,
    setHolidayModalOpen,
    setEditingHoliday,
    setSubmitRequestModalOpen,
    setDecisionModalAction,
    setDecisionModalRequest,
    setCarryoverModalOpen,
    setSettlementModalStaff,
  } = modals;
  const { success: toastSuccess, error } = useEnhancedToast();
  const scope = {
    ...context,
    reportError: (err: unknown) =>
      error(err instanceof Error ? err.message : t("common.unknownError")),
  };
  const { t } = useI18n();
  const repo = hrmsContainer.leaveRepository;
  const adjustBalanceMutation = useLeaveMutation(
    scope,
    permissions.canAdjustBalance,
    balance,
    ({
      staffMemberId,
      year,
      payload,
    }: {
      staffMemberId: string;
      year: number;
      payload: AdjustBalancePayload;
    }) => repo.adjustBalance(staffMemberId, year, payload),
    () => {
      setAdjustModalOpen(false);
      setAdjustModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.adjustBalance"),
      });
    },
  );
  const setOpeningBalanceMutation = useLeaveMutation(
    scope,
    permissions.canAdjustBalance,
    balance,
    ({
      staffMemberId,
      year,
      payload,
    }: {
      staffMemberId: string;
      year: number;
      payload: SetOpeningBalancePayload;
    }) => repo.setOpeningBalance(staffMemberId, year, payload),
    () => {
      setOpeningModalOpen(false);
      setOpeningModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.setOpening"),
      });
    },
  );
  const calculateEntitlementMutation = useLeaveMutation(
    scope,
    permissions.canAdjustBalance,
    balance,
    ({
      staffMemberId,
      year,
      payload,
    }: {
      staffMemberId: string;
      year: number;
      payload: CalculateEntitlementPayload;
    }) => repo.calculateEntitlement(staffMemberId, year, payload),
    () => {
      setEntitlementModalOpen(false);
      setEntitlementModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.calculateEntitlement"),
      });
    },
  );
  const createLeaveTypeMutation = useLeaveMutation(
    scope,
    permissions.canManageLeaveTypes,
    ["leave-types"],
    (data: Record<string, unknown>) => repo.createLeaveType(data),
    () => {
      setLeaveTypeModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.newLeaveType"),
      });
    },
  );
  const updateLeaveTypeMutation = useLeaveMutation(
    scope,
    permissions.canManageLeaveTypes,
    ["leave-types"],
    ({ id, data }: { id: string; data: Record<string, unknown> }) => repo.updateLeaveType(id, data),
    () => {
      setLeaveTypeModalOpen(false);
      setEditingLeaveType(null);
      toastSuccess(t("common.success"));
    },
  );
  const seedDefaultTypesMutation = useLeaveMutation(
    scope,
    permissions.canManageLeaveTypes,
    ["leave-types"],
    () => repo.seedDefaultLeaveTypes(),
    () => {
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.seedDefaults"),
      });
    },
  );
  const createHolidayMutation = useLeaveMutation(
    scope,
    permissions.canManageHolidays,
    ["public-holidays"],
    (data: Record<string, unknown>) => repo.createPublicHoliday(data),
    () => {
      setHolidayModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.newHoliday"),
      });
    },
  );
  const updateHolidayMutation = useLeaveMutation(
    scope,
    permissions.canManageHolidays,
    ["public-holidays"],
    ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      repo.updatePublicHoliday(id, data),
    () => {
      setHolidayModalOpen(false);
      setEditingHoliday(null);
      toastSuccess(t("common.success"));
    },
  );
  const deleteHolidayMutation = useLeaveMutation(
    scope,
    permissions.canManageHolidays,
    ["public-holidays"],
    (id: string) => repo.deletePublicHoliday(id),
    () => {
      toastSuccess(t("common.success"));
    },
  );
  const submitRequestMutation = useLeaveMutation(
    scope,
    permissions.canSubmitRequest,
    requests,
    (payload: CreateLeaveRequestPayload) => repo.submitLeaveRequest(payload),
    () => {
      setSubmitRequestModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.submitRequest"),
      });
    },
  );
  const approveRequestMutation = useLeaveMutation(
    scope,
    permissions.canApproveRequest,
    requests,
    ({ id, payload }: { id: string; payload: ApproveLeaveRequestPayload }) =>
      repo.approveLeaveRequest(id, payload),
    () => {
      setDecisionModalAction(null);
      setDecisionModalRequest(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.approve"),
      });
    },
  );
  const rejectRequestMutation = useLeaveMutation(
    scope,
    permissions.canRejectRequest,
    requests,
    ({ id, payload }: { id: string; payload: RejectLeaveRequestPayload }) =>
      repo.rejectLeaveRequest(id, payload),
    () => {
      setDecisionModalAction(null);
      setDecisionModalRequest(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.reject"),
      });
    },
  );
  const cancelRequestMutation = useLeaveMutation(
    scope,
    permissions.canCancelRequest,
    requests,
    ({ id, payload }: { id: string; payload: CancelLeaveRequestPayload }) =>
      repo.cancelLeaveRequest(id, payload),
    () => {
      setDecisionModalAction(null);
      setDecisionModalRequest(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.cancelRequest"),
      });
    },
  );
  const executeCarryoverMutation = useLeaveMutation(
    scope,
    permissions.canAdjustBalance,
    balance,
    (payload: ExecuteCarryoverRequest) => repo.executeCarryover(payload),
    () => {
      setCarryoverModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.executeCarryover"),
      });
    },
  );
  const recordSettlementMutation = useLeaveMutation(
    scope,
    permissions.canAdjustBalance,
    balance,
    (payload: RecordLeaveSettlementRequest) => repo.recordSettlement(payload),
    () => {
      setSettlementModalStaff(null);
      toastSuccess({
        title: t("common.success"),
        description: t("leaves.actions.recordSettlement"),
      });
    },
  );
  return {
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
  };
}
