import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { useAppStore } from "@core/store/useAppStore";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";

export function useLeaveAccess() {
  const tenantScope = useCurrentTenantId() ?? "platform";
  const userId = useAppStore((s) => s.user?.id ?? null);
  const tabs = {
    balances: usePermission(HRMS_PERMISSIONS.LEAVE_BALANCE_VIEW),
    requests: usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_VIEW),
    types: usePermission(HRMS_PERMISSIONS.LEAVE_TYPE_VIEW),
    holidays: usePermission(HRMS_PERMISSIONS.PUBLIC_HOLIDAY_VIEW),
    reports: usePermission(HRMS_PERMISSIONS.LEAVE_REPORT_VIEW),
  };
  const canAdjustBalance = usePermission(HRMS_PERMISSIONS.LEAVE_BALANCE_ADJUST);
  const canSubmitRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_CREATE);
  const canApproveRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_APPROVE);
  const canRejectRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_REJECT);
  const canCancelRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_CANCEL);
  const canManageLeaveTypes = usePermission(HRMS_PERMISSIONS.LEAVE_TYPE_MANAGE);
  const canManageHolidays = usePermission(HRMS_PERMISSIONS.PUBLIC_HOLIDAY_MANAGE);

  const permissions = {
    canAdjustBalance,
    canSubmitRequest,
    canApproveRequest,
    canRejectRequest,
    canCancelRequest,
    canManageLeaveTypes,
    canManageHolidays,
  };
  const key = JSON.stringify([tenantScope, userId, tabs, permissions]);
  return { tenantScope, userId, tabs, permissions, key };
}
export type LeaveTab = keyof ReturnType<typeof useLeaveAccess>["tabs"];
export const leaveTabs: LeaveTab[] = ["balances", "requests", "types", "holidays", "reports"];
