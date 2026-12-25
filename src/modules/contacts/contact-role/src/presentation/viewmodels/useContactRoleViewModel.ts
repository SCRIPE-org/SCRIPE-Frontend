/**
 * ContactRole ViewModel
 *
 * Handles all state management for the ContactRole list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { qk } from "@core/common/query-keys";
import { getPartyKernelContainer } from "@modules/party-kernel/di";
import type { ContactRole } from "../../domain/entities/ContactRole";
import { useCallback } from "react";

/**
 * Documentation for module export
 */
export function useContactRoleViewModel() {
  const { contactRoleRepository, partyRepository } = getPartyKernelContainer();

  const vm = useCrudViewModel(
    [...qk.contacts.crud("contact-role")],
    {
      getAll: async (params) => {
        const res = await contactRoleRepository.getAll({
          page: params.page,
          pageSize: params.pageSize,
          search: params.search,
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
        const id = await contactRoleRepository.create(data as Record<string, unknown>);
        return { id } as unknown as ContactRole;
      },
      update: async (id, data) => {
        await contactRoleRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as ContactRole;
      },
      delete: async (id) => {
        await contactRoleRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  const lookupContacts = useCallback(
    async (query: string) => {
      const res = await partyRepository.lookupContacts({
        search: query,
        type: "all",
        pageSize: 20,
      });
      return (res.items || []).map((p) => ({
        value: p.id,
        label: p.displayName || p.fullName || "—",
      }));
    },
    [partyRepository],
  );

  return { vm, lookupContacts };
}
