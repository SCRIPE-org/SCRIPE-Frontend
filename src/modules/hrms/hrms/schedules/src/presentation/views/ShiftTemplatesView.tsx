"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Plus, Edit2, Trash2, CalendarDays, Moon } from "lucide-react";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import type { ShiftTemplate } from "../../domain/entities/ShiftTemplate";
import { useShiftTemplatesViewModel } from "../viewmodels/useShiftTemplatesViewModel";
import { ShiftTemplateModal } from "../components/ShiftTemplateModal";

export function ShiftTemplatesView() {
  const { t } = useI18n();
  const vm = useShiftTemplatesViewModel();
  const canCreate = usePermission(HRMS_PERMISSIONS.SHIFT_TEMPLATE_CREATE);
  const canUpdate = usePermission(HRMS_PERMISSIONS.SHIFT_TEMPLATE_UPDATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.SHIFT_TEMPLATE_DELETE);

  const columns = useMemo<DataGridColumn<ShiftTemplate>[]>(
    () => [
      {
        key: "code",
        label: t("shiftTemplates.fields.code"),
        sortable: true,
        render: (_v, item) => (
          <div className="flex items-center gap-2">
            {item.colorHex && (
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.colorHex }}
              />
            )}
            <span className="font-mono font-medium text-primary" dir="ltr">
              {item.code}
            </span>
          </div>
        ),
      },
      {
        key: "name",
        label: t("shiftTemplates.fields.name"),
        sortable: true,
        render: (_v, item) => <span className="font-medium text-nx-ink">{item.name}</span>,
      },
      {
        key: "formattedTimeSpan",
        label: t("shiftTemplates.workingWindow"),
        render: (_v, item) => (
          <div className="flex items-center gap-1.5 font-mono text-nx-ink" dir="ltr">
            <span>{item.formattedTimeSpan}</span>
            {item.isOvernight && (
              <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px] px-1 py-0 gap-0.5">
                <Moon className="h-2.5 w-2.5" />
                {t("shiftTemplates.overnightShort")}
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: "durationHours",
        label: t("shiftTemplates.duration"),
        render: (_v, item) => (
          <span className="font-mono font-medium text-nx-ink">
            {item.durationHours.toFixed(1)} {t("workSchedules.hrsShort")}
          </span>
        ),
      },
      {
        key: "breakMinutes",
        label: t("shiftTemplates.breakLabel"),
        hideOnMobile: true,
        render: (_v, item) => (
          <span className="font-mono text-xs text-nx-ink-2">
            {item.breakMinutes} {t("shiftTemplates.minsShort")}
          </span>
        ),
      },
      {
        key: "graceRules",
        label: t("shiftTemplates.graceRules"),
        hideOnMobile: true,
        render: (_v, item) => (
          <span className="text-xs font-mono text-nx-ink-2" dir="ltr">
            +{item.graceLateMinutes}m / -{item.graceEarlyDepartureMinutes}m
          </span>
        ),
      },
      {
        key: "isActive",
        label: t("shiftTemplates.status"),
        render: (_v, item) => (
          <CellStatusDot
            label={
              item.isActive
                ? t("shiftTemplates.activeStatus")
                : t("shiftTemplates.inactiveStatus")
            }
            tone={item.isActive ? "success" : "neutral"}
          />
        ),
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
              {t("shiftTemplates.title")}
            </h1>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-xs">
              {t("shiftTemplates.badge")}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("shiftTemplates.description")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/hrms/work-schedules">
            <Button
              variant="outline"
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <CalendarDays className="h-4 w-4" />
              {t("shiftTemplates.workSchedulesLink")}
            </Button>
          </Link>
          {canCreate && (
            <Button
              onClick={vm.openCreateModal}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
            >
              <Plus className="h-4 w-4" />
              {t("shiftTemplates.addNew")}
            </Button>
          )}
        </div>
      </div>

      {/* 2. Unified Data Workbench */}
      <TanStackCrudTable<ShiftTemplate>
        tableId="hrms.schedules.shifts"
        data={vm.items}
        columns={columns}
        loading={vm.isLoading}
        error={vm.error}
        onRetry={vm.loadData}
        searchValue={vm.search}
        onSearch={(value) => {
          vm.setSearch(value);
          vm.setPage(1);
        }}
        searchPlaceholder={t("shiftTemplates.searchPlaceholder")}
        hasActiveFilters={Boolean(vm.search)}
        onClearFilters={() => {
          vm.setSearch("");
          vm.setPage(1);
        }}
        page={vm.page}
        pageSize={vm.pageSize}
        totalCount={vm.totalCount}
        onPageChange={vm.setPage}
        onPageSizeChange={(next) => {
          vm.setPageSize(next);
          vm.setPage(1);
        }}
        enableResponsiveColumns
        stickyActions={canUpdate || canDelete}
        emptyMessage={
          vm.search ? t("shiftTemplates.emptyFiltered") : t("shiftTemplates.emptyInitial")
        }
        renderRowActionButtons={
          canUpdate || canDelete
            ? (item) => (
                <div className="flex items-center justify-end gap-1">
                  {canUpdate && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Edit shift template"
                      onClick={() => vm.openEditModal(item)}
                      className="h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Delete shift template"
                      onClick={() => vm.setDeletingId(item.id)}
                      className="h-8 w-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )
            : undefined
        }
      />

      {/* 4. Create / Edit Dialog */}
      <ShiftTemplateModal
        open={vm.isModalOpen}
        onOpenChange={vm.setIsModalOpen}
        editingItem={vm.editingItem}
        onSave={vm.handleSave}
        isSaving={vm.isSaving}
        error={vm.saveError}
      />

      {/* 5. Inactivation / Delete Confirmation */}
      <ConfirmationDialog
        open={!!vm.deletingId}
        onOpenChange={(open) => !open && vm.setDeletingId(null)}
        title={t("shiftTemplates.deleteTitle")}
        description={t("shiftTemplates.deleteConfirm")}
        confirmText={t("shiftTemplates.deleteShiftBtn")}
        variant="destructive"
        onConfirm={vm.handleDelete}
      />
    </div>
  );
}
