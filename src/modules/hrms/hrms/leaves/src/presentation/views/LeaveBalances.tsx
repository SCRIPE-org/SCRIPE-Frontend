import { useI18n } from "@core/providers/i18n-provider";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type { LeavePanelProps } from "./LeavePanelProps";
export function LeaveBalances({ vm }: LeavePanelProps) {
  const { t } = useI18n();
  const { canAdjustBalance } = vm.permissions;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-full sm:max-w-xs">
          <Input
            aria-label={t("leaves.actions.searchPlaceholder")}
            value={vm.searchTerm}
            onChange={(e) => vm.setSearchTerm(e.target.value)}
            placeholder={t("leaves.actions.searchPlaceholder")}
            className="border-nx-line bg-nx-surface text-nx-ink text-xs"
          />
        </div>
      </div>

      <TanStackCrudTable<LeaveBalance>
        tableId="hrms.leaves.balances"
        data={vm.balances}
        columns={
          [
            {
              key: "staffFullName",
              label: t("leaves.balances.columns.employee"),
              render: (_v, item) => (
                <div>
                  <div className="font-medium text-nx-ink">{item.staffFullName}</div>
                  <div className="font-mono text-[11px] text-primary" dir="ltr">
                    {item.employeeCode}
                  </div>
                </div>
              ),
            },
            {
              key: "departmentName",
              label: t("leaves.balances.columns.department"),
              hideOnMobile: true,
              render: (_v, item) => (
                <span className="text-nx-ink-2">{item.departmentName || "—"}</span>
              ),
            },
            {
              key: "entitledDays",
              label: t("leaves.balances.columns.entitled"),
              align: "center",
              render: (_v, item) => (
                <span className="font-mono font-medium text-nx-ink">{item.entitledDays}</span>
              ),
            },
            {
              key: "openingBalanceDays",
              label: t("leaves.balances.columns.opening"),
              align: "center",
              hideOnMobile: true,
              render: (_v, item) => (
                <span className="font-mono text-nx-ink-2">{item.openingBalanceDays}</span>
              ),
            },
            {
              key: "carriedOverDays",
              label: t("leaves.balances.columns.carriedOver"),
              align: "center",
              hideOnMobile: true,
              render: (_v, item) => (
                <span className="font-mono text-nx-ink-2">{item.carriedOverDays}</span>
              ),
            },
            {
              key: "adjustedDays",
              label: t("leaves.balances.columns.adjusted"),
              align: "center",
              hideOnMobile: true,
              render: (_v, item) =>
                item.adjustedDays !== 0 ? (
                  <span
                    className={`font-mono ${
                      item.adjustedDays > 0 ? "text-success" : "text-destructive"
                    }`}
                  >
                    {item.adjustedDays > 0 ? `+${item.adjustedDays}` : item.adjustedDays}
                  </span>
                ) : (
                  <span className="font-mono text-nx-ink-2">0</span>
                ),
            },
            {
              key: "usedDays",
              label: t("leaves.balances.columns.used"),
              align: "center",
              render: (_v, item) => (
                <span className="font-mono text-destructive">{item.usedDays}</span>
              ),
            },
            {
              key: "remainingDays",
              label: t("leaves.balances.columns.remaining"),
              align: "center",
              render: (_v, item) => (
                <span className="font-mono font-bold text-primary text-sm">
                  {item.remainingDays}
                </span>
              ),
            },
            {
              key: "requiresReview",
              label: t("leaves.balances.columns.status"),
              render: (_v, item) => (
                <CellStatusDot
                  label={
                    item.requiresReview
                      ? t("leaves.balances.status.requiresReview")
                      : t("leaves.balances.status.standard")
                  }
                  tone={item.requiresReview ? "warning" : "success"}
                />
              ),
            },
          ] satisfies DataGridColumn<LeaveBalance>[]
        }
        loading={vm.isBalancesLoading}
        hideToolbar
        page={vm.balancesPagination.page}
        pageSize={vm.balancesPagination.pageSize}
        totalCount={vm.balancesPagination.totalCount}
        onPageChange={vm.setPage}
        enableResponsiveColumns
        stickyActions={canAdjustBalance}
        emptyMessage={t("leaves.balances.empty")}
        renderRowActionButtons={
          canAdjustBalance
            ? (item) => (
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => vm.setEntitlementModalStaff(item)}
                    className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                  >
                    {t("leaves.actions.calculateEntitlement")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => vm.setAdjustModalStaff(item)}
                    className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                  >
                    {t("leaves.actions.adjustBalance")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => vm.setOpeningModalStaff(item)}
                    className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                  >
                    {t("leaves.actions.setOpening")}
                  </Button>
                </div>
              )
            : undefined
        }
      />
    </div>
  );
}
