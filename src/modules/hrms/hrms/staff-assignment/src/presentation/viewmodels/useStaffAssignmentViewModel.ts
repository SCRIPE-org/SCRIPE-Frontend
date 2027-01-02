/**
 * StaffAssignment ViewModel
 *
 * Handles all state management for the StaffAssignment list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import type { FieldOption } from "@core/ui/forms/form-field-types";
import { getHrmsContainer } from "../../../../di";
import type { OptionItem } from "../../../../staff-member/src/domain/interfaces/IStaffMemberService";
import type { StaffAssignment } from "../../domain/entities/StaffAssignment";

export function formatOrgUnitOptionLabel(
  item: OptionItem,
  kind: "branch" | "department",
  language: string,
  tagLabel: string,
): string {
  const localizedName =
    language === "ar"
      ? item.nameAr || item.name || item.nameEn || item.code || item.id
      : item.nameEn || item.name || item.nameAr || item.code || item.id;
  const codePrefix = kind === "department" && item.code ? `[${item.code}] ` : "";
  return `${tagLabel}: ${codePrefix}${localizedName}`;
}

export function resolveSafeOrgUnitLabel(
  id: string,
  labelMap: Map<string, string>,
  fallbackLabel: string,
): string {
  if (!id) return "—";
  return labelMap.get(id) ?? fallbackLabel;
}

/**
 * Documentation for module export
 */
export function useStaffAssignmentViewModel() {
  const { t, language } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const { staffAssignmentRepository, staffMemberRepository } = getHrmsContainer();

  const orgUnitsQuery = useQuery({
    queryKey: ["hrms", "staffAssignment", "orgUnits", tenantScope],
    staleTime: 60_000,
    queryFn: async () => {
      const [branches, departments] = await Promise.all([
        staffMemberRepository.getBranchOptions().catch(() => [] as OptionItem[]),
        staffMemberRepository.getDepartmentOptions(undefined, true).catch(() => [] as OptionItem[]),
      ]);
      return { branches, departments };
    },
  });

  const branchTag = t("staffAssignment.unitLabels.branchTag");
  const departmentTag = t("staffAssignment.unitLabels.departmentTag");
  const unknownUnitLabel = t("staffAssignment.unitLabels.unknownUnit");

  const orgUnitOptions = useMemo<FieldOption[]>(() => {
    const branches = orgUnitsQuery.data?.branches ?? [];
    const departments = orgUnitsQuery.data?.departments ?? [];
    return [
      ...branches.map((b) => ({
        value: b.id,
        label: formatOrgUnitOptionLabel(b, "branch", language, branchTag),
        uniqueKey: b.code || b.id,
      })),
      ...departments.map((d) => ({
        value: d.id,
        label: formatOrgUnitOptionLabel(d, "department", language, departmentTag),
        uniqueKey: d.code || d.id,
      })),
    ];
  }, [orgUnitsQuery.data, language, branchTag, departmentTag]);

  const orgUnitLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const opt of orgUnitOptions) {
      map.set(opt.value, opt.label);
    }
    return map;
  }, [orgUnitOptions]);

  const formatOrgUnitLabel = useCallback(
    (id: string) => resolveSafeOrgUnitLabel(id, orgUnitLabelMap, unknownUnitLabel),
    [orgUnitLabelMap, unknownUnitLabel],
  );

  const searchOrgUnitOptions = useCallback(
    async (query: string): Promise<FieldOption[]> => {
      const trimmed = query.trim().toLowerCase();
      if (!trimmed) return orgUnitOptions;
      return orgUnitOptions.filter(
        (opt) =>
          opt.label.toLowerCase().includes(trimmed) ||
          (opt.uniqueKey && opt.uniqueKey.toLowerCase().includes(trimmed)),
      );
    },
    [orgUnitOptions],
  );

  const vm = useCrudViewModel(
    ["staffAssignment", tenantScope],
    {
      getAll: async (params) => {
        const res = await staffAssignmentRepository.getAll({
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
        const id = await staffAssignmentRepository.create(data as Record<string, unknown>);
        return { id } as unknown as StaffAssignment;
      },
      update: async (id, data) => {
        await staffAssignmentRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as StaffAssignment;
      },
      delete: async (id) => {
        await staffAssignmentRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  return { vm, orgUnitOptions, searchOrgUnitOptions, formatOrgUnitLabel };
}
