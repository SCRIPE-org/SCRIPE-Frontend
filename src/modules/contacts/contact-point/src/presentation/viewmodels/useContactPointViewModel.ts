/**
 * ContactPoint ViewModel
 *
 * Handles all state management for the ContactPoint list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { qk } from "@core/common/query-keys";
import { getPartyKernelContainer } from "@modules/party-kernel/di";
import type { ContactPoint } from "../../domain/entities/ContactPoint";
import { useCallback } from "react";

/**
 * Documentation for module export
 */
export function useContactPointViewModel() {
  const { contactPointRepository, partyRepository } = getPartyKernelContainer();

  const vm = useCrudViewModel(
    [...qk.contacts.crud("contact-point")],
    {
      getAll: async (params) => {
        const res = await contactPointRepository.getAll({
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
        const id = await contactPointRepository.create(data as Record<string, unknown>);
        return { id } as unknown as ContactPoint;
      },
      update: async (id, data) => {
        await contactPointRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as ContactPoint;
      },
      delete: async (id) => {
        await contactPointRepository.delete(id);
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
