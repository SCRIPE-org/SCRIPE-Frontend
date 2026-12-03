"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Plus, Edit2, Trash2, Briefcase, AlertCircle } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@core/ui/dialog";
import { Textarea } from "@core/ui/textarea";
import { Checkbox } from "@core/ui/checkbox";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import type { JobGrade } from "../../domain/entities/JobGrade";
import { useJobGradesViewModel } from "../viewmodels/useJobGradesViewModel";

export function JobGradesView() {
  const { t } = useI18n();
  const vm = useJobGradesViewModel();
  const canCreate = usePermission(HRMS_PERMISSIONS.JOB_GRADE_CREATE);
  const canUpdate = usePermission(HRMS_PERMISSIONS.JOB_GRADE_UPDATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.JOB_GRADE_DELETE);

  const columns = useMemo<DataGridColumn<JobGrade>[]>(
    () => [
      {
        key: "code",
        label: t("jobGrades.fields.code"),
        sortable: true,
        render: (_v, item) => (
          <span className="font-mono font-medium text-primary" dir="ltr">
            {item.code}
          </span>
        ),
      },
      {
        key: "label",
        label: t("jobGrades.fields.label"),
        sortable: true,
        render: (_v, item) => <span className="font-medium text-nx-ink">{item.label}</span>,
      },
      {
        key: "level",
        label: t("jobGrades.fields.level"),
        sortable: true,
        render: (_v, item) => <span className="font-mono text-nx-ink-2">L{item.level}</span>,
      },
      {
        key: "description",
        label: t("jobGrades.fields.description"),
        hideOnMobile: true,
        render: (_v, item) => (
          <span className="text-nx-ink-2 max-w-xs truncate block">
            {item.description || "—"}
          </span>
        ),
      },
      {
        key: "isActive",
        label: t("jobGrades.statusCol"),
        render: (_v, item) => (
          <CellStatusDot
            label={item.isActive ? t("jobGrades.activeStatus") : t("jobGrades.inactiveStatus")}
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
              {t("jobGrades.title")}
            </h1>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-xs">
              {t("jobGrades.tenantCatalog")}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("jobGrades.description")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/hrms/job-positions">
            <Button
              variant="outline"
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <Briefcase className="h-4 w-4" />
              {t("jobGrades.jobPositionsLink")}
            </Button>
          </Link>
          {canCreate && (
            <Button
              onClick={vm.openCreateModal}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
            >
              <Plus className="h-4 w-4" />
              {t("jobGrades.addNew")}
            </Button>
          )}
        </div>
      </div>

      {/* 2. Unified Data Workbench */}
      <TanStackCrudTable<JobGrade>
        tableId="hrms.jobs.grades"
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
        searchPlaceholder={t("jobGrades.searchPlaceholder")}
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
        emptyMessage={vm.search ? t("jobGrades.emptyFiltered") : t("jobGrades.emptyInitial")}
        renderRowActionButtons={
          canUpdate || canDelete
            ? (item) => (
                <div className="flex items-center justify-end gap-1">
                  {canUpdate && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`${t("jobGrades.editTitle")}: ${item.label}`}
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
                      aria-label={`${t("jobGrades.deleteTitle")}: ${item.label}`}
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
      <Dialog open={vm.isModalOpen} onOpenChange={vm.setIsModalOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink">
              {vm.editingItem ? t("jobGrades.editTitle") : t("jobGrades.addNew")}
            </DialogTitle>
          </DialogHeader>

          {vm.saveError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.saveError}</span>
            </div>
          )}

          <form onSubmit={vm.handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">{t("jobGrades.fields.code")} *</Label>
                <Input
                  dir="ltr"
                  value={vm.formData.code}
                  onChange={(e) =>
                    vm.setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  disabled={!!vm.editingItem}
                  placeholder="e.g. GR-01"
                  required
                  className="mt-1 font-mono border-nx-line bg-nx-surface text-nx-ink text-start"
                />
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">{t("jobGrades.fields.level")} *</Label>
                <Input
                  type="number"
                  min={1}
                  max={99}
                  value={vm.formData.level}
                  onChange={(e) =>
                    vm.setFormData((prev) => ({ ...prev, level: parseInt(e.target.value) || 1 }))
                  }
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">{t("jobGrades.fields.label")} *</Label>
              <Input
                dir="auto"
                value={vm.formData.label}
                onChange={(e) =>
                  vm.setFormData((prev) => ({ ...prev, label: e.target.value }))
                }
                placeholder="e.g. Grade 1 - Executive / Lead"
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">{t("jobGrades.fields.description")}</Label>
              <Textarea
                dir="auto"
                value={vm.formData.description}
                onChange={(e) =>
                  vm.setFormData((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="..."
                rows={3}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Checkbox
                checked={vm.formData.isActive}
                onCheckedChange={(checked) =>
                  vm.setFormData((prev) => ({ ...prev, isActive: !!checked }))
                }
              />
              <span className="text-xs font-medium text-nx-ink">{t("jobGrades.activeLabel")}</span>
            </div>

            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => vm.setIsModalOpen(false)}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi"
              >
                {t("jobGrades.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={vm.isSaving}
                className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
              >
                {vm.isSaving
                  ? t("jobGrades.saving")
                  : vm.editingItem
                  ? t("jobGrades.updateBtn")
                  : t("jobGrades.createBtn")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 5. Inactivation / Delete Confirmation */}
      <ConfirmationDialog
        open={!!vm.deletingId}
        onOpenChange={(open) => !open && vm.setDeletingId(null)}
        title={t("jobGrades.deleteTitle")}
        description={t("jobGrades.deleteConfirm")}
        confirmText={t("jobGrades.inactivateBtn")}
        variant="destructive"
        onConfirm={vm.handleDelete}
      />
    </div>
  );
}
