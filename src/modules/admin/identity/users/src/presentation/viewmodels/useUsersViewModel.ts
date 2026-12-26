/**
 * @file useUsersViewModel.ts
 * @description State management and CRUD orchestration for the Administrator view.
 * Utilizes useCrudViewModel for standard operations, and delegates forms and mutations
 * to useUserFieldsConfig and useUserOperations respectively to keep code clean and modular.
 */

"use client";

import { useCallback, useMemo, useRef } from "react";
import { identityContainer } from "@modules/identity/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import type { User } from "../../domain/entities/User";
import type { CreateUserRequest, UpdateUserRequest } from "../../domain/entities/UserRequests";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { qk } from "@core/common/query-keys";
import { useUserFieldsConfig } from "./useUserFieldsConfig";
import { useUserOperations } from "./useUserOperations";

/**
 * Hook options for the Users ViewModel.
 */
interface UsersViewModelOptions {
  /** Optional tenant ID to filter admins for a specific tenant */
  tenantId?: string;
  /** If true, uses /users/current-tenant endpoint */
  useMyTenant?: boolean;
}

/**
 * Custom React hook for the Users ViewModel.
 * Orchestrates querying, creation, updating, deletion, impersonation,
 * and permission assignment for administrators in system and tenant-scoped contexts.
 *
 * @param options Configuration options specifying tenant filters or scope.
 * @returns State properties, mutation handles, and dialog configurations.
 */
export function useUsersViewModel(options: UsersViewModelOptions = {}) {
  const { tenantId: propTenantId, useMyTenant } = options;
  const contextTenantId = useCurrentTenantId();

  // Priority: propTenantId -> useMyTenant (undefined triggers current-tenant) -> contextTenantId
  const rawTenantId = propTenantId ?? (useMyTenant ? undefined : contextTenantId);
  const tenantId = rawTenantId ?? undefined;

  const { userRepository } = identityContainer;
  const { t } = useI18n();
  const { success: toastSuccess, info: toastInfo } = useEnhancedToast();
  const lastCreatedFeedbackRef = useRef<{ email?: string } | null>(null);

  const queryKey: string[] = useMemo(() => {
    return tenantId
      ? [...qk.users.active(tenantId)]
      : useMyTenant
        ? [...qk.users.all, "currentTenant"]
        : [...qk.users.all];
  }, [tenantId, useMyTenant]);

  // deferSuccessEffects holds toast/close until GenericCrudView finishes custom-field save (W0-1)
  const baseVm = useCrudViewModel<User, CreateUserRequest, UpdateUserRequest>(
    queryKey,
    {
      getAll: async (params) => {
        const listParams = {
          page: params.page,
          pageSize: params.pageSize,
          search: params.search,
          sortBy: params.sortBy,
          sortDirection: params.sortDirection,
        };
        const res = tenantId
          ? await userRepository.getByTenantId(tenantId, listParams)
          : useMyTenant
            ? await userRepository.getCurrentTenantUsers(listParams)
            : await userRepository.getAll(listParams);
        return {
          items: res.items || [],
          pagination: {
            itemsCount: res.totalCount,
            pageSize: params.pageSize,
            page: params.page,
            pagesCount: res.totalPages,
          },
        };
      },
      create: async (data) => {
        try {
          const id = tenantId
            ? await userRepository.create({ ...data, tenantId })
            : useMyTenant
              ? await userRepository.createInCurrentTenant(data)
              : await userRepository.create(data);
          lastCreatedFeedbackRef.current = {
            email: data.email?.trim() || undefined,
          };
          return { id } as unknown as User;
        } catch (err) {
          if (isSudoCancelledError(err)) {
            toastInfo?.({
              title: t("profile.sudo.cancelledTitle"),
              description: t("profile.sudo.cancelledDescription"),
            });
          }
          throw err;
        }
      },
      update: async (id, data) => {
        try {
          await userRepository.update(id, data);
          return { id } as unknown as User;
        } catch (err) {
          if (isSudoCancelledError(err)) {
            toastInfo?.({
              title: t("profile.sudo.cancelledTitle"),
              description: t("profile.sudo.cancelledDescription"),
            });
          }
          throw err;
        }
      },
      delete: async (id) => {
        try {
          await userRepository.delete(id);
          // useCrudViewModel/useGenericMutations handles the single localized delete toast.
        } catch (err) {
          if (isSudoCancelledError(err)) {
            toastInfo?.({
              title: t("profile.sudo.cancelledTitle"),
              description: t("profile.sudo.cancelledDescription"),
            });
          }
          throw err;
        }
      },
    },
    { deferSuccessEffects: true },
  );

  const confirmCreateSuccess = useCallback(() => {
    baseVm.setIsCreateModalOpen(false);
    const feedback = lastCreatedFeedbackRef.current;
    lastCreatedFeedbackRef.current = null;
    toastSuccess({
      title: t("admin.created"),
      description: feedback?.email
        ? t("admin.createdSetupEmailSentDesc", { email: feedback.email })
        : t("admin.createdDesc"),
    });
  }, [baseVm, toastSuccess, t]);

  const vm = useMemo(
    () => ({
      ...baseVm,
      confirmCreateSuccess,
    }),
    [baseVm, confirmCreateSuccess],
  );

  // ============ User Operations & Custom Mutations ============
  const operations = useUserOperations({
    tenantId,
    contextTenantId: contextTenantId ?? undefined,
    useMyTenant,
    queryKey,
    refreshItems: vm.refreshItems,
  });

  // ============ Config Fields & Values ============
  const fieldsConfig = useUserFieldsConfig(
    t,
    operations.handleRoleSearch,
    operations.handleGroupSearch,
  );

  // ============ Config Base ============
  const getConfigBase = useCallback(
    (): Partial<CrudConfig<User>> => ({
      createFields: fieldsConfig.createFields,
      editFields: fieldsConfig.editFields,
      createInitialValues: fieldsConfig.createInitialValues,
      editInitialValues: fieldsConfig.editInitialValues,
      getItemDisplayName: (admin: User) =>
        admin.displayName || admin.username || admin.email || "",
      enableBulkActions: false,
      deleteService: async (id: string) => {
        await userRepository.delete(id);
      },
      permissions: {
        canCreate: SYSTEM_PERMISSIONS.USERS_CREATE,
        canUpdate: SYSTEM_PERMISSIONS.USERS_UPDATE,
        canDelete: SYSTEM_PERMISSIONS.USERS_DELETE,
      },
    }),
    [fieldsConfig, userRepository],
  );

  return {
    vm,
    getConfigBase,
    ...operations,
  };
}
