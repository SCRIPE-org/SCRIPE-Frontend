"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  Building2,
  Briefcase,
  Trash2,
  RotateCcw,
  UserCheck,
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
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEmployeeDirectoryViewModel } from "../viewmodels/useEmployeeDirectoryViewModel";
import { QuickAddEmployeeModal } from "../components/QuickAddEmployeeModal";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";

export function EmployeeDirectoryView() {
  const router = useRouter();
  const { t, language, direction } = useI18n();
  const isRtl = direction === "rtl";
  const canViewDepartments = usePermission("departments.view");
  const vm = useEmployeeDirectoryViewModel();

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return (
          <Badge className="border-success/20 bg-success/10 text-success">
            {t("staffMember.status.active")}
          </Badge>
        );
      case "pendingstart":
        return (
          <Badge className="border-info/20 bg-info/10 text-info">
            {t("staffMember.status.pendingStart")}
          </Badge>
        );
      case "onleave":
        return (
          <Badge className="border-warning/20 bg-warning/10 text-warning">
            {t("staffMember.status.onLeave")}
          </Badge>
        );
      case "ended":
      case "terminated":
        return (
          <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
            {t("staffMember.status.ended")}
          </Badge>
        );
      default:
        return (
          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
            {t("staffMember.status.inactive")}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("staffMember.directory.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("staffMember.directory.description")}
          </p>
        </div>
        <div>
          <Button
            onClick={() => vm.setIsQuickAddOpen(true)}
            className="w-full sm:w-auto bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-2"
          >
            <UserPlus className="h-4 w-4" />
            {t("staffMember.directory.addEmployee")}
          </Button>
        </div>
      </div>

      {/* 2. Filters & Search Bar */}
      <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className={`absolute ${isRtl ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 h-4 w-4 text-nx-ink-3`} />
            <Input
              value={vm.search}
              onChange={(e) => vm.setSearch(e.target.value)}
              placeholder={t("staffMember.directory.searchPlaceholder")}
              aria-label={t("staffMember.directory.searchPlaceholder")}
              className={`${isRtl ? "pr-9 pl-3" : "pl-9 pr-3"} border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi`}
            />
          </div>

          {/* Branch Filter */}
          <Select
            value={vm.homeBranchId}
            onValueChange={(val) => vm.setHomeBranchId(val === "all" ? "" : val)}
          >
            <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 text-nx-ink-3 shrink-0" />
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

          {/* Department Filter */}
          <Select
            value={vm.primaryDepartmentId}
            onValueChange={(val) => vm.setPrimaryDepartmentId(val === "all" ? "" : val)}
          >
            <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
              <div className="flex items-center gap-2 truncate">
                <Briefcase className="h-4 w-4 text-nx-ink-3 shrink-0" />
                <SelectValue placeholder={t("staffMember.directory.allDepartments")} />
              </div>
            </SelectTrigger>
            <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
              <SelectItem value="all">{t("staffMember.directory.allDepartments")}</SelectItem>
              {vm.departmentOptions.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {language === "ar"
                    ? d.nameAr || d.nameEn || d.name
                    : d.nameEn || d.name || d.nameAr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter & Reset */}
          <div className="flex gap-2">
            <Select
              value={vm.status}
              onValueChange={(val) => vm.setStatus(val === "all" ? "" : val)}
            >
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink flex-1">
                <div className="flex items-center gap-2 truncate">
                  <UserCheck className="h-4 w-4 text-nx-ink-3 shrink-0" />
                  <SelectValue placeholder={t("staffMember.directory.allStatuses")} />
                </div>
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="all">{t("staffMember.directory.allStatuses")}</SelectItem>
                <SelectItem value="Active">{t("staffMember.status.active")}</SelectItem>
                <SelectItem value="PendingStart">{t("staffMember.status.pendingStart")}</SelectItem>
                <SelectItem value="Probation">{t("hrms.overview.statusProbation", "Probation")}</SelectItem>
                <SelectItem value="OnLeave">{t("staffMember.status.onLeave")}</SelectItem>
                <SelectItem value="Inactive">{t("staffMember.status.inactive")}</SelectItem>
                <SelectItem value="Ended">{t("staffMember.status.ended")}</SelectItem>
                <SelectItem value="Terminated">{t("staffMember.status.terminated")}</SelectItem>
              </SelectContent>
            </Select>

            {(vm.search || vm.homeBranchId || vm.primaryDepartmentId || vm.status) && (
              <Button
                variant="outline"
                size="icon"
                onClick={vm.handleResetFilters}
                title={t("staffMember.directory.resetFilters")}
                aria-label={t("staffMember.directory.resetFilters")}
                className="border-nx-line hover:bg-nx-raised shrink-0"
              >
                <RotateCcw className="h-4 w-4 text-nx-ink-3" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 3. Employees Table View (Desktop & Tablet) */}
      <Card className="border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        {vm.isLoading ? (
          <div className="p-6 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="h-4 w-24 hidden sm:block" />
                <Skeleton className="h-4 w-28 hidden md:block" />
                <Skeleton className="h-6 w-16" />
              </div>
            ))}
          </div>
        ) : vm.employees.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised text-nx-ink-3">
              <UserCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-nx-ink">
              {t("staffMember.directory.emptyTitle")}
            </h3>
            <p className="mt-1 text-sm text-nx-ink-3">
              {vm.search || vm.homeBranchId || vm.primaryDepartmentId || vm.status
                ? t("staffMember.directory.emptyFiltered")
                : t("staffMember.directory.emptyInitial")}
            </p>
            <div className="mt-5">
              <Button
                onClick={() => vm.setIsQuickAddOpen(true)}
                className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-2"
              >
                <UserPlus className="h-4 w-4" />
                {t("staffMember.directory.addEmployee")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-sm" aria-label="Employees Directory">
              <thead className="border-b border-nx-line bg-nx-raised/40 text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                <tr>
                  <th scope="col" className="py-3 px-4 sm:px-6">{t("staffMember.directory.colEmployee")}</th>
                  <th scope="col" className="py-3 px-4">{t("staffMember.directory.colCode")}</th>
                  <th scope="col" className="py-3 px-4 hidden md:table-cell">{t("staffMember.directory.colPosition")}</th>
                  <th scope="col" className="py-3 px-4 hidden lg:table-cell">{t("staffMember.directory.colDepartment")}</th>
                  <th scope="col" className="py-3 px-4 hidden sm:table-cell">{t("staffMember.directory.colBranch")}</th>
                  <th scope="col" className="py-3 px-4">{t("staffMember.directory.colStatus")}</th>
                  <th scope="col" className="py-3 px-4 text-right rtl:text-left">{t("staffMember.directory.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.employees.map((emp) => (
                  <tr
                    key={emp.id}
                    tabIndex={0}
                    role="link"
                    aria-label={`${emp.displayName} (${emp.employeeCode})`}
                    onClick={() => router.push(`/hrms/employees/${emp.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/hrms/employees/${emp.id}`);
                      }
                    }}
                    className="cursor-pointer hover:bg-nx-raised/40 transition-colors focus:outline-none focus:bg-nx-raised/50"
                  >
                    {/* Employee Profile Cell */}
                    <td className="py-3 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-nx-line bg-nx-raised font-mono text-xs font-bold text-nx-ink">
                          {emp.initials}
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium text-nx-ink hover:text-primary transition-colors block truncate">
                            {emp.displayName}
                          </span>
                          {emp.email && (
                            <span className="text-xs text-nx-ink-3 block truncate" dir="ltr">
                              {emp.email}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Employee Code */}
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-nx-ink-2">
                      <span className="rounded bg-nx-raised px-1.5 py-0.5 border border-nx-line inline-block" dir="ltr">
                        {emp.employeeCode}
                      </span>
                    </td>

                    {/* Position */}
                    <td className="py-3 px-4 hidden md:table-cell text-nx-ink-2">
                      {emp.jobTitle || "—"}
                    </td>

                    {/* Department */}
                    <td className="py-3 px-4 hidden lg:table-cell text-nx-ink-2">
                      {emp.primaryDepartmentId ||
                      (emp.primaryDepartmentName && emp.primaryDepartmentName !== "—")
                        ? emp.getPrimaryDepartmentDisplayName(
                            language,
                            t("staffMember.profile.unassigned", "Unassigned")
                          )
                        : t("staffMember.profile.unassigned", "Unassigned")}
                    </td>

                    {/* Home Branch */}
                    <td className="py-3 px-4 hidden sm:table-cell text-nx-ink-2">
                      {emp.homeBranchName}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      {getStatusBadge(emp.status)}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right rtl:text-left">
                      <div className="flex items-center justify-end rtl:justify-start gap-1">
                        <Button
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
              {t("staffMember.directory.showing")}{" "}
              <span className="font-medium text-nx-ink">{(vm.page - 1) * vm.pageSize + 1}</span>{" "}
              {t("staffMember.directory.to")}{" "}
              <span className="font-medium text-nx-ink">
                {Math.min(vm.page * vm.pageSize, vm.totalCount)}
              </span>{" "}
              {t("staffMember.directory.of")}{" "}
              <span className="font-medium text-nx-ink">{vm.totalCount}</span>{" "}
              {t("staffMember.directory.employeesCount")}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => vm.setPage(vm.page - 1)}
                disabled={vm.page <= 1}
                aria-label={t("staffMember.directory.previous")}
                className="h-8 border-nx-line text-xs"
              >
                {t("staffMember.directory.previous")}
              </Button>
              <span className="text-nx-ink">
                {t("staffMember.directory.page")} {vm.page} {t("staffMember.directory.of")} {vm.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => vm.setPage(vm.page + 1)}
                disabled={vm.page >= vm.totalPages}
                aria-label={t("staffMember.directory.next")}
                className="h-8 border-nx-line text-xs"
              >
                {t("staffMember.directory.next")}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Quick Add Modal */}
      <QuickAddEmployeeModal
        isOpen={vm.isQuickAddOpen}
        onClose={() => vm.setIsQuickAddOpen(false)}
        branchOptions={vm.branchOptions}
        jobDefinitionOptions={vm.jobDefinitionOptions}
        jobGradeOptions={vm.jobGradeOptions}
        managerOptions={vm.managerOptions}
        canViewDepartments={canViewDepartments}
        onLoadDepartments={vm.loadBranchDepartments}
        onCreateEmployee={vm.createEmployee}
      />

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={!!vm.deletingId}
        onOpenChange={(open) => !open && vm.setDeletingId(null)}
        onConfirm={() => {
          if (vm.deletingId) {
            vm.deleteEmployee(vm.deletingId);
          }
        }}
        title={t("staffMember.directory.deleteConfirmTitle")}
        description={t("staffMember.directory.deleteConfirmPrompt")}
        confirmText={t("staffMember.directory.deleteConfirmButton")}
        cancelText={t("staffMember.directory.cancelButton")}
        variant="destructive"
      />
    </div>
  );
}
