/* eslint-disable react-hooks/exhaustive-deps, unused-imports/no-unused-vars */
/**
 * CustomerAccounts View
 *
 * Main view component for customer account management using GenericCrudView.
 * No "Add Customer Account" button — customer accounts self-register.
 * Supports: Edit, Delete, Toggle Active, Unlock, Bulk Operations.
 */
"use client";

import { useMemo } from "react";
import { GenericCrudView, CellDate, CellStatusDot } from "@core/crud";
import type { CrudConfig, CrudAction, BulkAction } from "@core/crud/components/generic-crud-view";
import type { CustomerAccountsEntity } from "../../domain/entities/CustomerAccountsEntity";
import { useCustomerAccountsViewModel } from "../viewmodels/useCustomerAccountsViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { Pencil, Unlock, UserCheck, UserX } from "lucide-react";
import { useModuleLocales } from "@core/hooks/use-module-locales";

/**
 * Presentation UI component rendering the customer accounts view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function CustomerAccountsView() {
  useModuleLocales(() => import("../../../locales"), "customerAccounts");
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
  } = useCustomerAccountsViewModel();

  const configBase = getConfigBase();

  // ============ Bulk Actions ============
  const bulkActions: BulkAction[] = useMemo(
    () => [
      {
        label: t("customerAccounts.bulk.activate"),
        icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
        onClick: async (selectedIds: string[]) => {
          await handleBulkActivate(selectedIds);
        },
        requiredPermission: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_UPDATE,
      },
      {
        label: t("customerAccounts.bulk.deactivate"),
        icon: <UserX className="h-4 w-4" aria-hidden="true" />,
        onClick: async (selectedIds: string[]) => {
          await handleBulkDeactivate(selectedIds);
        },
        requiredPermission: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_UPDATE,
      },
      {
        label: t("customerAccounts.bulk.delete"),
        icon: <UserX className="h-4 w-4" aria-hidden="true" />,
        variant: "destructive" as const,
        onClick: async (selectedIds: string[]) => {
          await handleBulkDelete(selectedIds);
        },
        requiresConfirmation: true,
        confirmTitle: t("customerAccounts.deleteTitle"),
        confirmDescription: t("customerAccounts.deleteConfirm"),
        requiredPermission: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_DELETE,
      },
    ],
    [t, handleBulkActivate, handleBulkDeactivate, handleBulkDelete],
  );

  // ============ Config ============
  const config: CrudConfig<CustomerAccountsEntity> = useMemo(
    () => ({
      tableId: "admin.customer-accounts",
      titleKey: "customerAccounts.title",
      subtitleKey: "customerAccounts.description",
      resource: "customer-accounts",
      entityTypeKey: "identity.customer-account",
      recordExperience: { registryKey: "identity.customer-accounts" },
      integratedToolbar: true,
      detailDrawerTitle: (customerAccount) => customerAccount.displayName,
      detailDrawerSubtitle: (customerAccount) => customerAccount.email || customerAccount.username,
      renderDetailDrawer: (customerAccount) => (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-nx-md border border-nx-line bg-nx-raised px-3.5 py-2.5">
            <span className="text-xs font-medium text-nx-ink-3">
              {t("customerAccounts.columns.status")}
            </span>
            <CellStatusDot
              label={
                customerAccount.isActive
                  ? t("customerAccounts.status.active")
                  : t("customerAccounts.status.inactive")
              }
              tone={customerAccount.isActive ? "success" : "neutral"}
            />
          </div>
          <dl className="divide-y divide-nx-line rounded-nx-md border border-nx-line bg-nx-surface text-sm">
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("customerAccounts.columns.username")}</dt>
              <dd className="font-mono text-xs font-medium text-nx-ink" dir="ltr">
                {customerAccount.username || "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("customerAccounts.columns.name")}</dt>
              <dd className="font-medium text-nx-ink">{customerAccount.displayName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("customerAccounts.columns.email")}</dt>
              <dd className="text-nx-ink-2">{customerAccount.email || "—"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-xs text-nx-ink-3">{t("customerAccounts.columns.createdAt")}</dt>
              <dd>
                <CellDate value={customerAccount.createdAt} format="medium" muted />
              </dd>
            </div>
          </dl>
        </div>
      ),
      columns: [
        {
          key: "username",
          label: t("customerAccounts.columns.username"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, customerAccount: CustomerAccountsEntity) => (
            <span className="font-medium">{customerAccount.username}</span>
          ),
        },
        {
          key: "name",
          label: t("customerAccounts.columns.name"),
          sortable: true,
          priority: "secondary",
          render: (_val: unknown, customerAccount: CustomerAccountsEntity) => (
            <span>{customerAccount.displayName}</span>
          ),
        },
        {
          key: "email",
          label: t("customerAccounts.columns.email"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, customerAccount: CustomerAccountsEntity) =>
            customerAccount.email ? (
              <a
                href={`mailto:${customerAccount.email}`}
                className="text-sm text-nx-accent hover:underline"
              >
                <bdi dir="ltr">{customerAccount.email}</bdi>
              </a>
            ) : (
              <span className="text-nx-ink-3">—</span>
            ),
        },
        {
          key: "isActive",
          label: t("customerAccounts.columns.status"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, customerAccount: CustomerAccountsEntity) => (
            <CellStatusDot
              label={
                customerAccount.isActive
                  ? t("customerAccounts.status.active")
                  : t("customerAccounts.status.inactive")
              }
              tone={customerAccount.isActive ? "success" : "neutral"}
            />
          ),
        },
        {
          key: "createdAt",
          label: t("customerAccounts.columns.createdAt"),
          sortable: true,
          priority: "secondary",
          render: (_val: unknown, customerAccount: CustomerAccountsEntity) => (
            <CellDate value={customerAccount.createdAt} format="medium" muted />
          ),
        },
      ],
      // GenericCrudView has no built-in edit/delete -- every screen supplies its own
      // via getActions, so Edit is listed explicitly below, not implicit.
      getActions: (_vm, _t, handleDelete) => {
        const rowActions: CrudAction<CustomerAccountsEntity>[] = [
          // Edit
          {
            label: t("common.edit"),
            icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
            onClick: (customerAccount: CustomerAccountsEntity) => vm.openEditModal(customerAccount),
            requiredPermission: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_UPDATE,
            isEdit: true,
          },
          // Activate (shown when inactive)
          {
            label: t("customerAccounts.actions.activate"),
            icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
            onClick: (customerAccount: CustomerAccountsEntity) =>
              handleToggleActive(customerAccount.id, true),
            show: (customerAccount: CustomerAccountsEntity) => !customerAccount.isActive,
            loading: isTogglingActive,
            requiredPermission: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_UPDATE,
          },
          // Deactivate (shown when active)
          {
            label: t("customerAccounts.actions.deactivate"),
            icon: <UserX className="h-4 w-4" aria-hidden="true" />,
            onClick: (customerAccount: CustomerAccountsEntity) =>
              handleToggleActive(customerAccount.id, false),
            show: (customerAccount: CustomerAccountsEntity) => customerAccount.isActive,
            confirmTitle: t("customerAccounts.actions.deactivate"),
            confirmDescription: t("customerAccounts.deactivateConfirmDesc"),
            loading: isTogglingActive,
            requiredPermission: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_UPDATE,
          },
          // Unlock
          {
            label: t("customerAccounts.actions.unlock"),
            icon: <Unlock className="h-4 w-4" aria-hidden="true" />,
            onClick: (customerAccount: CustomerAccountsEntity) => handleUnlock(customerAccount.id),
            requiredPermission: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_UNLOCK,
          },
        ];
        return rowActions;
      },
      bulkActions,
      ...configBase,
      // No create endpoint — customer accounts self-register
      hideAddButton: true,
      dataExchange: { entityKey: "identity.customer-account" },
    }),
    [t, configBase, bulkActions, handleToggleActive, handleUnlock, isTogglingActive],
  );

  return <GenericCrudView<CustomerAccountsEntity> config={config} viewModel={vm} />;
}
