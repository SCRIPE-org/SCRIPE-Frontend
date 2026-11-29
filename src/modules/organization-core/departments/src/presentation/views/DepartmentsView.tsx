"use client";

import React from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  FolderTree,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { Skeleton } from "@core/ui/skeleton";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { ORGANIZATION_CORE_PERMISSIONS } from "@modules/organization-core/permission-constants";
import {
  useDepartmentsViewModel,
  type DepartmentStatusFilter,
} from "../viewmodels/useDepartmentsViewModel";
import { DepartmentFormDialog } from "../components/DepartmentFormDialog";
import { DepartmentDetailDialog } from "../components/DepartmentDetailDialog";
import type { Department } from "../../domain/entities/Department";

export function DepartmentsView() {
  const { t, language, direction } = useI18n();
  const isRtl = direction === "rtl";
  const vm = useDepartmentsViewModel();

  const canCreate = usePermission(ORGANIZATION_CORE_PERMISSIONS.DEPARTMENT_CREATE);
  const canUpdate = usePermission(ORGANIZATION_CORE_PERMISSIONS.DEPARTMENT_UPDATE);
  const canDelete = usePermission(ORGANIZATION_CORE_PERMISSIONS.DEPARTMENT_DELETE);

  const hasActiveFilters =
    Boolean(vm.search) || Boolean(vm.branchId) || vm.statusFilter !== "all";

  const handleFormSubmit = async (
    payload: Parameters<typeof vm.createDepartment>[0]
  ) => {
    if (vm.editingDepartment) {
      await vm.updateDepartment(vm.editingDepartment.id, payload);
    } else {
      await vm.createDepartment(payload);
    }
  };

  const renderStatusBadge = (dept: Department) => {
    if (dept.isActive) {
      return (
        <Badge className="border-success/20 bg-success/10 text-success">
          {t("departments.statusActive")}
        </Badge>
      );
    }
    return (
      <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
        {t("departments.statusInactive")}
      </Badge>
    );
  };

  const bannerError = vm.actionError || (vm.isError ? vm.queryError || t("departments.loadError") : null);

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("departments.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("departments.description")}</p>
        </div>
        {canCreate && (
          <div>
            <Button
              onClick={vm.openCreateDialog}
              className="w-full sm:w-auto bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-2"
            >
              <Plus className="h-4 w-4" />
              {t("departments.addNew")}
            </Button>
          </div>
        )}
      </div>

      {/* 2. Error Banner */}
      {bannerError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{bannerError}</span>
          </div>
          {vm.actionError && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={vm.clearActionError}
              aria-label={t("departments.dismissError")}
              className="h-6 w-6 text-destructive hover:bg-destructive/10 shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      )}

      {/* 3. Search & Filter Bar */}
      <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search
              className={`absolute ${
                isRtl ? "right-3" : "left-3"
              } top-1/2 -translate-y-1/2 h-4 w-4 text-nx-ink-3`}
            />
            <Input
              value={vm.search}
              onChange={(e) => vm.setSearch(e.target.value)}
              placeholder={t("departments.searchPlaceholder")}
              aria-label={t("departments.searchPlaceholder")}
              className={`${
                isRtl ? "pr-9 pl-3" : "pl-9 pr-3"
              } border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi`}
            />
          </div>

          {/* Branch Filter */}
          <Select
            value={vm.branchId || "all"}
            onValueChange={(val) => vm.setBranchId(val === "all" ? "" : val)}
          >
            <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 text-nx-ink-3 shrink-0" />
                <SelectValue placeholder={t("departments.allBranches")} />
              </div>
            </SelectTrigger>
            <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
              <SelectItem value="all">{t("departments.allBranches")}</SelectItem>
              {vm.branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {language === "ar" ? b.nameAr || b.nameEn || b.name : b.nameEn || b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter & Reset */}
          <div className="flex gap-2">
            <Select
              value={vm.statusFilter}
              onValueChange={(val) => vm.setStatusFilter(val as DepartmentStatusFilter)}
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink flex-1">
                <div className="flex items-center gap-2 truncate">
                  <CheckCircle2 className="h-4 w-4 text-nx-ink-3 shrink-0" />
                  <SelectValue placeholder={t("departments.allStatuses")} />
                </div>
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="all">{t("departments.allStatuses")}</SelectItem>
                <SelectItem value="active">{t("departments.statusActive")}</SelectItem>
                <SelectItem value="inactive">{t("departments.statusInactive")}</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={vm.handleResetFilters}
                title={t("departments.resetFilters")}
                aria-label={t("departments.resetFilters")}
                className="border-nx-line hover:bg-nx-raised shrink-0"
              >
                <RotateCcw className="h-4 w-4 text-nx-ink-3" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 4. Departments Table */}
      <Card className="border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        {vm.isLoading ? (
          <div className="p-6 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-5 w-20 bg-nx-raised" />
                <Skeleton className="h-5 w-36 bg-nx-raised" />
                <Skeleton className="h-5 w-36 hidden md:block bg-nx-raised" />
                <Skeleton className="h-5 w-28 hidden sm:block bg-nx-raised" />
                <Skeleton className="h-6 w-16 bg-nx-raised" />
              </div>
            ))}
          </div>
        ) : vm.departments.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised text-nx-ink-3">
              <FolderTree className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-nx-ink">
              {t("departments.emptyTitle")}
            </h3>
            <p className="mt-1 text-sm text-nx-ink-3">
              {hasActiveFilters ? t("departments.emptyFiltered") : t("departments.emptyInitial")}
            </p>
            {canCreate && !hasActiveFilters && (
              <div className="mt-5">
                <Button
                  onClick={vm.openCreateDialog}
                  className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-2"
                >
                  <Plus className="h-4 w-4" />
                  {t("departments.addNew")}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full text-left rtl:text-right text-sm"
              aria-label={t("departments.title")}
            >
              <thead className="border-b border-nx-line bg-nx-raised/40 text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                <tr>
                  <th scope="col" className="py-3 px-4 sm:px-6">
                    {t("departments.fields.code")}
                  </th>
                  <th scope="col" className="py-3 px-4">
                    {t("departments.fields.nameEn")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden md:table-cell">
                    {t("departments.fields.nameAr")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden sm:table-cell">
                    {t("departments.fields.branch")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden lg:table-cell">
                    {t("departments.fields.parentDepartment")}
                  </th>
                  <th scope="col" className="py-3 px-4">
                    {t("departments.fields.status")}
                  </th>
                  <th scope="col" className="py-3 px-4 text-right rtl:text-left">
                    {t("departments.fields.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.departments.map((dept) => (
                  <tr
                    key={dept.id}
                    className="hover:bg-nx-raised/40 transition-colors"
                  >
                    <td className="py-3 px-4 sm:px-6 font-mono text-xs font-semibold text-nx-ink-2">
                      <span
                        className="rounded bg-nx-raised px-2 py-0.5 border border-nx-line inline-block"
                        dir="ltr"
                      >
                        {dept.code || t("departments.unassigned")}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-nx-ink" dir="ltr">
                      {dept.nameEn || dept.name || t("departments.unassigned")}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-nx-ink-2" dir="rtl">
                      {dept.nameAr || t("departments.unassigned")}
                    </td>
                    <td className="py-3 px-4 hidden sm:table-cell text-nx-ink-2">
                      {dept.branchName || t("departments.unassigned")}
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-nx-ink-3">
                      {dept.parentDepartmentName || t("departments.unassigned")}
                    </td>
                    <td className="py-3 px-4">{renderStatusBadge(dept)}</td>
                    <td className="py-3 px-4 text-right rtl:text-left">
                      <div className="flex items-center justify-end rtl:justify-start gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => vm.openDetailDialog(dept)}
                          title={t("departments.view")}
                          aria-label={`${t("departments.view")}: ${dept.displayName(language)}`}
                          className="h-8 w-8 text-nx-ink-3 hover:text-nx-ink hover:bg-nx-raised"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canUpdate && (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => vm.openEditDialog(dept)}
                              title={t("departments.edit")}
                              aria-label={`${t("departments.edit")}: ${dept.displayName(language)}`}
                              className="h-8 w-8 text-nx-ink-3 hover:text-nx-ink hover:bg-nx-raised"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={vm.isTogglingStatus}
                              onClick={() => void vm.toggleStatus(dept)}
                              title={
                                dept.isActive
                                  ? t("departments.deactivate")
                                  : t("departments.activate")
                              }
                              aria-label={`${
                                dept.isActive
                                  ? t("departments.deactivate")
                                  : t("departments.activate")
                              }: ${dept.displayName(language)}`}
                              className={`h-8 w-8 hover:bg-nx-raised ${
                                dept.isActive
                                  ? "text-warning hover:text-warning"
                                  : "text-success hover:text-success"
                              }`}
                            >
                              <Power className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => vm.setDeletingDepartment(dept)}
                            title={t("departments.deleteTitle")}
                            aria-label={`${t("departments.deleteTitle")}: ${dept.displayName(language)}`}
                            className="h-8 w-8 text-nx-ink-3 hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {vm.totalCount > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-nx-line px-4 sm:px-6 py-3 text-xs text-nx-ink-3">
            <div>
              {t("departments.showing")}{" "}
              <span className="font-medium text-nx-ink">
                {(vm.page - 1) * vm.pageSize + 1}
              </span>{" "}
              {t("departments.to")}{" "}
              <span className="font-medium text-nx-ink">
                {Math.min(vm.page * vm.pageSize, vm.totalCount)}
              </span>{" "}
              {t("departments.of")}{" "}
              <span className="font-medium text-nx-ink">{vm.totalCount}</span>{" "}
              {t("departments.departmentsCount")}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => vm.setPage(vm.page - 1)}
                disabled={vm.page <= 1}
                aria-label={t("departments.previous")}
                className="h-8 border-nx-line text-xs"
              >
                {t("departments.previous")}
              </Button>
              <span className="text-nx-ink">
                {t("departments.page")} {vm.page} {t("departments.of")} {vm.totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => vm.setPage(vm.page + 1)}
                disabled={vm.page >= vm.totalPages}
                aria-label={t("departments.next")}
                className="h-8 border-nx-line text-xs"
              >
                {t("departments.next")}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Create / Edit Dialog */}
      <DepartmentFormDialog
        open={vm.isFormOpen}
        onOpenChange={(open) => !open && vm.closeFormDialog()}
        department={vm.editingDepartment}
        branches={vm.branches}
        parentOptions={vm.parentDepartmentOptions}
        isSubmitting={vm.isSubmittingForm}
        serverError={vm.formError}
        onClearError={() => vm.setFormError(null)}
        onSubmit={handleFormSubmit}
      />

      {/* Detail Dialog */}
      <DepartmentDetailDialog
        open={vm.isDetailOpen}
        onOpenChange={(open) => !open && vm.closeDetailDialog()}
        department={vm.detailDepartment}
        isLoading={vm.isLoadingDetail}
        canEdit={canUpdate}
        onEdit={(dept) => vm.openEditDialog(dept)}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(vm.deletingDepartment)}
        onOpenChange={(open) => !open && vm.setDeletingDepartment(null)}
        onConfirm={async () => {
          if (vm.deletingDepartment) {
            await vm.deleteDepartment(vm.deletingDepartment.id);
          }
        }}
        title={t("departments.deleteTitle")}
        description={t("departments.deleteConfirm", {
          name: vm.deletingDepartment ? vm.deletingDepartment.displayName(language) : "",
        })}
        confirmText={t("departments.deleteConfirmBtn")}
        cancelText={t("departments.cancel")}
        isLoading={vm.isDeleting}
        variant="destructive"
      />
    </div>
  );
}
