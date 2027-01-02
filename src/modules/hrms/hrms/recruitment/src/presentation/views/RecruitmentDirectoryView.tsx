"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "@core/routing/navigation";
import {
  Briefcase,
  Building2,
  Edit3,
  ExternalLink,
  Eye,
  Kanban,
  RotateCcw,
  Table2,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  CellAvatar,
  CrudDetailDrawer,
  CrudStatusTabs,
  GenericWorkflowKanban,
  KpiCompactStrip,
  TanStackCrudTable,
  type CrudStatusTabItem,
  type DataGridColumn,
  type DropEvaluationResult,
  type WorkflowKanbanConfig,
  type WorkflowKanbanStageConfig,
} from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../shared/utils/hrmsDateFormat";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { CANDIDATE_STATUSES, type Candidate } from "../../domain/entities/Candidate";
import { useRecruitmentDirectoryViewModel } from "../viewmodels/useRecruitmentDirectoryViewModel";
import { CandidateStatusBadge } from "../components/CandidateStatusBadges";
import { CandidateFormDialog } from "../components/CandidateFormDialog";

const KANBAN_STAGE_CATEGORIES: Record<string, WorkflowKanbanStageConfig["category"]> = {
  New: "todo",
  Screening: "in_progress",
  InterviewScheduled: "in_progress",
  Interviewed: "in_progress",
  Accepted: "done",
  Rejected: "lost",
  Withdrawn: "lost",
};

export function RecruitmentDirectoryView() {
  const router = useRouter();
  const { t, language, direction } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const vm = useRecruitmentDirectoryViewModel();

  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [inspectingCandidate, setInspectingCandidate] = useState<Candidate | null>(null);
  const [pendingMoveIds, setPendingMoveIds] = useState<string[]>([]);

  const canCreate = usePermission(HRMS_PERMISSIONS.CANDIDATE_CREATE);
  const canUpdate = usePermission(HRMS_PERMISSIONS.CANDIDATE_UPDATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.CANDIDATE_DELETE);

  const hasActiveFilters = Boolean(
    vm.search || vm.status || vm.intendedBranchId || vm.intendedDepartmentId,
  );

  const kpiItems = useMemo(
    () => [
      { label: t("recruitment.pipeline.total"), value: vm.pipelineSummary.total },
      { label: t("recruitment.pipeline.active"), value: vm.pipelineSummary.active },
      { label: t("recruitment.pipeline.interviewing"), value: vm.pipelineSummary.interviewing },
      { label: t("recruitment.pipeline.accepted"), value: vm.pipelineSummary.accepted },
      { label: t("recruitment.pipeline.converted"), value: vm.pipelineSummary.converted },
    ],
    [t, vm.pipelineSummary],
  );

  const statusTabs: CrudStatusTabItem[] = useMemo(
    () => [
      { key: "all", label: t("recruitment.allStatuses"), count: vm.totalCount, tone: "neutral" },
      { key: "New", label: t("recruitment.status.New"), tone: "info" },
      { key: "Screening", label: t("recruitment.status.Screening"), tone: "info" },
      {
        key: "InterviewScheduled",
        label: t("recruitment.status.InterviewScheduled"),
        tone: "warning",
      },
      { key: "Interviewed", label: t("recruitment.status.Interviewed"), tone: "warning" },
      { key: "Accepted", label: t("recruitment.status.Accepted"), tone: "success" },
      { key: "Rejected", label: t("recruitment.status.Rejected"), tone: "danger" },
      { key: "Withdrawn", label: t("recruitment.status.Withdrawn"), tone: "neutral" },
    ],
    [t, vm.totalCount],
  );

  const columns: DataGridColumn<Candidate>[] = useMemo(
    () => [
      {
        key: "fullName",
        label: t("recruitment.columns.candidate"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_v, candidate) => (
          <CellAvatar
            name={candidate.fullName}
            subtitle={candidate.candidateCode}
            initials={candidate.initials}
          />
        ),
      },
      {
        key: "email",
        label: t("recruitment.columns.contact"),
        priority: "secondary",
        render: (_v, candidate) => (
          <div className="space-y-0.5 text-xs text-nx-ink-2">
            <div className="max-w-[200px] truncate" dir="ltr">
              {candidate.email || "—"}
            </div>
            {candidate.phone && (
              <div className="font-mono text-nx-ink-3" dir="ltr">
                {candidate.phone}
              </div>
            )}
          </div>
        ),
      },
      {
        key: "displayPosition",
        label: t("recruitment.columns.position"),
        sortable: true,
        priority: "secondary",
        render: (_v, candidate) => (
          <span className="text-sm text-nx-ink-2">{candidate.displayPosition}</span>
        ),
      },
      {
        key: "intendedBranchName",
        label: t("recruitment.columns.branchDepartment"),
        priority: "secondary",
        render: (_v, candidate) => (
          <div className="text-xs">
            <div className="text-nx-ink">{candidate.intendedBranchName}</div>
            <div className="text-nx-ink-3">
              {candidate.getLocalizedDepartmentName(language, t("recruitment.unassigned"))}
            </div>
          </div>
        ),
      },
      {
        key: "status",
        label: t("recruitment.columns.status"),
        sortable: true,
        priority: "core",
        render: (_v, candidate) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <CandidateStatusBadge status={candidate.status} />
            {candidate.convertedStaffMemberId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(`/hrms/employees/${candidate.convertedStaffMemberId}`);
                }}
                className="h-6 px-2 text-[11px] border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
              >
                {t("recruitment.badges.converted")}
              </Button>
            )}
          </div>
        ),
      },
      {
        key: "interviewCount",
        label: t("recruitment.columns.interviews"),
        sortable: true,
        priority: "detail",
        render: (_v, candidate) => (
          <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono">
            {t("recruitment.badges.roundsCount", {
              count: String(candidate.interviewCount),
            })}
          </Badge>
        ),
      },
      {
        key: "applicationDate",
        label: t("recruitment.columns.appliedAt"),
        sortable: true,
        priority: "detail",
        render: (_v, candidate) => (
          <time
            dateTime={candidate.applicationDate ?? undefined}
            className="whitespace-nowrap text-sm tabular-nums text-nx-ink-2"
          >
            {formatHrmsDate(candidate.applicationDate, language)}
          </time>
        ),
      },
    ],
    [language, router, t],
  );

  const toolbarFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={vm.intendedBranchId || "all"}
        onValueChange={(val) => vm.setIntendedBranchId(val === "all" ? "" : val)}
      >
        <SelectTrigger className="h-9 min-w-[160px] border-nx-line bg-nx-surface text-nx-ink">
          <div className="flex items-center gap-2 truncate">
            <Building2 className="h-3.5 w-3.5 text-nx-ink-3 shrink-0" />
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

      <Select
        value={vm.intendedDepartmentId || "all"}
        onValueChange={(val) => vm.setIntendedDepartmentId(val === "all" ? "" : val)}
      >
        <SelectTrigger className="h-9 min-w-[170px] border-nx-line bg-nx-surface text-nx-ink">
          <div className="flex items-center gap-2 truncate">
            <Briefcase className="h-3.5 w-3.5 text-nx-ink-3 shrink-0" />
            <SelectValue placeholder={t("recruitment.allDepartments")} />
          </div>
        </SelectTrigger>
        <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
          <SelectItem value="all">{t("recruitment.allDepartments")}</SelectItem>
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
          title={t("recruitment.resetFilters")}
          aria-label={t("recruitment.resetFilters")}
          className="h-9 border-nx-line hover:bg-nx-raised gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5 text-nx-ink-3" />
          <span className="hidden sm:inline">{t("recruitment.resetFilters")}</span>
        </Button>
      )}
    </div>
  );

  const kanbanConfig: WorkflowKanbanConfig<Candidate> = useMemo(
    () => ({
      stages: CANDIDATE_STATUSES.map((s) => ({
        stageKey: s,
        label: t(`recruitment.status.${s}`),
        category: KANBAN_STAGE_CATEGORIES[s] ?? "in_progress",
      })),
      stageField: (c) => c.status,
      isReadOnly: !canUpdate,
      pendingMoveIds,
      getItemDisplayName: (c) => c.fullName,
      evaluateDropTarget: (item, targetStageKey): DropEvaluationResult => {
        if (item.isConverted) {
          return { state: "blocked", reason: t("recruitment.kanbanLockedConverted") };
        }
        if (targetStageKey === "Rejected" || targetStageKey === "Withdrawn") {
          return {
            state: "blocked",
            reason: t("recruitment.profile.decision.reasonRequiredError"),
          };
        }
        return { state: "allowed_instant" };
      },
      onMoveItem: async (candidate, targetStageKey) => {
        if (candidate.status === targetStageKey) return;
        setPendingMoveIds((prev) => [...prev, candidate.id]);
        try {
          await vm.updateCandidateStatus(candidate.id, targetStageKey);
          toastSuccess(t("recruitment.statusUpdated"));
        } catch {
          toastError(t("recruitment.statusUpdateFailed"));
        } finally {
          setPendingMoveIds((prev) => prev.filter((id) => id !== candidate.id));
        }
      },
      renderCard: (candidate, actions) => (
        <div
          role="button"
          tabIndex={0}
          onClick={() => router.push(`/hrms/recruitment/${candidate.id}`)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              router.push(`/hrms/recruitment/${candidate.id}`);
            }
          }}
          className="space-y-2 cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium text-sm text-nx-ink truncate">{candidate.fullName}</p>
              <p className="font-mono text-[11px] text-nx-ink-3" dir="ltr">
                {candidate.candidateCode}
              </p>
            </div>
            {actions}
          </div>
          <p className="text-xs text-nx-ink-2 truncate">{candidate.displayPosition}</p>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-nx-ink-3">
            <span className="truncate">{candidate.intendedBranchName}</span>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono">
              {t("recruitment.badges.roundsCount", { count: String(candidate.interviewCount) })}
            </Badge>
          </div>
        </div>
      ),
    }),
    [canUpdate, pendingMoveIds, router, t, toastError, toastSuccess, vm],
  );

  const handleSaveCandidate = async (input: Parameters<typeof vm.saveCandidate>[0]) => {
    try {
      const id = await vm.saveCandidate(input);
      toastSuccess(t("recruitment.saveSuccess"));
      return id;
    } catch (err) {
      toastError(t("recruitment.saveFailed"));
      throw err;
    }
  };

  const handleConfirmDelete = async () => {
    if (!vm.deletingCandidate) return;
    try {
      const targetId = vm.deletingCandidate.id;
      await vm.deleteCandidate(targetId);
      if (inspectingCandidate?.id === targetId) {
        setInspectingCandidate(null);
      }
      toastSuccess(t("recruitment.deleteSuccess"));
    } catch {
      toastError(t("recruitment.deleteFailed"));
    }
  };

  return (
    <div dir={direction} className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("recruitment.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("recruitment.subtitle")}</p>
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
              {t("crud.views.table")}
            </Button>
            <Button
              type="button"
              variant={viewMode === "kanban" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("kanban")}
              className="h-8 gap-1.5 px-2.5 text-xs"
            >
              <Kanban className="h-3.5 w-3.5" />
              {t("crud.views.kanban")}
            </Button>
          </div>
          {canCreate && (
            <Button onClick={vm.openCreateModal} className="w-full sm:w-auto font-medium gap-2">
              <UserPlus className="h-4 w-4" />
              {t("recruitment.addCandidate")}
            </Button>
          )}
        </div>
      </div>

      <KpiCompactStrip items={kpiItems} collapsible defaultCollapsed={false} />

      <CrudStatusTabs
        variant="underline"
        tabs={statusTabs}
        activeKey={vm.status || "all"}
        onChange={(key) => vm.setStatus(key === "all" ? "" : key)}
      />

      {viewMode === "table" ? (
        <TanStackCrudTable<Candidate>
          tableId="hrms-recruitment"
          data={vm.candidates}
          columns={columns}
          loading={vm.isLoading}
          error={vm.error}
          searchValue={vm.search}
          onSearch={vm.setSearch}
          searchPlaceholder={t("recruitment.searchPlaceholder")}
          toolbarFilters={toolbarFilters}
          toolbarActiveFilterCount={
            (vm.intendedBranchId ? 1 : 0) + (vm.intendedDepartmentId ? 1 : 0)
          }
          hasActiveFilters={hasActiveFilters}
          onClearFilters={vm.handleResetFilters}
          page={vm.page}
          pageSize={vm.pageSize}
          totalCount={vm.totalCount}
          onPageChange={vm.setPage}
          enableResponsiveColumns
          stickyActions
          onRowClick={(candidate) => router.push(`/hrms/recruitment/${candidate.id}`)}
          getRowHref={(candidate) => `/hrms/recruitment/${candidate.id}`}
          emptyMessage={
            hasActiveFilters ? t("recruitment.emptyFiltered") : t("recruitment.emptyInitial")
          }
          renderRowActionButtons={(candidate) => (
            <div className="flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  setInspectingCandidate(candidate);
                }}
                className="h-8 w-8 text-nx-ink-3 hover:text-nx-ink hover:bg-nx-raised"
                title={t("recruitment.inspect")}
                aria-label={`${t("recruitment.inspect")}: ${candidate.fullName}`}
              >
                <Eye className="h-4 w-4" />
              </Button>
              {canUpdate && !candidate.isConverted && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    void vm.openEditModal(candidate);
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
          )}
        />
      ) : (
        <GenericWorkflowKanban<Candidate>
          config={kanbanConfig}
          items={vm.candidates}
          emptyLabel={
            hasActiveFilters ? t("recruitment.emptyFiltered") : t("recruitment.emptyInitial")
          }
        />
      )}

      <CrudDetailDrawer<Candidate>
        open={Boolean(inspectingCandidate)}
        onOpenChange={(open) => !open && setInspectingCandidate(null)}
        item={inspectingCandidate}
        title={inspectingCandidate?.fullName ?? ""}
        subtitle={inspectingCandidate?.candidateCode}
        onEdit={
          canUpdate && inspectingCandidate && !inspectingCandidate.isConverted
            ? () => {
                const target = inspectingCandidate;
                setInspectingCandidate(null);
                void vm.openEditModal(target);
              }
            : undefined
        }
        editLabel={t("recruitment.editCandidate")}
      >
        {inspectingCandidate && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-nx-line bg-nx-raised p-4">
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("recruitment.columns.status")}
                </span>
                <CandidateStatusBadge status={inspectingCandidate.status} />
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("recruitment.columns.position")}
                </span>
                <span className="text-nx-ink">{inspectingCandidate.displayPosition}</span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("recruitment.columns.branchDepartment")}
                </span>
                <span className="text-nx-ink">
                  {inspectingCandidate.intendedBranchName} /{" "}
                  {inspectingCandidate.getLocalizedDepartmentName(
                    language,
                    t("recruitment.unassigned"),
                  )}
                </span>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3 block">
                  {t("recruitment.columns.appliedAt")}
                </span>
                <time
                  dateTime={inspectingCandidate.applicationDate ?? undefined}
                  className="whitespace-nowrap text-sm tabular-nums text-nx-ink-2"
                >
                  {formatHrmsDate(inspectingCandidate.applicationDate, language)}
                </time>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const targetId = inspectingCandidate.id;
                setInspectingCandidate(null);
                router.push(`/hrms/recruitment/${targetId}`);
              }}
              className="w-full border-nx-line hover:bg-nx-raised gap-2"
            >
              <ExternalLink className="h-4 w-4" />
              {t("recruitment.openProfile")}
            </Button>
          </div>
        )}
      </CrudDetailDrawer>

      <CandidateFormDialog
        isOpen={vm.isFormOpen}
        onClose={vm.closeFormModal}
        candidate={vm.editingCandidate}
        branchOptions={vm.branchOptions}
        jobDefinitionOptions={vm.jobDefinitionOptions}
        jobGradeOptions={vm.jobGradeOptions}
        onLoadDepartments={vm.loadBranchDepartments}
        onSave={handleSaveCandidate}
        isSubmitting={vm.isSaving}
      />

      <ConfirmationDialog
        open={Boolean(vm.deletingCandidate)}
        onOpenChange={(open) => !open && vm.setDeletingCandidate(null)}
        onConfirm={() => void handleConfirmDelete()}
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
