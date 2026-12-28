import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { hrmsContainer } from "../../../../di";
import { formatHrmsDate } from "../../../../shared/utils/hrmsDateFormat";
import type { PublicHoliday } from "../../domain/entities/PublicHoliday";
import type { LeavePanelProps } from "./LeavePanelProps";

export function LeaveHolidays({ vm }: LeavePanelProps) {
  const { t, language } = useI18n();
  const tenantId = useCurrentTenantId() ?? "platform";
  const { canManageHolidays } = vm.permissions;
  const [holidayToDelete, setHolidayToDelete] = useState<PublicHoliday | null>(null);

  const branchesQuery = useQuery({
    queryKey: ["hrms", tenantId, "branch-options"],
    queryFn: () => hrmsContainer.staffMemberRepository.getBranchOptions(),
    staleTime: 60 * 1000,
    retry: false,
  });
  const branchNameById = new Map((branchesQuery.data ?? []).map((b) => [b.id, b.name]));

  return (
    <>
      <TanStackCrudTable<PublicHoliday>
        tableId="hrms.leaves.holidays"
        data={vm.holidays}
        columns={
          [
            {
              key: "date",
              label: t("leaves.holidays.columns.date"),
              render: (_v, item) => (
                <span className="font-mono font-medium text-nx-ink tabular-nums" dir="ltr">
                  {formatHrmsDate(item.date, language)}
                </span>
              ),
            },
            {
              key: "name",
              label: t("leaves.holidays.columns.name"),
              render: (_v, item) => (
                <div>
                  <div className="font-medium text-nx-ink">{item.nameEn}</div>
                  <div className="text-[11px] text-nx-ink-3">{item.nameAr}</div>
                </div>
              ),
            },
            {
              key: "branchId",
              label: t("leaves.holidays.columns.scope"),
              render: (_v, item) => (
                <span className="text-nx-ink-2">
                  {item.branchId
                    ? branchNameById.get(item.branchId) ?? t("leaves.holidays.selectedBranch")
                    : t("leaves.holidays.allBranches")}
                </span>
              ),
            },
            {
              key: "isActive",
              label: t("leaves.holidays.columns.status"),
              render: (_v, item) => (
                <CellStatusDot
                  label={item.isActive ? t("common.active") : t("common.inactive")}
                  tone={item.isActive ? "success" : "neutral"}
                />
              ),
            },
          ] satisfies DataGridColumn<PublicHoliday>[]
        }
        loading={vm.isHolidaysLoading}
        hideToolbar
        hidePagination
        enableResponsiveColumns
        stickyActions={canManageHolidays}
        emptyMessage={t("leaves.holidays.empty")}
        renderRowActionButtons={
          canManageHolidays
            ? (item) => (
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      vm.setEditingHoliday(item);
                      vm.setHolidayModalOpen(true);
                    }}
                    className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                  >
                    {t("common.edit")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={vm.isDeletingHoliday}
                    onClick={() => setHolidayToDelete(item)}
                    className="h-7 text-[11px] border-destructive/20 text-destructive hover:bg-destructive/10 px-2"
                  >
                    {t("common.delete")}
                  </Button>
                </div>
              )
            : undefined
        }
      />
      <ConfirmationDialog
        open={!!holidayToDelete}
        onOpenChange={(open) => {
          if (!open) setHolidayToDelete(null);
        }}
        title={t("leaves.holidays.deleteTitle")}
        description={t("leaves.holidays.deleteConfirm", {
          name:
            language === "ar"
              ? holidayToDelete?.nameAr || holidayToDelete?.nameEn || ""
              : holidayToDelete?.nameEn || holidayToDelete?.nameAr || "",
        })}
        confirmText={t("common.delete")}
        cancelText={t("leaves.actions.cancel")}
        variant="destructive"
        isLoading={vm.isDeletingHoliday}
        onConfirm={() => {
          if (!holidayToDelete) return;
          vm.deleteHoliday(holidayToDelete.id);
          setHolidayToDelete(null);
        }}
      />
    </>
  );
}
