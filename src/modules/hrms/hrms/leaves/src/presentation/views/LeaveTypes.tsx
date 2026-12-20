import { useI18n } from "@core/providers/i18n-provider";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import type { LeaveType } from "../../domain/entities/LeaveType";
import type { LeavePanelProps } from "./LeavePanelProps";
import { LEAVE_CATEGORY_LABEL_KEYS } from "../components/LeaveTypeModal";
export function LeaveTypes({ vm }: LeavePanelProps) {
  const { t } = useI18n();
  const { canManageLeaveTypes } = vm.permissions;
  return (
    <TanStackCrudTable<LeaveType>
      tableId="hrms.leaves.types"
      data={vm.leaveTypes}
      columns={
        [
          {
            key: "code",
            label: t("leaves.types.columns.code"),
            render: (_v, item) => (
              <span className="font-mono font-bold text-primary" dir="auto">
                {item.code}
              </span>
            ),
          },
          {
            key: "name",
            label: t("leaves.types.columns.name"),
            render: (_v, item) => (
              <div>
                <div className="font-medium text-nx-ink">{item.nameEn}</div>
                <div className="text-[11px] text-nx-ink-3">{item.nameAr}</div>
              </div>
            ),
          },
          {
            key: "category",
            label: t("leaves.types.columns.category"),
            render: (_v, item) => (
              <Badge className="border-nx-line bg-nx-raised text-[10px] text-nx-ink">
                {Object.prototype.hasOwnProperty.call(LEAVE_CATEGORY_LABEL_KEYS, item.category)
                  ? t(LEAVE_CATEGORY_LABEL_KEYS[item.category])
                  : item.category}
              </Badge>
            ),
          },
          {
            key: "deductsFromAnnualBalance",
            label: t("leaves.types.columns.charging"),
            render: (_v, item) =>
              item.deductsFromAnnualBalance ? (
                <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                  {t("leaves.types.charging.deductsAnnual")}
                </Badge>
              ) : (
                <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px]">
                  {t("leaves.types.charging.separate")}
                </Badge>
              ),
          },
          {
            key: "limits",
            label: t("leaves.types.columns.limits"),
            hideOnMobile: true,
            render: (_v, item) => (
              <span className="text-nx-ink-2" dir="ltr">
                {item.maxDaysPerYear > 0
                  ? t("leaves.common.perYear", { count: item.maxDaysPerYear })
                  : "∞"}{" "}
                |{" "}
                {item.maxConsecutiveDays > 0
                  ? t("leaves.common.consecutive", { count: item.maxConsecutiveDays })
                  : "∞"}
              </span>
            ),
          },
          {
            key: "isPaid",
            label: t("leaves.types.columns.paid"),
            render: (_v, item) =>
              item.isPaid ? (
                <span className="text-success font-medium">{t("leaves.common.paid")}</span>
              ) : (
                <span className="text-nx-ink-3 font-medium">{t("leaves.common.unpaid")}</span>
              ),
          },
          {
            key: "isActive",
            label: t("leaves.types.columns.status"),
            render: (_v, item) => (
              <CellStatusDot
                label={item.isActive ? t("common.active") : t("common.inactive")}
                tone={item.isActive ? "success" : "neutral"}
              />
            ),
          },
        ] satisfies DataGridColumn<LeaveType>[]
      }
      loading={vm.isLeaveTypesLoading}
      hideToolbar
      hidePagination
      enableResponsiveColumns
      stickyActions={canManageLeaveTypes}
      emptyMessage={t("leaves.types.empty")}
      renderRowActionButtons={
        canManageLeaveTypes
          ? (item) => (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  vm.setEditingLeaveType(item);
                  vm.setLeaveTypeModalOpen(true);
                }}
                className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
              >
                {t("common.edit")}
              </Button>
            )
          : undefined
      }
    />
  );
}
