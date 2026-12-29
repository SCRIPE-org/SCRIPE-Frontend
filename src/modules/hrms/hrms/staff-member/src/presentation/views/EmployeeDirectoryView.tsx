"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "@core/routing/navigation";
import { Briefcase, Building2, Eye, ExternalLink, RotateCcw, Trash2, UserPlus } from "lucide-react";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  CellAvatar,
  CellStatusDot,
  CrudDetailDrawer,
  CrudStatusTabs,
  KpiCompactStrip,
  TanStackCrudTable,
  type CellStatusDotTone,
  type CrudStatusTabItem,
  type DataGridColumn,
} from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate, toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import { usePermission } from "@core/hooks/use-permission";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useCustomFieldColumns } from "@core/crud/customFieldsExtension";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import type { StaffMember } from "../../domain/entities/StaffMember";
import { useEmployeeDirectoryViewModel } from "../viewmodels/useEmployeeDirectoryViewModel";
import { QuickAddEmployeeModal } from "../components/QuickAddEmployeeModal";

const EMPLOYEE_DIRECTORY_FLS_CONFIG = {
  resource: "staff-members",
  entityTypeKey: "hrms.staff-member",
} as const;

const EMPLOYEE_STATUS_TONES: Record<string, CellStatusDotTone> = {
  active: "success",
  pendingstart: "info",
  probation: "warning",
  onleave: "warning",
  ended: "danger",
  terminated: "danger",
  inactive: "neutral",
};

function resolveStatusLabel(
  status: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  switch (status?.toLowerCase()) {
    case "active":
      return t("staffMember.status.active");
    case "pendingstart":
      return t("staffMember.status.pendingStart");
    case "probation":
      return t("hrms.overview.statusProbation");
    case "onleave":
      return t("staffMember.status.onLeave");
    case "ended":
      return t("staffMember.status.ended");
    case "terminated":
      return t("staffMember.status.terminated");
    default:
      return t("staffMember.status.inactive");
  }
}

function mapColumnKeyToServerSort(columnKey: string): string {
  switch (columnKey) {
    case "displayName":
    case "fullName":
      return "fullname";
    case "employeeCode":
      return "employeecode";
    case "jobTitle":
      return "jobtitle";
    case "status":
      return "status";
    case "hireDate":
      return "hiredate";
    default:
      return columnKey;
  }
}

export function EmployeeDirectoryView() {
  const router = useRouter();
  const { t, language, direction } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const canCreate = usePermission(HRMS_PERMISSIONS.STAFF_MEMBER_CREATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.STAFF_MEMBER_DELETE);
  const canViewDepartments = usePermission(HRMS_PERMISSIONS.DEPARTMENT_VIEW);
  const isFieldRestricted = useIsFieldRestricted(EMPLOYEE_DIRECTORY_FLS_CONFIG.resource);
  const vm = useEmployeeDirectoryViewModel();
  const [inspectingEmployee, setInspectingEmployee] = useState<StaffMember | null>(null);
  const ownerIds = useMemo(() => vm.employees.map((e) => e.id).filter(Boolean), [vm.employees]);
  const { columns: customFieldColumns } = useCustomFieldColumns(
    EMPLOYEE_DIRECTORY_FLS_CONFIG.entityTypeKey,
    ownerIds,
  );

  const hasActiveFilters = Boolean(
    vm.search || vm.homeBranchId || vm.primaryDepartmentId || vm.status,
  );

  const activeTabKey = vm.status || "all";
  const statusTabs: CrudStatusTabItem[] = useMemo(
    () => [
      {
        key: "all",
        label: t("staffMember.directory.allStatuses"),
        count: vm.totalCount,
        tone: "neutral",
      },
      { key: "Active", label: t("staffMember.status.active"), tone: "success" },
      { key: "PendingStart", label: t("staffMember.status.pendingStart"), tone: "info" },
      { key: "Probation", label: t("hrms.overview.statusProbation"), tone: "warning" },
      { key: "OnLeave", label: t("staffMember.status.onLeave"), tone: "warning" },
      { key: "Inactive", label: t("staffMember.status.inactive"), tone: "neutral" },
      { key: "Ended", label: t("staffMember.status.ended"), tone: "danger" },
      { key: "Terminated", label: t("staffMember.status.terminated"), tone: "danger" },
    ],
    [t, vm.totalCount],
  );

  const activeOnPage = vm.employees.filter((e) => e.status?.toLowerCase() === "active").length;
  const kpiItems = useMemo(
    () => [
      {
        label: t("staffMember.directory.title"),
        value: vm.totalCount,
      },
      {
        label: t("staffMember.status.active"),
        value: activeOnPage,
      },
      {
        label: t("staffMember.directory.page"),
        value: `${vm.page}/${vm.totalPages}`,
      },
    ],
    [t, vm.totalCount, activeOnPage, vm.page, vm.totalPages],
  );

  const staticColumns: DataGridColumn<StaffMember>[] = useMemo(
    () => [
      {
        key: "fullName",
        label: t("staffMember.directory.colEmployee"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_value, emp) => (
          <CellAvatar
            name={emp.displayName}
            subtitle={isFieldRestricted("email") ? undefined : emp.email || undefined}
            initials={emp.initials}
          />
        ),
      },
      {
        key: "employeeCode",
        label: t("staffMember.directory.colCode"),
        sortable: true,
        priority: "core",
        render: (_value, emp) => (
          <span
            className="rounded border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-xs font-semibold text-nx-ink-2 inline-block"
            dir="ltr"
          >
            {emp.employeeCode}
          </span>
        ),
      },
      {
        key: "jobTitle",
        label: t("staffMember.directory.colPosition"),
        sortable: true,
        priority: "secondary",
        render: (_value, emp) => (
          <span className="text-sm text-nx-ink-2">{emp.jobTitle || "—"}</span>
        ),
      },
      {
        key: "primaryDepartmentName",
        label: t("staffMember.directory.colDepartment"),
        priority: "secondary",
        render: (_value, emp) => (
          <span className="text-sm text-nx-ink-2">
            {emp.primaryDepartmentId ||
            (emp.primaryDepartmentName && emp.primaryDepartmentName !== "—")
              ? emp.getPrimaryDepartmentDisplayName(language, t("staffMember.profile.unassigned"))
              : t("staffMember.profile.unassigned")}
          </span>
        ),
      },
      {
        key: "homeBranchName",
        label: t("staffMember.directory.colBranch"),
        priority: "secondary",
        render: (_value, emp) => (
          <span className="text-sm text-nx-ink-2">{emp.homeBranchName || "—"}</span>
        ),
      },
      {
        key: "status",
        label: t("staffMember.directory.colStatus"),
        sortable: true,
        priority: "core",
        render: (_value, emp) => {
          const statusLower = emp.status?.toLowerCase() ?? "";
          const tone = EMPLOYEE_STATUS_TONES[statusLower] ?? "neutral";
          const todayIso = toLocalDateInputValue();
          const endIso = emp.endDate ? emp.endDate.split("T")[0] : null;
          const probEnd = emp.probationEndDate ? emp.probationEndDate.split("T")[0] : null;
          const isInProbation =
            emp.isActive &&
            statusLower !== "probation" &&
            statusLower !== "ended" &&
            statusLower !== "terminated" &&
            (!endIso || endIso > todayIso) &&
            probEnd !== null &&
            probEnd >= todayIso &&
            emp.probationOutcome !== "Passed" &&
            emp.probationOutcome !== "Failed";
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <CellStatusDot label={resolveStatusLabel(emp.status, t)} tone={tone} />
              {isInProbation && (
                <CellStatusDot label={t("hrms.overview.statusProbation")} tone="warning" />
              )}
            </div>
          );
        },
      },
      {
        key: "hireDate",
        label: t("staffMember.directory.colHireDate"),
        sortable: true,
        priority: "detail",
        render: (_value, emp) => (
          <time
            dateTime={emp.hireDate ?? undefined}
            className="whitespace-nowrap text-sm tabular-nums text-nx-ink-3"
          >
            {formatHrmsDate(emp.hireDate, language)}
          </time>
        ),
      },
    ],
    [isFieldRestricted, language, t],
  );

  const columns: DataGridColumn<StaffMember>[] = useMemo(() => {
    const visibleStatic = staticColumns.filter((col) => !isFieldRestricted(col.key));
    const visibleCustom = (customFieldColumns as unknown as DataGridColumn<StaffMember>[]).filter(
      (col) => !isFieldRestricted(col.key),
    );
    return [...visibleStatic, ...visibleCustom];
  }, [staticColumns, customFieldColumns, isFieldRestricted]);

  const toolbarFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={vm.homeBranchId || "all"}
        onValueChange={(val) => vm.setHomeBranchId(val === "all" ? "" : val)}
      >
        <SelectTrigger className="h-9 min-w-[160px] border-nx-line bg-nx-surface text-nx-ink">
          <div className="flex items-center gap-2 truncate">
            <Building2 className="h-3.5 w-3.5 text-nx-ink-3 shrink-0" />
            <SelectValue placeholder={t("staffMember.directory.allBranches")} />
          </div>
        </SelectTrigger>
        <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
          <SelectItem value="all">{t("staffMember.directory.allBranches")}</SelectItem>
          {vm.branchOptions.map((b) => (
            <SelectItem key={b.id} value={b.id}>
              {b.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={vm.primaryDepartmentId || "all"}
        onValueChange={(val) => vm.setPrimaryDepartmentId(val === "all" ? "" : val)}
      >
        <SelectTrigger className="h-9 min-w-[170px] border-nx-line bg-nx-surface text-nx-ink">
          <div className="flex items-center gap-2 truncate">
            <Briefcase className="h-3.5 w-3.5 text-nx-ink-3 shrink-0" />
            <SelectValue placeholder={t("staffMember.directory.allDepartments")} />
          </div>
        </SelectTrigger>
        <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
          <SelectItem value="all">{t("staffMember.directory.allDepartments")}</SelectItem>
          {vm.departmentOptions.map((d) => (
            <SelectItem key={d.id} value={d.id}>
              {language === "ar" ? d.nameAr || d.nameEn || d.name : d.nameEn || d.name || d.nameAr}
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
          title={t("staffMember.directory.resetFilters")}
          aria-label={t("staffMember.directory.resetFilters")}
          className="h-9 border-nx-line hover:bg-nx-raised gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5 text-nx-ink-3" />
          <span className="hidden sm:inline">{t("staffMember.directory.resetFilters")}</span>
        </Button>
      )}
    </div>
  );

  const handleCreateEmployee = async (payload: Record<string, unknown>) => {
    const id = await vm.createEmployee(payload);
    toastSuccess(t("staffMember.directory.createSuccess"));
    return id;
  };

  const handleConfirmDelete = async () => {
    if (!vm.deletingId) return;
    try {
      await vm.deleteEmployee(vm.deletingId);
      if (inspectingEmployee?.id === vm.deletingId) {
        setInspectingEmployee(null);
      }
      toastSuccess(t("staffMember.directory.deleteSuccess"));
    } catch (err: unknown) {
      const detail = err instanceof Error && err.message.trim() ? err.message : null;
      toastError(detail ?? t("staffMember.directory.deleteFailed"));
    }
  };

  return (
    <div dir={direction} className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("staffMember.directory.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("staffMember.directory.description")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataExchangeToolbarActions
            entityKey="hrms.staff-members"
            enableMultiSheetMigration={false}
            activeSearch={vm.search || undefined}
            onImportComplete={() => void vm.refetch()}
          />
          {canCreate && (
            <Button
              onClick={() => vm.setIsQuickAddOpen(true)}
              className="w-full sm:w-auto font-medium gap-2"
            >
              <UserPlus className="h-4 w-4" />
              {t("staffMember.directory.addEmployee")}
            </Button>
          )}
        </div>
      </div>

      <KpiCompactStrip items={kpiItems} collapsible defaultCollapsed={false} />

      <CrudStatusTabs
        variant="underline"
        tabs={statusTabs}
        activeKey={activeTabKey}
        onChange={(key) => vm.setStatus(key === "all" ? "" : key)}
      />

      <TanStackCrudTable<StaffMember>
        tableId="hrms-employees"
        data={vm.employees}
        columns={columns}
        loading={vm.isLoading}
        error={vm.isError ? t("common.unknownError") : null}
        onRetry={() => void vm.refetch()}
        searchValue={vm.search}
        onSearch={vm.setSearch}
        searchPlaceholder={t("staffMember.directory.searchPlaceholder")}
        toolbarFilters={toolbarFilters}
        toolbarActiveFilterCount={(vm.homeBranchId ? 1 : 0) + (vm.primaryDepartmentId ? 1 : 0)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={vm.handleResetFilters}
        sortColumn={vm.sortBy}
        sortDirection={vm.sortDirection}
        onSortChange={(col, dir) => {
          vm.setSortBy(mapColumnKeyToServerSort(col));
          vm.setSortDirection(dir);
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
        stickyActions
        onRowClick={(emp) => router.push(`/hrms/employees/${emp.id}`)}
        getRowHref={(emp) => `/hrms/employees/${emp.id}`}
        emptyMessage={
          hasActiveFilters
            ? t("staffMember.directory.emptyFiltered")
            : t("staffMember.directory.emptyInitial")
        }
        renderRowActionButtons={(emp) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                setInspectingEmployee(emp);
              }}
              className="h-8 w-8 text-nx-ink-3 hover:text-nx-ink hover:bg-nx-raised"
              title={t("staffMember.directory.inspect")}
              aria-label={`${t("staffMember.directory.inspect")}: ${emp.displayName}`}
            >
              <Eye className="h-4 w-4" />
            </Button>
            {canDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  vm.setDeletingId(emp.id);
                }}
                className="h-8 w-8 text-nx-ink-3 hover:text-destructive hover:bg-destructive/10"
                title={t("staffMember.deleteTitle")}
                aria-label={`Delete Employee: ${emp.displayName}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      />

      <CrudDetailDrawer<StaffMember>
        open={Boolean(inspectingEmployee)}
        onOpenChange={(open) => !open && setInspectingEmployee(null)}
        item={inspectingEmployee}
        title={inspectingEmployee?.displayName ?? ""}
        subtitle={inspectingEmployee?.employeeCode}
        onEdit={
          inspectingEmployee
            ? () => {
                const targetId = inspectingEmployee.id;
                setInspectingEmployee(null);
                router.push(`/hrms/employees/${targetId}`);
              }
            : undefined
        }
        editLabel={t("staffMember.directory.openProfile")}
        actions={
          canDelete
            ? [
                {
                  label: t("staffMember.deleteTitle"),
                  variant: "destructive",
                  icon: <Trash2 className="h-4 w-4" />,
                  onClick: (emp) => vm.setDeletingId(emp.id),
                },
              ]
            : undefined
        }
      >
        {inspectingEmployee && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-nx-line bg-nx-raised p-4">
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("staffMember.directory.colCode")}
                </span>
                <span className="font-mono font-semibold text-nx-ink" dir="ltr">
                  {inspectingEmployee.employeeCode}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("staffMember.directory.colStatus")}
                </span>
                <CellStatusDot
                  label={resolveStatusLabel(inspectingEmployee.status, t)}
                  tone={
                    EMPLOYEE_STATUS_TONES[inspectingEmployee.status?.toLowerCase() ?? ""] ??
                    "neutral"
                  }
                />
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("staffMember.directory.colPosition")}
                </span>
                <span className="text-nx-ink">{inspectingEmployee.jobTitle || "—"}</span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("staffMember.directory.colBranch")}
                </span>
                <span className="text-nx-ink">{inspectingEmployee.homeBranchName}</span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("staffMember.directory.colDepartment")}
                </span>
                <span className="text-nx-ink">
                  {inspectingEmployee.getPrimaryDepartmentDisplayName(
                    language,
                    t("staffMember.profile.unassigned"),
                  )}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("staffMember.fields.hireDate")}
                </span>
                <time
                  dateTime={inspectingEmployee.hireDate ?? undefined}
                  className="whitespace-nowrap text-sm tabular-nums text-nx-ink-2"
                >
                  {formatHrmsDate(inspectingEmployee.hireDate, language)}
                </time>
              </div>
            </div>
            {inspectingEmployee.email && !isFieldRestricted("email") && (
              <div className="rounded-lg border border-nx-line p-3">
                <span className="text-xs text-nx-ink-3 block">{t("staffMember.fields.email")}</span>
                <span className="font-mono text-xs text-nx-ink" dir="ltr">
                  {inspectingEmployee.email}
                </span>
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const targetId = inspectingEmployee.id;
                setInspectingEmployee(null);
                router.push(`/hrms/employees/${targetId}`);
              }}
              className="w-full border-nx-line hover:bg-nx-raised gap-2"
            >
              <ExternalLink className="h-4 w-4" />
              {t("staffMember.directory.openProfile")}
            </Button>
          </div>
        )}
      </CrudDetailDrawer>

      {canCreate && (
        <QuickAddEmployeeModal
          isOpen={vm.isQuickAddOpen}
          onClose={() => vm.setIsQuickAddOpen(false)}
          branchOptions={vm.branchOptions}
          jobDefinitionOptions={vm.jobDefinitionOptions}
          jobGradeOptions={vm.jobGradeOptions}
          managerOptions={vm.managerOptions}
          canViewDepartments={canViewDepartments}
          onLoadDepartments={vm.loadBranchDepartments}
          onCreateEmployee={handleCreateEmployee}
        />
      )}

      <ConfirmationDialog
        open={Boolean(vm.deletingId)}
        onOpenChange={(open) => !open && vm.setDeletingId(null)}
        onConfirm={() => void handleConfirmDelete()}
        title={t("staffMember.directory.deleteConfirmTitle")}
        description={t("staffMember.directory.deleteConfirmPrompt")}
        confirmText={t("staffMember.directory.deleteConfirmButton")}
        cancelText={t("staffMember.directory.cancelButton")}
        variant="destructive"
        isLoading={vm.isDeleting}
      />
    </div>
  );
}
