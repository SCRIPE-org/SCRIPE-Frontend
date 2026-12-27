/**
 * StaffMember ViewModel
 *
 * Handles all state management for the StaffMember list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsContainer } from "../../../../di";
import type { StaffMember } from "../../domain/entities/StaffMember";
import type { FieldOption } from "@core/ui/forms/generic-form";

/**
 * Documentation for module export
 */
export function useStaffMemberViewModel() {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const { staffMemberRepository } = getHrmsContainer();

  const vm = useCrudViewModel(
    ["staffMember", tenantScope],
    {
      getAll: async (params) => {
        const res = await staffMemberRepository.getAll({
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
            pagesCount: res.totalPages,
          },
        };
      },
      create: async (data) => {
        const id = await staffMemberRepository.create(data as Record<string, unknown>);
        return { id } as unknown as StaffMember;
      },
      update: async (id, data) => {
        await staffMemberRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as StaffMember;
      },
      delete: async (id) => {
        await staffMemberRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  // The server verifies the opaque ID belongs to exactly one account family in this tenant.
  const searchIdentityAccounts = async (query: string): Promise<FieldOption[]> => {
    const results = await staffMemberRepository.searchIdentityAccounts(query);
    return results.map((account) => {
      const family = account.kind === "customer_account"
        ? t("staffMember.accountFamily.customerAccount")
        : t("staffMember.accountFamily.user");
      const identity = account.email ? `${account.name} (${account.email})` : account.name;
      return { value: account.id, label: `${identity} · ${family}` };
    });
  };

  return { vm, searchIdentityAccounts };
}
