"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  Eye,
  FolderTree,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@core/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { TreeView, type TreeAction } from "@core/ui/tree-view";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  CellDate,
  CellStatusDot,
  CrudDetailDrawer,
  CrudStatusTabs,
  KpiCompactStrip,
  TanStackCrudTable,
  type CrudStatusTabItem,
  type DataGridColumn,
} from "@core/crud";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { ORGANIZATION_CORE_PERMISSIONS } from "@modules/organization-core/permission-constants";
import {
  useDepartmentsViewModel,
  type DepartmentStatusFilter,
} from "../viewmodels/useDepartmentsViewModel";
import { DepartmentFormDialog } from "../components/DepartmentFormDialog";
import type { Department } from "../../domain/entities/Department";

interface DepartmentTreeNode {
  id: string;
  department: Department;
  children: DepartmentTreeNode[];
}

function buildDepartmentForest(departments: Department[]): DepartmentTreeNode[] {
  const nodeMap = new Map<string, DepartmentTreeNode>();
  for (const dept of departments) {
    nodeMap.set(dept.id, { id: dept.id, department: dept, children: [] });
  }
  const roots: DepartmentTreeNode[] = [];
  for (const node of nodeMap.values()) {
    const parentId = node.department.parentDepartmentId;
    if (parentId && parentId !== node.id && nodeMap.has(parentId)) {
      nodeMap.get(parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export function DepartmentsView() {
  const { t, language, direction } = useI18n();
  const locale = resolveIntlLocale(language);
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const vm = useDepartmentsViewModel();
  const [viewMode, setViewMode] = useState<"table" | "tree">("table");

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
      toastSuccess(t("departments.updatedSuccess"));
    } else {
      await vm.createDepartment(payload);
      toastSuccess(t("departments.createdSuccess"));
    }
  };

  const handleToggleStatus = async (dept: Department) => {
    try {
      await vm.toggleStatus(dept);
      toastSuccess(t("departments.statusUpdatedSuccess"));
    } catch {
      toastError(t("departments.statusFailed"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!vm.deletingDepartment) return;
    try {
      const targetId = vm.deletingDepartment.id;
      await vm.deleteDepartment(targetId);
      if (vm.detailDepartment?.id === targetId) {
        vm.closeDetailDialog();
      }
      toastSuccess(t("departments.deletedSuccess"));
    } catch {
      toastError(t("departments.deleteFailed"));
    }
  };

  const statusTabs: CrudStatusTabItem[] = useMemo(
    () => [
      { key: "all", label: t("departments.allStatuses"), count: vm.totalCount, tone: "neutral" },
      { key: "active", label: t("departments.statusActive"), tone: "success" },
      { key: "inactive", label: t("departments.statusInactive"), tone: "neutral" },
    ],
    [t, vm.totalCount]
  );

  const activeCount = vm.departments.filter((d) => d.isActive).length;
  const kpiItems = useMemo(
    () => [
      { label: t("departments.title"), value: vm.totalCount },
      { label: t("departments.statusActive"), value: activeCount },
      { label: t("departments.allBranches"), value: vm.branches.length },
    ],
    [t, vm.totalCount, activeCount, vm.branches.length]
  );

  const columns: DataGridColumn<Department>[] = useMemo(
    () => [
      {
        key: "code",
        label: t("departments.fields.code"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_v, dept) => (
          <span
            className="inline-block rounded border border-nx-line bg-nx-raised px-2 py-0.5 font-mono text-xs font-semibold text-nx-ink-2"
            dir="ltr"
          >
            {dept.code || t("departments.unassigned")}
          </span>
        ),
      },
      {
        key: "nameEn",
        label: t("departments.fields.nameEn"),
        sortable: true,
        priority: "core",
        render: (_v, dept) => (
          <span className="font-medium text-nx-ink" dir="ltr">
            {dept.nameEn || dept.name || t("departments.unassigned")}
          </span>
        ),
      },
      {
        key: "nameAr",
        label: t("departments.fields.nameAr"),
        sortable: true,
        priority: "secondary",
        render: (_v, dept) => (
          <span className="text-nx-ink-2" dir="rtl">
            {dept.nameAr || t("departments.unassigned")}
          </span>
        ),
      },
      {
        key: "branchName",
        label: t("departments.fields.branch"),
        sortable: true,
        priority: "secondary",
        render: (_v, dept) => (
          <span className="text-nx-ink-2">
            {dept.branchName || t("departments.unassigned")}
          </span>
        ),
      },
      {
        key: "parentDepartmentName",
        label: t("departments.fields.parentDepartment"),
        priority: "detail",
        render: (_v, dept) => (
          <span className="text-nx-ink-3">
            {dept.parentDepartmentName || t("departments.unassigned")}
          </span>
        ),
      },
      {
        key: "isActive",
        label: t("departments.fields.status"),
        sortable: true,
        priority: "core",
        render: (_v, dept) => (
          <CellStatusDot
            label={dept.isActive ? t("departments.statusActive") : t("departments.statusInactive")}
            tone={dept.isActive ? "success" : "neutral"}
          />
        ),
      },
    ],
    [t]
  );

  const treeData = useMemo(() => {
    const source =
      vm.parentDepartmentOptions.length > 0 && !hasActiveFilters
        ? vm.parentDepartmentOptions
        : vm.departments;
    const filtered = vm.branchId
      ? source.filter((d) => d.branchId === vm.branchId)
      : source;
    return buildDepartmentForest(filtered);
  }, [vm.parentDepartmentOptions, vm.departments, vm.branchId, hasActiveFilters]);

  const toolbarFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={vm.branchId || "all"}
        onValueChange={(val) => vm.setBranchId(val === "all" ? "" : val)}
      >
        <SelectTrigger className="h-9 min-w-[160px] border-nx-line bg-nx-surface text-nx-ink">
          <div className="flex items-center gap-2 truncate">
            <Building2 className="h-3.5 w-3.5 text-nx-ink-3 shrink-0" />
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

      {hasActiveFilters && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={vm.handleResetFilters}
          title={t("departments.resetFilters")}
          aria-label={t("departments.resetFilters")}
          className="h-9 border-nx-line hover:bg-nx-raised gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5 text-nx-ink-3" />
          <span className="hidden sm:inline">{t("departments.resetFilters")}</span>
        </Button>
      )}
    </div>
  );

  const bannerError =
    vm.actionError || (vm.isError ? vm.queryError || t("departments.loadError") : null);

  return (
    <div dir={direction} className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("departments.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("departments.description")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={t("crud.views.switcherLabel")}
            className="inline-flex rounded-lg border border-nx-line bg-nx-surface p-0.5"
          >
            <Button
              type="button"
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("table")}
              className="h-8 gap-1.5 px-2.5 text-xs"
            >
              <Table2 className="h-3.5 w-3.5" />
              {t("departments.tableView")}
            </Button>
            <Button
              type="button"
              variant={viewMode === "tree" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("tree")}
              className="h-8 gap-1.5 px-2.5 text-xs"
            >
              <FolderTree className="h-3.5 w-3.5" />
              {t("departments.treeView")}
            </Button>
          </div>
          {canCreate && (
            <Button
              onClick={vm.openCreateDialog}
              className="w-full sm:w-auto bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-2"
            >
              <Plus className="h-4 w-4" />
              {t("departments.addNew")}
            </Button>
          )}
        </div>
      </div>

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

      <KpiCompactStrip items={kpiItems} collapsible defaultCollapsed={false} />

      <CrudStatusTabs
        variant="underline"
        tabs={statusTabs}
        activeKey={vm.statusFilter}
        onChange={(key) => vm.setStatusFilter(key as DepartmentStatusFilter)}
      />

      {viewMode === "table" ? (
        <TanStackCrudTable<Department>
          tableId="org-departments"
          data={vm.departments}
          columns={columns}
          loading={vm.isLoading}
          error={vm.isError ? vm.queryError || t("departments.loadError") : null}
          onRetry={() => void vm.refetch()}
          searchValue={vm.search}
          onSearch={vm.setSearch}
          searchPlaceholder={t("departments.searchPlaceholder")}
          toolbarFilters={toolbarFilters}
          toolbarActiveFilterCount={vm.branchId ? 1 : 0}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={vm.handleResetFilters}
          page={vm.page}
          pageSize={vm.pageSize}
          totalCount={vm.totalCount}
          onPageChange={vm.setPage}
          enableResponsiveColumns
          stickyActions
          onRowClick={(dept) => vm.openDetailDialog(dept)}
          emptyMessage={
            hasActiveFilters ? t("departments.emptyFiltered") : t("departments.emptyInitial")
          }
          renderRowActionButtons={(dept) => (
            <div className="flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  vm.openDetailDialog(dept);
                }}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      vm.openEditDialog(dept);
                    }}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleToggleStatus(dept);
                    }}
                    title={
                      dept.isActive
                        ? t("departments.deactivate")
                        : t("departments.activate")
                    }
                    aria-label={`${
                      dept.isActive ? t("departments.deactivate") : t("departments.activate")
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
                  onClick={(e) => {
                    e.stopPropagation();
                    vm.setDeletingDepartment(dept);
                  }}
                  title={t("departments.deleteTitle")}
                  aria-label={`${t("departments.deleteTitle")}: ${dept.displayName(language)}`}
                  className="h-8 w-8 text-nx-ink-3 hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        />
      ) : (
        <TreeView<DepartmentTreeNode>
          data={treeData}
          getId={(n) => n.id}
          getChildren={(n) => n.children}
          getLabel={(n) => (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-[11px] font-semibold text-nx-ink-2"
                dir="ltr"
              >
                {n.department.code}
              </span>
              <span className="font-medium text-nx-ink">
                {n.department.displayName(language)}
              </span>
              {n.department.branchName && (
                <span className="text-xs text-nx-ink-3">• {n.department.branchName}</span>
              )}
              <CellStatusDot
                label={
                  n.department.isActive
                    ? t("departments.statusActive")
                    : t("departments.statusInactive")
                }
                tone={n.department.isActive ? "success" : "neutral"}
              />
            </div>
          )}
          loading={vm.isLoading}
          defaultExpanded
          expandOnCardClick
          search={{
            value: vm.search,
            onChange: vm.setSearch,
            placeholder: t("departments.searchPlaceholder"),
          }}
          toolbar={toolbarFilters}
          emptyMessage={
            hasActiveFilters ? t("departments.emptyFiltered") : t("departments.emptyInitial")
          }
          actions={(n): TreeAction[] => {
            const list: TreeAction[] = [
              {
                label: t("departments.view"),
                icon: <Eye className="h-3.5 w-3.5" />,
                onClick: () => vm.openDetailDialog(n.department),
              },
            ];
            if (canUpdate) {
              list.push({
                label: t("departments.edit"),
                icon: <Pencil className="h-3.5 w-3.5" />,
                onClick: () => vm.openEditDialog(n.department),
              });
              list.push({
                label: n.department.isActive
                  ? t("departments.deactivate")
                  : t("departments.activate"),
                icon: <Power className="h-3.5 w-3.5" />,
                onClick: () => void handleToggleStatus(n.department),
                disabled: vm.isTogglingStatus,
              });
            }
            if (canDelete) {
              list.push({
                label: t("departments.deleteTitle"),
                variant: "destructive",
                icon: <Trash2 className="h-3.5 w-3.5" />,
                onClick: () => vm.setDeletingDepartment(n.department),
              });
            }
            return list;
          }}
        />
      )}

      <CrudDetailDrawer<Department>
        open={vm.isDetailOpen}
        onOpenChange={(open) => !open && vm.closeDetailDialog()}
        item={vm.detailDepartment}
        title={vm.detailDepartment ? vm.detailDepartment.displayName(language) : ""}
        subtitle={vm.detailDepartment?.code}
        onEdit={
          canUpdate && vm.detailDepartment
            ? () => {
                const target = vm.detailDepartment!;
                vm.closeDetailDialog();
                vm.openEditDialog(target);
              }
            : undefined
        }
        editLabel={t("departments.edit")}
        actions={
          vm.detailDepartment
            ? [
                ...(canUpdate
                  ? [
                      {
                        label: vm.detailDepartment.isActive
                          ? t("departments.deactivate")
                          : t("departments.activate"),
                        icon: <Power className="h-4 w-4" />,
                        loading: vm.isTogglingStatus,
                        onClick: async (dept: Department) => {
                          await handleToggleStatus(dept);
                        },
                      },
                    ]
                  : []),
                ...(canDelete
                  ? [
                      {
                        label: t("departments.deleteTitle"),
                        variant: "destructive" as const,
                        icon: <Trash2 className="h-4 w-4" />,
                        onClick: (dept: Department) => vm.setDeletingDepartment(dept),
                      },
                    ]
                  : []),
              ]
            : undefined
        }
      >
        {vm.detailDepartment && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-nx-line bg-nx-raised p-4">
              <div>
                <span className="text-xs text-nx-ink-3 block">{t("departments.fields.code")}</span>
                <span className="font-mono font-semibold text-nx-ink" dir="ltr">
                  {vm.detailDepartment.code}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">{t("departments.fields.status")}</span>
                <CellStatusDot
                  label={
                    vm.detailDepartment.isActive
                      ? t("departments.statusActive")
                      : t("departments.statusInactive")
                  }
                  tone={vm.detailDepartment.isActive ? "success" : "neutral"}
                />
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">{t("departments.fields.nameEn")}</span>
                <span className="text-nx-ink" dir="ltr">
                  {vm.detailDepartment.nameEn || vm.detailDepartment.name}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">{t("departments.fields.nameAr")}</span>
                <span className="text-nx-ink" dir="rtl">
                  {vm.detailDepartment.nameAr || t("departments.unassigned")}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">{t("departments.fields.branch")}</span>
                <span className="text-nx-ink">
                  {vm.detailDepartment.branchName || t("departments.unassigned")}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("departments.fields.parentDepartment")}
                </span>
                <span className="text-nx-ink">
                  {vm.detailDepartment.parentDepartmentName || t("departments.noParent")}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">{t("departments.fields.createdAt")}</span>
                <CellDate
                  value={vm.detailDepartment.createdAt ?? undefined}
                  format="medium"
                  locale={locale}
                />
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">{t("departments.fields.modifiedAt")}</span>
                <CellDate
                  value={vm.detailDepartment.modifiedAt ?? undefined}
                  format="medium"
                  locale={locale}
                />
              </div>
            </div>
            {vm.detailDepartment.description && (
              <div className="rounded-lg border border-nx-line p-3">
                <span className="text-xs text-nx-ink-3 block">
                  {t("departments.fields.description")}
                </span>
                <p className="mt-1 text-nx-ink whitespace-pre-wrap" dir="auto">
                  {vm.detailDepartment.description}
                </p>
              </div>
            )}
          </div>
        )}
      </CrudDetailDrawer>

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

      <ConfirmationDialog
        open={Boolean(vm.deletingDepartment)}
        onOpenChange={(open) => !open && vm.setDeletingDepartment(null)}
        onConfirm={() => void handleConfirmDelete()}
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
