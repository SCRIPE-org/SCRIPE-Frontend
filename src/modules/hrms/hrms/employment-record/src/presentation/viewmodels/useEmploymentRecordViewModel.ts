/**
 * EmploymentRecord ViewModel
 *
 * Handles all state management for the EmploymentRecord list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { getHrmsContainer } from "../../../../di";
import type { EmploymentRecord } from "../../domain/entities/EmploymentRecord";

/**
 * Documentation for module export
 */
export function useEmploymentRecordViewModel() {
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const { employmentRecordRepository, staffMemberRepository } = getHrmsContainer();

  const staffOptionsQuery = useQuery({
    queryKey: ["hrms", tenantScope, "employmentRecord", "staffOptions"],
    queryFn: async () => {
      const res = await staffMemberRepository.getAll({
        page: 1,
        pageSize: 100,
      });
      return (res.items || []).map((staff) => ({
        value: staff.id,
        label: staff.employeeCode
          ? `${staff.employeeCode} — ${staff.displayName}`
          : staff.displayName,
        isActive: staff.isActive,
      }));
    },
    staleTime: 60 * 1000,
  });

  const allStaffOptions = staffOptionsQuery.data ?? [];
  const activeStaffOptions = allStaffOptions.filter((opt) => opt.isActive);

  const vm = useCrudViewModel(
    ["employmentRecord", tenantScope],
    {
      getAll: async (params) => {
        const res = await employmentRecordRepository.getAll({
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
        const id = await employmentRecordRepository.create(data as Record<string, unknown>);
        return { id } as unknown as EmploymentRecord;
      },
      update: async (id, data) => {
        await employmentRecordRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as EmploymentRecord;
      },
      delete: async (id) => {
        await employmentRecordRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  return {
    vm,
    staffOptions: allStaffOptions,
    activeStaffOptions,
  };
}
