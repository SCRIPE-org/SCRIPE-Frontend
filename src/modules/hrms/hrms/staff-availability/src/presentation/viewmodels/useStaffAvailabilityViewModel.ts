/**
 * StaffAvailability ViewModel
 *
 * Handles all state management for the StaffAvailability list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { getHrmsContainer } from "../../../../di";
import type { StaffAvailability } from "../../domain/entities/StaffAvailability";

/**
 * Documentation for module export
 */
export function useStaffAvailabilityViewModel() {
  const tenantScope = useCurrentTenantId() ?? "platform";
  const { staffAvailabilityRepository } = getHrmsContainer();

  const vm = useCrudViewModel(
    ["staffAvailability", tenantScope],
    {
      getAll: async (params) => {
        const res = await staffAvailabilityRepository.getAll({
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
        const id = await staffAvailabilityRepository.create(data as Record<string, unknown>);
        return { id } as unknown as StaffAvailability;
      },
      update: async (id, data) => {
        await staffAvailabilityRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as StaffAvailability;
      },
      delete: async (id) => {
        await staffAvailabilityRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  return { vm };
}
