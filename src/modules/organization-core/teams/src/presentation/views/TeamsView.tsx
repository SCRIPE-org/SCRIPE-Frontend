"use client";

import { useMemo } from "react";
import { AlertCircle, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { ORGANIZATION_CORE_PERMISSIONS } from "@modules/organization-core/permission-constants";
import { useTeamsViewModel } from "../viewmodels/useTeamsViewModel";
import { TeamFormDialog } from "../components/TeamFormDialog";
import { TeamMembersDialog } from "../components/TeamMembersDialog";
import type { CreateTeamPayload, Team, UpdateTeamPayload } from "../../domain/entities/Team";

export function TeamsView() {
  useModuleLocales(() => import("../../../locales"), "teams");

  const { t, direction } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const vm = useTeamsViewModel();

  const canCreate = usePermission(ORGANIZATION_CORE_PERMISSIONS.TEAM_CREATE);
  const canUpdate = usePermission(ORGANIZATION_CORE_PERMISSIONS.TEAM_UPDATE);
  const canDelete = usePermission(ORGANIZATION_CORE_PERMISSIONS.TEAM_DELETE);

  const columns: DataGridColumn<Team>[] = useMemo(
    () => [
      {
        key: "name",
        label: t("teams.fields.name"),
        sortable: true,
        priority: "core",
        render: (_v, row) => <span className="font-medium text-nx-ink">{row.name}</span>,
      },
    ],
    [t],
  );

  const handleFormSubmit = async (payload: CreateTeamPayload | UpdateTeamPayload) => {
    if (vm.editingTeam) {
      await vm.updateTeam(vm.editingTeam.id, payload);
      toastSuccess(t("teams.updatedSuccess"));
    } else {
      await vm.createTeam(payload);
      toastSuccess(t("teams.createdSuccess"));
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await vm.confirmDeleteTeam();
      toastSuccess(t("teams.deletedSuccess"));
    } catch {
      toastError(t("teams.deleteFailed"));
    }
  };

  const bannerError = vm.actionError || (vm.isError ? vm.queryError || t("teams.loadError") : null);

  return (
    <div dir={direction} className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
            {t("teams.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("teams.description")}</p>
        </div>

        {canCreate && (
          <Button onClick={vm.openCreateDialog} className="w-full gap-2 font-medium sm:w-auto">
            <Plus className="h-4 w-4" />
            {t("teams.addNew")}
          </Button>
        )}
      </div>

      {bannerError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-nx-md border border-destructive/20 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{bannerError}</span>
          </div>
          {vm.actionError && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={vm.clearActionError}
              aria-label={t("common.close")}
              className="h-6 w-6 shrink-0 text-destructive hover:bg-destructive/10"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      )}

      <TanStackCrudTable<Team>
        tableId="org-teams"
        data={vm.teams}
        columns={columns}
        loading={vm.isLoading}
        error={vm.isError ? vm.queryError || t("teams.loadError") : null}
        onRetry={() => void vm.refetch()}
        searchValue={vm.search}
        onSearch={vm.setSearch}
        searchPlaceholder={t("teams.searchPlaceholder")}
        hasActiveFilters={Boolean(vm.search)}
        onClearFilters={vm.handleResetFilters}
        page={vm.page}
        pageSize={vm.pageSize}
        totalCount={vm.totalCount}
        onPageChange={vm.setPage}
        enableResponsiveColumns
        stickyActions
        onRowClick={(team) => vm.openMembersDialog(team)}
        emptyMessage={vm.search ? t("teams.emptyFiltered") : t("teams.emptyInitial")}
        renderRowActionButtons={(team) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                vm.openMembersDialog(team);
              }}
              title={t("teams.manageMembers")}
              aria-label={`${t("teams.manageMembers")}: ${team.name}`}
              className="h-8 w-8 text-nx-ink-3 hover:bg-nx-raised hover:text-nx-ink"
            >
              <Users className="h-4 w-4" />
            </Button>
            {canUpdate && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  vm.openEditDialog(team);
                }}
                title={t("common.edit")}
                aria-label={`${t("common.edit")}: ${team.name}`}
                className="h-8 w-8 text-nx-ink-3 hover:bg-nx-raised hover:text-nx-ink"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}
            {canDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  vm.requestDeleteTeam(team);
                }}
                title={t("common.delete")}
                aria-label={`${t("common.delete")}: ${team.name}`}
                className="h-8 w-8 text-nx-ink-3 hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      />

      <TeamFormDialog
        open={vm.isFormOpen}
        onOpenChange={vm.setIsFormOpen}
        team={vm.editingTeam}
        departments={vm.departments}
        isLoadingDetail={vm.isLoadingDetail}
        isSubmitting={vm.isSubmitting}
        serverError={vm.formError}
        onClearError={vm.clearFormError}
        onSubmit={handleFormSubmit}
      />

      <TeamMembersDialog team={vm.managingTeam} onClose={vm.closeMembersDialog} />

      <ConfirmationDialog
        open={Boolean(vm.deletingTeam)}
        onOpenChange={(open) => !open && vm.cancelDeleteTeam()}
        title={t("teams.deleteTitle")}
        description={t("teams.deleteConfirm", { name: vm.deletingTeam?.name ?? "" })}
        confirmText={t("teams.deleteConfirmBtn")}
        cancelText={t("common.cancel")}
        variant="destructive"
        isLoading={vm.isDeleting}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
