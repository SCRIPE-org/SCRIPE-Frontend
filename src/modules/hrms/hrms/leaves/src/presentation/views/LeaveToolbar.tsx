import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import type { LeavePanelProps } from "./LeavePanelProps";
export function LeaveToolbar({ vm }: LeavePanelProps) {
  const { t } = useI18n();
  const { canAdjustBalance, canSubmitRequest, canManageLeaveTypes, canManageHolidays } =
    vm.permissions;
  const [year] = useState(() => new Date().getFullYear());
  const start = Math.min(2024, year - 2);
  const years = Array.from({ length: Math.max(2028, year + 2) - start + 1 }, (_, i) => start + i);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-nx-ink">
          {t("leaves.title")}
        </h1>
        <p className="text-xs sm:text-sm text-nx-ink-3">{t("leaves.subtitle")}</p>
      </div>

      {/* Global Toolbar Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Year Selector (for Balances, Holidays, and Reports) */}
        {(vm.activeTab === "balances" ||
          vm.activeTab === "holidays" ||
          vm.activeTab === "reports") && (
          <div className="flex items-center gap-1.5 rounded-lg border border-nx-line bg-nx-surface px-2.5 py-1">
            <span className="text-xs text-nx-ink-3">{t("leaves.year")}:</span>
            <Select
              value={vm.selectedYear.toString()}
              onValueChange={(val) => vm.setSelectedYear(parseInt(val, 10))}
            >
              <SelectTrigger
                aria-label={t("leaves.year")}
                className="h-6 w-20 border-0 bg-transparent px-1 text-xs font-mono font-bold text-nx-ink shadow-none focus:ring-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                {years.map((y) => (
                  <SelectItem key={y} value={y.toString()}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {vm.activeTab === "balances" && canAdjustBalance && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => vm.openEntitlementModal(null)}
              className="border-nx-line text-xs text-nx-ink hover:bg-nx-raised"
            >
              {t("leaves.actions.calculateEntitlement")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => vm.openOpeningModal(null)}
              className="border-nx-line text-xs text-nx-ink hover:bg-nx-raised"
            >
              {t("leaves.actions.setOpening")}
            </Button>
            <Button
              size="sm"
              onClick={() => vm.openAdjustModal(null)}
              className="text-xs font-semibold"
            >
              {t("leaves.actions.adjustBalance")}
            </Button>
          </>
        )}

        {vm.activeTab === "reports" && canAdjustBalance && (
          <Button
            size="sm"
            onClick={() => vm.setCarryoverModalOpen(true)}
            className="text-xs font-semibold"
          >
            {t("leaves.actions.executeCarryover")}
          </Button>
        )}

        {vm.activeTab === "requests" && canSubmitRequest && (
          <Button
            size="sm"
            onClick={() => vm.setSubmitRequestModalOpen(true)}
            className="text-xs font-semibold"
          >
            + {t("leaves.actions.submitRequest")}
          </Button>
        )}

        {vm.activeTab === "types" && canManageLeaveTypes && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={vm.seedDefaultTypes}
              disabled={vm.isSeedingDefaults}
              className="border-nx-line text-xs text-nx-ink hover:bg-nx-raised"
            >
              {vm.isSeedingDefaults ? t("common.loading") : t("leaves.actions.seedDefaults")}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                vm.setEditingLeaveType(null);
                vm.setLeaveTypeModalOpen(true);
              }}
              className="text-xs font-medium"
            >
              + {t("leaves.actions.newLeaveType")}
            </Button>
          </>
        )}

        {vm.activeTab === "holidays" && canManageHolidays && (
          <Button
            size="sm"
            onClick={() => {
              vm.setEditingHoliday(null);
              vm.setHolidayModalOpen(true);
            }}
            className="text-xs font-medium"
          >
            + {t("leaves.actions.newHoliday")}
          </Button>
        )}
      </div>
    </div>
  );
}
