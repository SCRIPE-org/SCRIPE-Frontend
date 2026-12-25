/**
 * OrganizationProfile ViewModel
 *
 * Handles all state management for the OrganizationProfile list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { qk } from "@core/common/query-keys";
import { getPartyKernelContainer } from "@modules/party-kernel/di";
import type { OrganizationProfile } from "../../domain/entities/OrganizationProfile";
import { useCallback } from "react";

/**
 * Documentation for module export
 */
export function useOrganizationProfileViewModel() {
  const { organizationProfileRepository, partyRepository } = getPartyKernelContainer();

  const vm = useCrudViewModel(
    [...qk.contacts.crud("organization-profile")],
    {
      getAll: async (params) => {
        const res = await organizationProfileRepository.getAll({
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
        const id = await organizationProfileRepository.create(data as Record<string, unknown>);
        return { id } as unknown as OrganizationProfile;
      },
      update: async (id, data) => {
        await organizationProfileRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as OrganizationProfile;
      },
      delete: async (id) => {
        await organizationProfileRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  const lookupOrganizations = useCallback(
    async (query: string) => {
      const res = await partyRepository.lookupContacts({
        search: query,
        type: "Organization",
        pageSize: 20,
      });
      return (res.items || []).map((o) => ({
        value: o.id,
        label: o.displayName || o.legalName || "—",
      }));
    },
    [partyRepository],
  );

  return { vm, lookupOrganizations };
}
