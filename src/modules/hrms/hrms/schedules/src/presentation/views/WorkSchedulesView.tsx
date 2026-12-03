"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Edit2, Trash2, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import type { WorkSchedule } from "../../domain/entities/WorkSchedule";
import { useWorkSchedulesViewModel } from "../viewmodels/useWorkSchedulesViewModel";
import { WorkScheduleModal } from "../components/WorkScheduleModal";
import { WeeklySchedulePreview } from "../components/WeeklySchedulePreview";

export function WorkSchedulesView() {
  const { t } = useI18n();
  const vm = useWorkSchedulesViewModel();
  const canCreate = usePermission(HRMS_PERMISSIONS.WORK_SCHEDULE_CREATE);
  const canUpdate = usePermission(HRMS_PERMISSIONS.WORK_SCHEDULE_UPDATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.WORK_SCHEDULE_DELETE);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const columns = useMemo<DataGridColumn<WorkSchedule>[]>(
    () => [
      {
        key: "code",
        label: t("workSchedules.fields.code"),
        sortable: true,
        render: (_v, item) => (
          <span className="font-mono font-medium text-primary" dir="ltr">
            {item.code}
          </span>
        ),
      },
      {
        key: "name",
        label: t("workSchedules.fields.name"),
        sortable: true,
        render: (_v, item) => (
          <div>
            <div className="font-medium text-nx-ink">{item.name}</div>
            {item.description && (
              <div className="text-xs text-nx-ink-3 truncate max-w-xs mt-0.5">
                {item.description}
              </div>
            )}
          </div>
        ),
      },
      {
        key: "weeklyHours",
        label: t("workSchedules.weeklyHours"),
        render: (_v, item) => (
          <span className="font-mono font-medium text-nx-ink">
            {item.weeklyHours.toFixed(1)} {t("workSchedules.hrsShort")}
          </span>
        ),
      },
      {
        key: "workingDaysCount",
        label: t("workSchedules.workingDays"),
        render: (_v, item) => {
          const isExpanded = expandedIds.includes(item.id);
          return (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedIds((prev) =>
                  prev.includes(item.id)
                    ? prev.filter((id) => id !== item.id)
                    : [...prev, item.id]
                );
              }}
              className="h-7 px-2 text-xs text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised gap-1"
            >
              <span>
                {item.workingDaysCount} {t("workSchedules.daysCount")}
              </span>
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </Button>
          );
        },
      },
      {
        key: "gracePeriods",
        label: t("workSchedules.gracePeriods"),
        hideOnMobile: true,
        render: (_v, item) => (
          <div className="text-xs font-mono text-nx-ink-2">
            <div>
              {t("workSchedules.lateShort")}: +{item.graceLateMinutes}m
            </div>
            <div>
              {t("workSchedules.earlyShort")}: -{item.graceEarlyDepartureMinutes}m
            </div>
          </div>
        ),
      },
      {
        key: "isActive",
        label: t("workSchedules.status"),
        render: (_v, item) => (
          <CellStatusDot
            label={
              item.isActive
                ? t("workSchedules.activeStatus")
                : t("workSchedules.inactiveStatus")
            }
            tone={item.isActive ? "success" : "neutral"}
          />
        ),
      },
    ],
    [expandedIds, t]
  );

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
              {t("workSchedules.title")}
            </h1>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-xs">
              {t("workSchedules.badge")}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("workSchedules.description")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/hrms/shift-templates">
            <Button
              variant="outline"
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <Clock className="h-4 w-4" />
              {t("workSchedules.shiftTemplatesLink")}
            </Button>
          </Link>
          {canCreate && (
            <Button
              onClick={vm.openCreateModal}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
            >
              <Plus className="h-4 w-4" />
              {t("workSchedules.addNew")}
            </Button>
          )}
        </div>
      </div>

      {/* 2. Unified Data Workbench */}
      <TanStackCrudTable<WorkSchedule>
        tableId="hrms.schedules.work"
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
        searchPlaceholder={t("workSchedules.searchPlaceholder")}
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
        expandedRowIds={expandedIds}
        onExpandedRowIdsChange={setExpandedIds}
        renderExpandedRow={(item) => (
          <div className="px-2 py-2">
            <div className="text-xs font-medium text-nx-ink-2 mb-1.5">
              {t("workSchedules.weeklyPattern")}
            </div>
            <WeeklySchedulePreview days={item.days} />
          </div>
        )}
        emptyMessage={
          vm.search ? t("workSchedules.emptyFiltered") : t("workSchedules.emptyInitial")
        }
        renderRowActionButtons={
          canUpdate || canDelete
            ? (item) => (
                <div className="flex items-center justify-end gap-1">
                  {canUpdate && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Edit schedule"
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
                      aria-label="Delete schedule"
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
      <WorkScheduleModal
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
        title={t("workSchedules.deleteTitle")}
        description={t("workSchedules.deleteConfirm")}
        confirmText={t("workSchedules.deleteScheduleBtn")}
        variant="destructive"
        onConfirm={vm.handleDelete}
      />
    </div>
  );
}
