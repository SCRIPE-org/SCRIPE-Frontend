/**
 * PersonProfile ViewModel
 *
 * Handles all state management for the PersonProfile list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { qk } from "@core/common/query-keys";
import { getPartyKernelContainer } from "@modules/party-kernel/di";
import type { PersonProfile } from "../../domain/entities/PersonProfile";
import { useCallback } from "react";

/**
 * Documentation for module export
 */
export function usePersonProfileViewModel() {
  const { personProfileRepository, partyRepository } = getPartyKernelContainer();

  const vm = useCrudViewModel(
    [...qk.contacts.crud("person-profile")],
    {
      getAll: async (params) => {
        const res = await personProfileRepository.getAll({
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
        const id = await personProfileRepository.create(data as Record<string, unknown>);
        return { id } as unknown as PersonProfile;
      },
      update: async (id, data) => {
        await personProfileRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as PersonProfile;
      },
      delete: async (id) => {
        await personProfileRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  const lookupContacts = useCallback(
    async (query: string) => {
      const res = await partyRepository.lookupContacts({
        search: query,
        type: "Person",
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
