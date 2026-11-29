"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Edit3,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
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
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { CANDIDATE_STATUSES } from "../../domain/entities/Candidate";
import { useRecruitmentDirectoryViewModel } from "../viewmodels/useRecruitmentDirectoryViewModel";
import { CandidateStatusBadge } from "../components/CandidateStatusBadges";
import { CandidateFormDialog } from "../components/CandidateFormDialog";

export function RecruitmentDirectoryView() {
  const router = useRouter();
  const { t, language, direction } = useI18n();
  const isRtl = direction === "rtl";
  const vm = useRecruitmentDirectoryViewModel();

  const canCreate = usePermission(HRMS_PERMISSIONS.CANDIDATE_CREATE);
  const canUpdate = usePermission(HRMS_PERMISSIONS.CANDIDATE_UPDATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.CANDIDATE_DELETE);

  const hasActiveFilters = Boolean(
    vm.search || vm.status || vm.intendedBranchId || vm.intendedDepartmentId
  );

  const formatDate = (iso?: string | null) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(language === "ar" ? "ar-EG" : "en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const statCards = [
    {
      label: t("recruitment.pipeline.total"),
      sub: t("recruitment.pipeline.totalSub"),
      value: vm.pipelineSummary.total,
      icon: Users,
      tone: "border-nx-line bg-nx-raised text-nx-ink",
    },
    {
      label: t("recruitment.pipeline.active"),
      sub: t("recruitment.pipeline.activeSub"),
      value: vm.pipelineSummary.active,
      icon: UserPlus,
      tone: "border-info/20 bg-info/10 text-info",
    },
    {
      label: t("recruitment.pipeline.interviewing"),
      sub: t("recruitment.pipeline.interviewingSub"),
      value: vm.pipelineSummary.interviewing,
      icon: CalendarClock,
      tone: "border-warning/20 bg-warning/10 text-warning",
    },
    {
      label: t("recruitment.pipeline.accepted"),
      sub: t("recruitment.pipeline.acceptedSub"),
      value: vm.pipelineSummary.accepted,
      icon: CheckCircle2,
      tone: "border-success/20 bg-success/10 text-success",
    },
    {
      label: t("recruitment.pipeline.converted"),
      sub: t("recruitment.pipeline.convertedSub"),
      value: vm.pipelineSummary.converted,
      icon: UserCheck,
      tone: "border-primary/20 bg-primary/10 text-primary",
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("recruitment.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("recruitment.subtitle")}
          </p>
        </div>
        {canCreate && (
          <div>
            <Button
              onClick={vm.openCreateModal}
              className="w-full sm:w-auto bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-2"
            >
              <UserPlus className="h-4 w-4" />
              {t("recruitment.addCandidate")}
            </Button>
          </div>
        )}
      </div>

      {/* 2. Pipeline Summary Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {statCards.map((stat) => {
          const IconComponent = stat.icon;
          return (
            <Card
              key={stat.label}
              className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                  {stat.label}
                </span>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${stat.tone}`}
                >
                  <IconComponent className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-nx-ink sm:text-3xl">
                {stat.value}
              </div>
              <p className="mt-1 text-xs text-nx-ink-3">{stat.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* 3. Filters */}
      <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search
              className={`absolute ${
                isRtl ? "right-3" : "left-3"
              } top-1/2 -translate-y-1/2 h-4 w-4 text-nx-ink-3`}
            />
            <Input
              value={vm.search}
              onChange={(e) => vm.setSearch(e.target.value)}
              placeholder={t("recruitment.searchPlaceholder")}
              aria-label={t("recruitment.searchPlaceholder")}
              className={`${
                isRtl ? "pr-9 pl-3" : "pl-9 pr-3"
              } border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi`}
            />
          </div>

          {/* Branch Filter */}
          <Select
            value={vm.intendedBranchId}
            onValueChange={(val) =>
              vm.setIntendedBranchId(val === "all" ? "" : val)
            }
          >
            <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 text-nx-ink-3 shrink-0" />
                <SelectValue placeholder={t("recruitment.allBranches")} />
              </div>
            </SelectTrigger>
            <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
              <SelectItem value="all">{t("recruitment.allBranches")}</SelectItem>
              {vm.branchOptions.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Department Filter */}
          <Select
            value={vm.intendedDepartmentId}
            onValueChange={(val) =>
              vm.setIntendedDepartmentId(val === "all" ? "" : val)
            }
          >
            <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
              <div className="flex items-center gap-2 truncate">
                <Briefcase className="h-4 w-4 text-nx-ink-3 shrink-0" />
                <SelectValue placeholder={t("recruitment.allDepartments")} />
              </div>
            </SelectTrigger>
            <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
              <SelectItem value="all">{t("recruitment.allDepartments")}</SelectItem>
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
                  <SelectValue placeholder={t("recruitment.allStatuses")} />
                </div>
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="all">{t("recruitment.allStatuses")}</SelectItem>
                {CANDIDATE_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`recruitment.status.${s}`, s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="outline"
                size="icon"
                onClick={vm.handleResetFilters}
                title={t("recruitment.resetFilters")}
                aria-label={t("recruitment.resetFilters")}
                className="border-nx-line hover:bg-nx-raised shrink-0"
              >
                <RotateCcw className="h-4 w-4 text-nx-ink-3" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 4. Candidates Table */}
      <Card className="border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        {vm.isLoading ? (
          <div className="p-6 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-4 w-28 hidden md:block" />
                <Skeleton className="h-6 w-20" />
              </div>
            ))}
          </div>
        ) : vm.candidates.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised text-nx-ink-3">
              <UserPlus className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-nx-ink">
              {t("recruitment.emptyTitle")}
            </h3>
            <p className="mt-1 text-sm text-nx-ink-3">
              {hasActiveFilters
                ? t("recruitment.emptyFiltered")
                : t("recruitment.emptyInitial")}
            </p>
            {canCreate && (
              <div className="mt-5">
                <Button
                  onClick={vm.openCreateModal}
                  className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  {t("recruitment.addCandidate")}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full text-left rtl:text-right text-sm"
              aria-label={t("recruitment.title")}
            >
              <thead className="border-b border-nx-line bg-nx-raised/40 text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                <tr>
                  <th scope="col" className="py-3 px-4 sm:px-6">
                    {t("recruitment.columns.candidate")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden md:table-cell">
                    {t("recruitment.columns.contact")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden lg:table-cell">
                    {t("recruitment.columns.position")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden sm:table-cell">
                    {t("recruitment.columns.branchDepartment")}
                  </th>
                  <th scope="col" className="py-3 px-4">
                    {t("recruitment.columns.status")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden xl:table-cell">
                    {t("recruitment.columns.interviews")}
                  </th>
                  <th scope="col" className="py-3 px-4 hidden lg:table-cell">
                    {t("recruitment.columns.appliedAt")}
                  </th>
                  <th scope="col" className="py-3 px-4 text-right rtl:text-left">
                    {t("recruitment.columns.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.candidates.map((candidate) => (
                  <tr
                    key={candidate.id}
                    onClick={() => router.push(`/hrms/recruitment/${candidate.id}`)}
                    className="cursor-pointer hover:bg-nx-raised/40 transition-colors"
                  >
                    <td className="py-3 px-4 sm:px-6">
                      <Link
                        href={`/hrms/recruitment/${candidate.id}`}
                        aria-label={`${candidate.fullName} (${candidate.candidateCode})`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-nx-line bg-nx-raised font-mono text-xs font-bold text-nx-ink">
                          {candidate.initials}
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium text-nx-ink group-hover:text-primary transition-colors block truncate">
                            {candidate.fullName}
                          </span>
                          <span
                            className="font-mono text-[11px] text-nx-ink-3 block"
                            dir="ltr"
                          >
                            {candidate.candidateCode}
                          </span>
                        </div>
                      </Link>
                    </td>

                    <td className="py-3 px-4 hidden md:table-cell text-xs text-nx-ink-2">
                      <div className="space-y-0.5">
                        <div className="truncate max-w-[200px]" dir="ltr">
                          {candidate.email || "—"}
                        </div>
                        {candidate.phone && (
                          <div className="font-mono text-nx-ink-3" dir="ltr">
                            {candidate.phone}
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 hidden lg:table-cell text-nx-ink-2">
                      {candidate.displayPosition}
                    </td>

                    <td className="py-3 px-4 hidden sm:table-cell text-xs">
                      <div className="text-nx-ink">{candidate.intendedBranchName}</div>
                      <div className="text-nx-ink-3">
                        {candidate.getLocalizedDepartmentName(
                          language,
                          t("recruitment.unassigned")
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CandidateStatusBadge status={candidate.status} />
                        {candidate.convertedStaffMemberId && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(
                                `/hrms/employees/${candidate.convertedStaffMemberId}`
                              );
                            }}
                            className="h-6 px-2 text-[11px] border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
                          >
                            {t("recruitment.badges.converted")}
                          </Button>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 hidden xl:table-cell">
                      <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono">
                        {t("recruitment.badges.roundsCount", {
                          count: String(candidate.interviewCount),
                        })}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 hidden lg:table-cell text-xs text-nx-ink-2">
                      <span dir="ltr">{formatDate(candidate.applicationDate)}</span>
                    </td>

                    <td className="py-3 px-4 text-right rtl:text-left">
                      <div className="flex items-center justify-end rtl:justify-start gap-1">
                        {canUpdate && !candidate.isConverted && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              vm.openEditModal(candidate);
                            }}
                            className="h-8 w-8 text-nx-ink-3 hover:text-nx-ink hover:bg-nx-raised"
                            title={t("recruitment.editCandidate")}
                            aria-label={`${t("recruitment.editCandidate")}: ${candidate.fullName}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                        )}
                        {canDelete && candidate.canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              vm.setDeletingCandidate(candidate);
                            }}
                            className="h-8 w-8 text-nx-ink-3 hover:text-destructive hover:bg-destructive/10"
                            title={t("recruitment.deleteCandidate")}
                            aria-label={`${t("recruitment.deleteCandidate")}: ${candidate.fullName}`}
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

        {/* Pagination */}
        {vm.totalCount > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-nx-line px-4 sm:px-6 py-3 text-xs text-nx-ink-3">
            <div>
              {t("recruitment.showing")}{" "}
              <span className="font-medium text-nx-ink">
                {(vm.page - 1) * vm.pageSize + 1}
              </span>{" "}
              {t("recruitment.to")}{" "}
              <span className="font-medium text-nx-ink">
                {Math.min(vm.page * vm.pageSize, vm.totalCount)}
              </span>{" "}
              {t("recruitment.of")}{" "}
              <span className="font-medium text-nx-ink">{vm.totalCount}</span>{" "}
              {t("recruitment.candidatesCount")}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => vm.setPage(vm.page - 1)}
                disabled={vm.page <= 1}
                className="h-8 border-nx-line text-xs"
              >
                {t("recruitment.previous")}
              </Button>
              <span className="text-nx-ink">
                {t("recruitment.page")} {vm.page} {t("recruitment.of")} {vm.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => vm.setPage(vm.page + 1)}
                disabled={vm.page >= vm.totalPages}
                className="h-8 border-nx-line text-xs"
              >
                {t("recruitment.next")}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Create / Edit Modal */}
      <CandidateFormDialog
        isOpen={vm.isFormOpen}
        onClose={vm.closeFormModal}
        candidate={vm.editingCandidate}
        branchOptions={vm.branchOptions}
        jobDefinitionOptions={vm.jobDefinitionOptions}
        jobGradeOptions={vm.jobGradeOptions}
        onLoadDepartments={vm.loadBranchDepartments}
        onSave={vm.saveCandidate}
        isSubmitting={vm.isSaving}
      />

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={Boolean(vm.deletingCandidate)}
        onOpenChange={(open) => !open && vm.setDeletingCandidate(null)}
        onConfirm={async () => {
          if (vm.deletingCandidate) {
            await vm.deleteCandidate(vm.deletingCandidate.id);
          }
        }}
        title={t("recruitment.deleteConfirmTitle")}
        description={t("recruitment.deleteConfirmPrompt", {
          name: vm.deletingCandidate?.fullName ?? "",
        })}
        confirmText={t("recruitment.deleteConfirmButton")}
        cancelText={t("recruitment.cancelButton")}
        variant="destructive"
        isLoading={vm.isDeleting}
      />
    </div>
  );
}
