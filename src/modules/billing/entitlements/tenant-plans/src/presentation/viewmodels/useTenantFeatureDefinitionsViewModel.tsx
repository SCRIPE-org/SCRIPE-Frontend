/**
 * TenantFeatureDefinitions ViewModel — Feature Catalog CRUD
 *
 * Uses GenericCrudView pattern via useCrudViewModel for the
 * TenantFeatureDefinition catalog. Mirrors the platform-level
 * Features CRUD viewmodel.
 */
"use client";

import { useMemo } from "react";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { entitlementsContainer } from "@modules/entitlements/di";
import type { TenantFeatureDefinition } from "../../domain/entities/TenantPlan";
import type {
  CreateFeatureDefinitionRequest,
  UpdateFeatureDefinitionRequest,
} from "../../domain/entities/TenantPlanRequests";
import { useI18n } from "@core/providers/i18n-provider";
import type { CrudColumn } from "@core/crud/components/generic-crud-view";
import { CellIdentity, CellStatusDot, CellNumeric } from "@core/crud";
import { Badge } from "@core/ui/badge";
import { resolveBilingualLabel } from "@core/common/utils";

/**
 * React hook/ViewModel orchestrating state and data flows for tenant feature definitions view model.
 * Handles active states updates, form fields validations, and browser navigation controllers.
 */
export function useTenantFeatureDefinitionsViewModel() {
  const { tenantPlanRepository } = entitlementsContainer;
  const { t, language } = useI18n();

  // ── CRUD ViewModel ──
  const vm = useCrudViewModel<
    TenantFeatureDefinition,
    CreateFeatureDefinitionRequest,
    UpdateFeatureDefinitionRequest
  >(["entitlements", "tenant-feature-definitions"], {
    getAll: async (params) => {
      const result = await tenantPlanRepository.getFeatureDefinitions({
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 20,
        search: params.search,
      });
      return {
        items: result.items,
        pagination: {
          itemsCount: result.totalCount,
          pageSize: params.pageSize ?? 20,
          page: params.page ?? 1,
          pagesCount: result.totalPages,
        },
      };
    },
    create: async (data) => {
      const id = await tenantPlanRepository.createFeatureDefinition(data);
      return { id } as unknown as TenantFeatureDefinition;
    },
    update: async (id, data) => {
      await tenantPlanRepository.updateFeatureDefinition(id, data);
      return {} as TenantFeatureDefinition;
    },
    delete: async (id) => {
      await tenantPlanRepository.deleteFeatureDefinition(id);
    },
  });

  // ── Column definitions ──
  const columns: CrudColumn<TenantFeatureDefinition>[] = useMemo(() => {
    const valueTypeVariant: Record<string, "default" | "secondary" | "outline"> = {
      Boolean: "default",
      Numeric: "secondary",
      String: "outline",
    };

    return [
      {
        key: "sortOrder",
        label: t("common.serial"),
        priority: "detail",
        numeric: true,
        align: "end",
        sortable: true,
        render: (value: number) => <CellNumeric value={value} />,
      },
      {
        key: "key",
        label: t("entitlements.featureDefinitions.key"),
        priority: "core",
        sortable: true,
        render: (value: string) => <CellIdentity primary={value} />,
      },
      {
        key: "displayName",
        label: t("entitlements.featureDefinitions.displayName"),
        priority: "core",
        render: (_v: unknown, item: TenantFeatureDefinition) =>
          resolveBilingualLabel(item.displayNameEn, item.displayNameAr, language),
      },
      {
        key: "valueType",
        label: t("entitlements.featureDefinitions.valueType"),
        priority: "secondary",
        groupable: true,
        render: (value: string) => (
          <Badge variant={valueTypeVariant[value] ?? "outline"}>
            {t(`entitlements.featureDefinitions.type${value}`)}
          </Badge>
        ),
      },
      {
        key: "category",
        label: t("entitlements.featureDefinitions.category"),
        priority: "secondary",
        groupable: true,
        sortable: true,
      },
      {
        key: "defaultValue",
        label: t("entitlements.featureDefinitions.defaultValue"),
        priority: "detail",
      },
      {
        key: "planUsageCount",
        label: t("entitlements.featureDefinitions.usageCount"),
        priority: "secondary",
        numeric: true,
        align: "end",
        render: (value: number) => <CellNumeric value={value ?? 0} />,
      },
      {
        key: "isActive",
        label: t("common.active"),
        priority: "core",
        render: (_v: unknown, item: TenantFeatureDefinition) => (
          <CellStatusDot
            tone={item.isActive ? "success" : "neutral"}
            label={item.isActive ? t("common.active") : t("common.inactive")}
          />
        ),
      },
    ];
  }, [t, language]);

  return {
    vm,
    columns,
    t,
  };
}
