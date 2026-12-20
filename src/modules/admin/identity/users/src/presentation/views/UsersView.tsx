/* eslint-disable react-hooks/exhaustive-deps, unused-imports/no-unused-vars */
/**
 * Users View
 *
 * Main view component for user management using GenericCrudView.
 * No "Add User" button — users self-register.
 * Supports: Edit, Delete, Toggle Active, Unlock, Bulk Operations.
 */
"use client";

import { useMemo } from "react";
import { GenericCrudView, CellDate, CellStatusDot } from "@core/crud";
import type { CrudConfig, CrudAction, BulkAction } from "@core/crud/components/generic-crud-view";
import type { UsersEntity } from "../../domain/entities/UsersEntity";
import { useUsersViewModel } from "../viewmodels/useUsersViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { Pencil, Unlock, UserCheck, UserX } from "lucide-react";
import { useModuleLocales } from "@core/hooks/use-module-locales";

/**
 * Presentation UI component rendering the users view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function UsersView() {
  useModuleLocales(() => import("../../../locales"), "users");
  const { t } = useI18n();

  const {
    vm,
    getConfigBase,
    handleToggleActive,
    handleUnlock,
    handleBulkActivate,
    handleBulkDeactivate,
    handleBulkDelete,
    isTogglingActive,
  } = useUsersViewModel();

  const configBase = getConfigBase();

  // ============ Bulk Actions ============
  const bulkActions: BulkAction[] = useMemo(
    () => [
      {
        label: t("users.bulk.activate"),
        icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
        onClick: async (selectedIds: string[]) => {
          await handleBulkActivate(selectedIds);
        },
        requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
      },
      {
        label: t("users.bulk.deactivate"),
        icon: <UserX className="h-4 w-4" aria-hidden="true" />,
        onClick: async (selectedIds: string[]) => {
          await handleBulkDeactivate(selectedIds);
        },
        requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
      },
      {
        label: t("users.bulk.delete"),
        icon: <UserX className="h-4 w-4" aria-hidden="true" />,
        variant: "destructive" as const,
        onClick: async (selectedIds: string[]) => {
          await handleBulkDelete(selectedIds);
        },
        requiresConfirmation: true,
        confirmTitle: t("users.deleteTitle"),
        confirmDescription: t("users.deleteConfirm"),
        requiredPermission: SYSTEM_PERMISSIONS.USERS_DELETE,
      },
    ],
    [t, handleBulkActivate, handleBulkDeactivate, handleBulkDelete],
  );

  // ============ Config ============
  const config: CrudConfig<UsersEntity> = useMemo(
    () => ({
      tableId: "admin.users",
      titleKey: "users.title",
      subtitleKey: "users.description",
      resource: "users",
      entityTypeKey: "identity.user",
      recordExperience: { registryKey: "identity.users" },
      integratedToolbar: true,
      detailDrawerTitle: (user) => user.displayName,
      detailDrawerSubtitle: (user) => user.email || user.username,
      renderDetailDrawer: (user) => (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-nx-md border border-nx-line bg-nx-raised px-3.5 py-2.5">
            <span className="text-xs font-medium text-nx-ink-3">{t("users.columns.status")}</span>
            <CellStatusDot
              label={user.isActive ? t("users.status.active") : t("users.status.inactive")}
              tone={user.isActive ? "success" : "neutral"}
            />
          </div>
          <dl className="divide-y divide-nx-line rounded-nx-md border border-nx-line bg-nx-surface text-sm">
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("users.columns.username")}</dt>
              <dd className="font-mono text-xs font-medium text-nx-ink" dir="ltr">
                {user.username || "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("users.columns.name")}</dt>
              <dd className="font-medium text-nx-ink">{user.displayName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("users.columns.email")}</dt>
              <dd className="text-nx-ink-2">{user.email || "—"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("users.columns.createdAt")}</dt>
              <dd>
                <CellDate value={user.createdAt} format="medium" muted />
              </dd>
            </div>
          </dl>
        </div>
      ),
      columns: [
        {
          key: "username",
          label: t("users.columns.username"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, user: UsersEntity) => (
            <span className="font-medium">{user.username}</span>
          ),
        },
        {
          key: "name",
          label: t("users.columns.name"),
          sortable: true,
          priority: "secondary",
          render: (_val: unknown, user: UsersEntity) => <span>{user.displayName}</span>,
        },
        {
          key: "email",
          label: t("users.columns.email"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, user: UsersEntity) =>
            user.email ? (
              <a href={`mailto:${user.email}`} className="text-sm text-nx-accent hover:underline">
                {user.email}
              </a>
            ) : (
              <span className="text-nx-ink-3">—</span>
            ),
        },
        {
          key: "isActive",
          label: t("users.columns.status"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, user: UsersEntity) => (
            <CellStatusDot
              label={user.isActive ? t("users.status.active") : t("users.status.inactive")}
              tone={user.isActive ? "success" : "neutral"}
            />
          ),
        },
        {
          key: "createdAt",
          label: t("users.columns.createdAt"),
          sortable: true,
          priority: "secondary",
          render: (_val: unknown, user: UsersEntity) => (
            <CellDate value={user.createdAt} format="medium" muted />
          ),
        },
      ],
      // GenericCrudView has no built-in edit/delete -- every screen supplies its own
      // via getActions, so Edit is listed explicitly below, not implicit.
      getActions: (_vm, _t, handleDelete) => {
        const rowActions: CrudAction<UsersEntity>[] = [
          // Edit
          {
            label: t("common.edit"),
            icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
            onClick: (user: UsersEntity) => vm.openEditModal(user),
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
            isEdit: true,
          },
          // Activate (shown when inactive)
          {
            label: t("users.actions.activate"),
            icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
            onClick: (user: UsersEntity) => handleToggleActive(user.id, true),
            show: (user: UsersEntity) => !user.isActive,
            loading: isTogglingActive,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
          },
          // Deactivate (shown when active)
          {
            label: t("users.actions.deactivate"),
            icon: <UserX className="h-4 w-4" aria-hidden="true" />,
            onClick: (user: UsersEntity) => handleToggleActive(user.id, false),
            show: (user: UsersEntity) => user.isActive,
            confirmTitle: t("users.actions.deactivate"),
            confirmDescription: t("users.deactivatedDesc"),
            loading: isTogglingActive,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
          },
          // Unlock
          {
            label: t("users.actions.unlock"),
            icon: <Unlock className="h-4 w-4" aria-hidden="true" />,
            onClick: (user: UsersEntity) => handleUnlock(user.id),
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UNLOCK,
          },
        ];
        return rowActions;
      },
      bulkActions,
      ...configBase,
      // No create endpoint — users self-register
      hideAddButton: true,
      dataExchange: { entityKey: "identity.user" },
    }),
    [t, configBase, bulkActions, handleToggleActive, handleUnlock, isTogglingActive],
  );

  return <GenericCrudView<UsersEntity> config={config} viewModel={vm} />;
}
