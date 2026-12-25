/**
 * MergeCandidate ViewModel
 *
 * Handles all state management for the MergeCandidate list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { qk } from "@core/common/query-keys";
import { getPartyKernelContainer } from "@modules/party-kernel/di";
import type { MergeCandidate } from "../../domain/entities/MergeCandidate";
import { useCallback } from "react";

/**
 * Documentation for module export
 */
export function useMergeCandidateViewModel() {
  const { mergeCandidateRepository, partyRepository } = getPartyKernelContainer();

  const vm = useCrudViewModel(
    [...qk.contacts.crud("merge-candidate")],
    {
      getAll: async (params) => {
        const res = await mergeCandidateRepository.getAll({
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
        const id = await mergeCandidateRepository.create(data as Record<string, unknown>);
        return { id } as unknown as MergeCandidate;
      },
      update: async (id, data) => {
        await mergeCandidateRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as MergeCandidate;
      },
      delete: async (id) => {
        await mergeCandidateRepository.delete(id);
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
