/* eslint-disable @typescript-eslint/no-explicit-any, unused-imports/no-unused-vars */
/**
 * User Groups List View
 *
 * Main list page for user group management.
 * Uses GenericCrudView for standard CRUD + custom columns.
 */
"use client";

import { useMemo } from "react";
import { GenericCrudView, CellIdentity, CellNumeric, CellStatusDot } from "@core/crud";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import {
  useUserGroupsViewModel,
  type UserGroupListItem,
} from "../viewmodels/useUserGroupsViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermissions } from "@core/hooks/use-permission";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { resolveBilingualLabel } from "@core/common/utils";
import { Eye, Pencil, Trash2, ShieldCheck, ShieldAlert, UserCheck } from "lucide-react";
import { useRouter } from "@core/routing/navigation";
import { CascadeDeleteDialog } from "../components/CascadeDeleteDialog";
import { CascadeStatusDialog } from "../components/CascadeStatusDialog";
import { useModuleLocales } from "@core/hooks/use-module-locales";

/**
 * Presentation UI component rendering the user groups view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function UserGroupsView() {
  useModuleLocales(() => import("../../../locales"), "user-groups");

  const { t, language } = useI18n();
  const { isPlatformSuperAdmin } = usePermissions();
  const router = useRouter();
  const {
    vm,
    getConfigBase,
    handleToggleActive,
    handleBulkActivate,
    handleBulkDeactivate,
    handleBulkDelete,
    triggerDelete,
    triggerStatus,
    deleteDialog,
    setDeleteDialog,
    statusDialog,
    setStatusDialog,
    confirmDelete,
    confirmStatus,
  } = useUserGroupsViewModel({ useMyTenant: !isPlatformSuperAdmin });
  const configBase = getConfigBase(t);

  const config: CrudConfig<UserGroupListItem> = useMemo(
    () => ({
      tableId: "admin.user-groups",
      titleKey: "userGroups.title",
      subtitleKey: "userGroups.description",
      resource: "user_groups",
      integratedToolbar: true,
      getRowHref: (item) => `/user-groups/${encodeURIComponent(item.id)}`,
      // Registered in the backend's IdentityEntityTypeCatalog -- must match
      // exactly. Create/edit both route through GenericCrudView's own modal
      // here, so this one line is all the wiring this screen needs.
      entityTypeKey: "identity.user-group",
      columns: [
        {
          key: "nameEn",
          label: t("common.name"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, item: UserGroupListItem) => (
            <CellIdentity
              primary={resolveBilingualLabel(item.nameEn, item.nameAr, language)}
              secondary={
                <span dir="ltr" className="font-mono">
                  {item.code}
                </span>
              }
            />
          ),
        },
        {
          key: "tenantName",
          label: t("common.tenant"),
          priority: "secondary",
          render: (_val: unknown, item: UserGroupListItem) => (
            <span className="text-sm text-nx-ink-2">{item.tenantName || "—"}</span>
          ),
        },
        {
          key: "memberCount",
          label: t("userGroups.members"),
          sortable: true,
          priority: "secondary",
          numeric: true,
          render: (_val: unknown, item: UserGroupListItem) => (
            <CellNumeric value={item.memberCount} />
          ),
        },
        {
          key: "roleCount",
          label: t("userGroups.roles"),
          sortable: true,
          priority: "secondary",
          numeric: true,
          render: (_val: unknown, item: UserGroupListItem) => (
            <CellNumeric value={item.roleCount} />
          ),
        },
        {
          key: "isActive",
          label: t("common.status"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, item: UserGroupListItem) => (
            <CellStatusDot
              label={item.isActive ? t("common.active") : t("common.inactive")}
              tone={item.isActive ? "success" : "neutral"}
            />
          ),
        },
      ],
      createFields: configBase.createFields,
      editFields: configBase.editFields,
      createInitialValues: configBase.createInitialValues,
      editInitialValues: configBase.editInitialValues,
      getItemDisplayName: configBase.getItemDisplayName,
      deleteService: configBase.deleteService,
      permissions: configBase.permissions,
      getActions: (
        _vmInstance: any,
        tFn: any,
        handleDeleteFn: any,
      ): CrudAction<UserGroupListItem>[] => [
        {
          label: tFn("common.view"),
          onClick: (item: UserGroupListItem) =>
            router.push(`/user-groups/${encodeURIComponent(item.id)}`),
          variant: "ghost" as const,
          icon: <Eye className="h-4 w-4" aria-hidden="true" />,
        },
        {
          label: tFn("common.edit"),
          onClick: (item: UserGroupListItem) => vm.openEditModal(item),
          variant: "ghost" as const,
          icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
          requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE,
        },
        {
          label: tFn("admin.toggleStatus"),
          onClick: (item: UserGroupListItem) => triggerStatus([item.id], !item.isActive),
          variant: "ghost" as const,
          icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
          requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE,
        },
        {
          label: tFn("common.delete"),
          onClick: (item: UserGroupListItem) => triggerDelete([item.id]),
          variant: "ghost" as const,
          className: "text-destructive hover:text-destructive/90",
          icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
          requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_DELETE,
        },
      ],
      enableBulkActions: true,
      bulkActions: [
        {
          label: t("common.activate"),
          icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
          onClick: async (ids: string[]) => {
            triggerStatus(ids, true);
          },
          variant: "outline" as const,
          requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE,
        },
        {
          label: t("common.deactivate"),
          icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
          onClick: async (ids: string[]) => {
            triggerStatus(ids, false);
          },
          variant: "outline" as const,
          requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_UPDATE,
        },
        {
          label: t("common.delete"),
          icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
          onClick: async (ids: string[]) => {
            triggerDelete(ids);
          },
          variant: "destructive" as const,
          requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_DELETE,
        },
      ],
    }),
    [t, language, configBase, router, vm, triggerStatus, triggerDelete],
  );

  return (
    <>
      <GenericCrudView viewModel={vm} config={config} />

      <CascadeDeleteDialog
        open={deleteDialog.open}
        onOpenChange={(v) => setDeleteDialog((s) => ({ ...s, open: v }))}
        onConfirm={confirmDelete}
        isPending={deleteDialog.isPending}
        itemName={
          deleteDialog.ids.length > 1
            ? t("userGroups.selectedGroupsCount", { count: deleteDialog.ids.length })
            : t("userGroups.selectedGroupSingular")
        }
      />

      <CascadeStatusDialog
        open={statusDialog.open}
        onOpenChange={(v) => setStatusDialog((s) => ({ ...s, open: v }))}
        onConfirm={confirmStatus}
        isPending={statusDialog.isPending}
        isActive={statusDialog.isActive}
        itemName={
          statusDialog.ids.length > 1
            ? t("userGroups.selectedGroupsCount", { count: statusDialog.ids.length })
            : t("userGroups.selectedGroupSingular")
        }
      />
    </>
  );
}
