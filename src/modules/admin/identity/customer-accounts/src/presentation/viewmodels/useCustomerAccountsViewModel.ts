/**
 * CustomerAccounts ViewModel
 *
 * Handles all state management for the CustomerAccounts view using the generic CRUD pattern.
 * Uses useCrudViewModel for standard CRUD + custom operations for toggle active and unlock.
 *
 * NOTE: No create operation — customer accounts self-register via CustomerAccountAuthController.
 */
"use client";

import { useCallback } from "react";
import { identityContainer } from "@modules/identity/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import type { CustomerAccountsEntity } from "../../domain/entities/CustomerAccountsEntity";
import type { UpdateCustomerAccountRequest } from "../../domain/interfaces/ICustomerAccountsRepository";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { qk } from "@core/common/query-keys";

/**
 * React hook/ViewModel orchestrating state and data flows for customer accounts view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useCustomerAccountsViewModel() {
  const { customerAccountsRepository } = identityContainer;
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { success, error: toastError } = useEnhancedToast();

  const queryKey = [...qk.customerAccounts.all];

  // ============ Core CRUD ViewModel ============
  // No create (customer accounts self-register). Update + Delete only.
  const vm = useCrudViewModel<CustomerAccountsEntity, never, UpdateCustomerAccountRequest>(
    queryKey,
    {
      getAll: async (params) => {
        const res = await customerAccountsRepository.getAll({
          page: params.page,
          pageSize: params.pageSize,
          search: params.search,
          sortBy: params.sortBy,
          sortDirection: params.sortDirection,
        });
        return {
          items: res.items || [],
          pagination: {
            itemsCount: res.totalCount,
            pageSize: params.pageSize,
            page: params.page,
            pagesCount: Math.ceil((res.totalCount || 0) / params.pageSize),
          },
        };
      },
      update: async (id, data) => {
        await customerAccountsRepository.update(id, data);
        // No manual success() here on purpose -- deferSuccessEffects (below) holds
        // the toast until GenericCrudView confirms the custom-field save (if any)
        // also succeeded; firing it here unconditionally would defeat that.
        return {} as CustomerAccountsEntity;
      },
      delete: async (id) => {
        await customerAccountsRepository.delete(id);
        success({
          title: t("customerAccounts.deleted"),
          description: t("customerAccounts.deletedDesc"),
        });
      },
    },
    { deferSuccessEffects: true },
  );

  // ============ Toggle Active Status ============
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      customerAccountsRepository.setActive(id, isActive),
    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: qk.customerAccounts.all });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (old: unknown) => {
        if (!old || typeof old !== "object") return old;
        const data = old as { items?: Array<{ id: string; isActive: boolean }> };
        if (!data.items) return old;
        return { ...data, items: data.items.map((u) => (u.id === id ? { ...u, isActive } : u)) };
      });
      return { previous };
    },
    onError: (err: Error, __, context?: { previous: unknown }) => {
      if (context?.previous !== undefined) queryClient.setQueryData(queryKey, context.previous);
      toastError({ title: t("common.error"), description: err.message });
    },
    onSuccess: (_, { isActive }) => {
      success({
        title: isActive ? t("customerAccounts.activated") : t("customerAccounts.deactivated"),
        description: isActive
          ? t("customerAccounts.activatedDesc")
          : t("customerAccounts.deactivatedDesc"),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: qk.customerAccounts.all });
    },
  });

  // ============ Unlock Account ============
  const unlockMutation = useMutation({
    mutationFn: (id: string) => customerAccountsRepository.unlock(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.customerAccounts.all });
      success({
        title: t("customerAccounts.unlocked"),
        description: t("customerAccounts.unlockedDesc"),
      });
    },
    onError: (err: Error) => {
      toastError({ title: t("common.error"), description: err.message });
    },
  });

  // ============ Bulk Operations ============
  const bulkActivateMutation = useMutation({
    mutationFn: (ids: string[]) => customerAccountsRepository.bulkActivate(ids),
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: qk.customerAccounts.all });
      success({
        title: t("customerAccounts.bulkActivated"),
        description: `${count} ${t("customerAccounts.customerAccountsActivated")}.`,
      });
    },
    onError: (err: Error) => {
      toastError({ title: t("common.error"), description: err.message });
    },
  });

  const bulkDeactivateMutation = useMutation({
    mutationFn: (ids: string[]) => customerAccountsRepository.bulkDeactivate(ids),
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: qk.customerAccounts.all });
      success({
        title: t("customerAccounts.bulkDeactivated"),
        description: `${count} ${t("customerAccounts.customerAccountsDeactivated")}.`,
      });
    },
    onError: (err: Error) => {
      toastError({ title: t("common.error"), description: err.message });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => customerAccountsRepository.bulkDelete(ids),
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: qk.customerAccounts.all });
      success({
        title: t("customerAccounts.bulkDeleted"),
        description: `${count} ${t("customerAccounts.customerAccountsDeleted")}.`,
      });
    },
    onError: (err: Error) => {
      toastError({ title: t("common.error"), description: err.message });
    },
  });

  // ============ Handler Functions ============
  const handleToggleActive = useCallback(
    (id: string, isActive: boolean) => toggleActiveMutation.mutateAsync({ id, isActive }),
    [toggleActiveMutation],
  );

  const handleUnlock = useCallback(
    (id: string) => unlockMutation.mutateAsync(id),
    [unlockMutation],
  );

  const handleBulkActivate = useCallback(
    (ids: string[]) => bulkActivateMutation.mutate(ids),
    [bulkActivateMutation],
  );

  const handleBulkDeactivate = useCallback(
    (ids: string[]) => bulkDeactivateMutation.mutate(ids),
    [bulkDeactivateMutation],
  );

  const handleBulkDelete = useCallback(
    (ids: string[]) => bulkDeleteMutation.mutate(ids),
    [bulkDeleteMutation],
  );

  // ============ Config Base ============
  const getConfigBase = useCallback(
    (): Partial<CrudConfig<CustomerAccountsEntity>> => ({
      // No createFields — customer accounts self-register
      editFields: [
        {
          name: "firstName",
          label: t("customerAccounts.columns.firstName"),
          type: "text" as const,
          placeholder: t("customerAccounts.placeholders.firstName"),
        },
        {
          name: "lastName",
          label: t("customerAccounts.columns.lastName"),
          type: "text" as const,
          placeholder: t("customerAccounts.placeholders.lastName"),
        },
        {
          name: "middleName",
          label: t("customerAccounts.columns.middleName"),
          type: "text" as const,
          placeholder: t("customerAccounts.placeholders.middleName"),
        },
        {
          name: "country",
          label: t("customerAccounts.columns.country"),
          type: "text" as const,
          placeholder: t("customerAccounts.placeholders.country"),
        },
        {
          name: "government",
          label: t("customerAccounts.columns.government"),
          type: "text" as const,
          placeholder: t("customerAccounts.placeholders.government"),
        },
        {
          name: "city",
          label: t("customerAccounts.columns.city"),
          type: "text" as const,
          placeholder: t("customerAccounts.placeholders.city"),
        },
        {
          name: "notes",
          label: t("customerAccounts.columns.notes"),
          type: "textarea" as const,
          placeholder: t("customerAccounts.placeholders.notes"),
        },
        { name: "id", type: "hidden" as const, required: true },
      ],
      editInitialValues: (customerAccount: CustomerAccountsEntity) => ({
        id: customerAccount.id,
        firstName: customerAccount.firstName || "",
        lastName: customerAccount.lastName || "",
        middleName: customerAccount.middleName || "",
        country: customerAccount.country || "",
        government: customerAccount.government || "",
        city: customerAccount.city || "",
        notes: "",
      }),
      getItemDisplayName: (customerAccount: CustomerAccountsEntity) => customerAccount.displayName,
      enableBulkActions: true,
      deleteService: async (id: string) => {
        await customerAccountsRepository.delete(id);
      },
      permissions: {
        canUpdate: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_UPDATE,
        canDelete: SYSTEM_PERMISSIONS.CUSTOMER_ACCOUNTS_DELETE,
      },
    }),
    [t, customerAccountsRepository],
  );

  return {
    vm,
    getConfigBase,
    handleToggleActive,
    handleUnlock,
    handleBulkActivate,
    handleBulkDeactivate,
    handleBulkDelete,
    isTogglingActive: toggleActiveMutation.isPending,
    isUnlocking: unlockMutation.isPending,
    t,
  };
}
