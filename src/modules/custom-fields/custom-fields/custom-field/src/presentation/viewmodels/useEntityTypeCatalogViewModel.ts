/**
 * Entity Types registry ViewModel — Wave 5 row 5.5
 *
 * Backs the read-only `/custom-fields/entity-types` page. Owns the
 * entity-types query and the per-key comparison between the backend's
 * `hasFrontendScreen` claim and this repo's own `entityScreenManifest`, so
 * the view stays a pure rendering of already-decided rows.
 *
 * Shares the exact query key `["customFields", "entityTypes"]` with
 * `useCustomFieldViewModel` on purpose: both read the same immutable
 * process-lifetime registry, and an admin arriving here from the definitions
 * screen should hit the warm cache rather than refetch. The 1-hour staleTime
 * is copied from there for the same reason.
 */
"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { useI18n } from "@core/providers/i18n-provider";
import { getCustomFieldsContainer } from "../../../../di";
import type { EntityTypeInfo } from "../../domain/entities/CustomField";
import { hasFrontendScreenInThisRepo } from "../registries/entityScreenManifest";

/**
 * How one entity type's two claims line up.
 *
 * `aligned` covers BOTH agreements (screen/screen and none/none) — the page
 * shows the two claims in their own columns, so this value only has to say
 * whether they disagree and which way.
 *
 * Declared as a const array rather than a bare union so it can be iterated:
 * `entityTypeCatalog.locale.test.ts` asserts one `agreement.*` string per
 * member in both locales, the same enum-driven completeness gate this module
 * already uses for the value-type and validator-kind catalogs.
 */
export const ENTITY_TYPE_SCREEN_AGREEMENTS = [
  "aligned",
  "backendClaimsScreenOnly",
  "frontendScreenOnly",
] as const;

/**
 * Documentation for ENTITY_TYPE_SCREEN_AGREEMENTS)[number]
 */
export type EntityTypeScreenAgreement = (typeof ENTITY_TYPE_SCREEN_AGREEMENTS)[number];

/**
 * Documentation for module export
 */
export interface EntityTypeCatalogRow {
  entityType: EntityTypeInfo;
  /** The backend registry's own `HasFrontendScreen` for this key. */
  backendClaimsScreen: boolean;
  /** Whether `entityScreenManifest.ts` lists this key. */
  frontendHasScreen: boolean;
  agreement: EntityTypeScreenAgreement;
}

/**
 * Documentation for module export
 */
export interface EntityTypeCatalogStats {
  total: number;
  withScreen: number;
  drift: number;
}

/**
 * Documentation for module export
 */
export function useEntityTypeCatalogViewModel() {
  const { customFieldRepository } = getCustomFieldsContainer();
  const { language } = useI18n();
  const { tenantScope, isScopeReady } = useModuleQueryScope();
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
  }, []);

  const {
    data: entityTypes = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: sortBy
      ? ["customFields", "entityTypes", tenantScope, sortBy, sortDirection]
      : ["customFields", "entityTypes", tenantScope],
    queryFn: () =>
      customFieldRepository.getEntityTypes(sortBy ? { sortBy, sortDirection } : undefined),
    enabled: isScopeReady,
    staleTime: 1000 * 60 * 60,
  });

  const baseRows = useMemo<EntityTypeCatalogRow[]>(
    () =>
      entityTypes.map((entityType) => {
        // `?? true` matches CustomFieldListView's identical fallback: a
        // response from an older backend omits the field entirely, and
        // treating that as "screenless" would mislabel every entity type at
        // once. Pre-feature behaviour was "everything has a screen", so that
        // is the honest default — and it makes the absent-field case read as
        // agreement rather than as 55 fabricated drift rows.
        const backendClaimsScreen = entityType.hasFrontendScreen ?? true;
        const frontendHasScreen = hasFrontendScreenInThisRepo(entityType.key);
        return {
          entityType,
          backendClaimsScreen,
          frontendHasScreen,
          agreement:
            backendClaimsScreen === frontendHasScreen
              ? "aligned"
              : backendClaimsScreen
                ? "backendClaimsScreenOnly"
                : "frontendScreenOnly",
        };
      }),
    [entityTypes],
  );

  const rows = useMemo<EntityTypeCatalogRow[]>(() => {
    if (!sortBy) return baseRows;
    const factor = sortDirection === "asc" ? 1 : -1;
    return [...baseRows].sort((a, b) => {
      switch (sortBy) {
        case "entityType": {
          const aName = language === "ar" ? a.entityType.displayNameAr : a.entityType.displayNameEn;
          const bName = language === "ar" ? b.entityType.displayNameAr : b.entityType.displayNameEn;
          return aName.localeCompare(bName) * factor;
        }
        case "key":
          return a.entityType.key.localeCompare(b.entityType.key) * factor;
        case "owningModule":
          return a.entityType.owningModule.localeCompare(b.entityType.owningModule) * factor;
        case "backendScreen":
          return (Number(a.backendClaimsScreen) - Number(b.backendClaimsScreen)) * factor;
        case "frontendScreen":
          return (Number(a.frontendHasScreen) - Number(b.frontendHasScreen)) * factor;
        case "status":
          return a.agreement.localeCompare(b.agreement) * factor;
        default:
          return 0;
      }
    });
  }, [baseRows, language, sortBy, sortDirection]);

  const stats = useMemo<EntityTypeCatalogStats>(
    () => ({
      total: rows.length,
      withScreen: rows.filter((row) => row.backendClaimsScreen).length,
      drift: rows.filter((row) => row.agreement !== "aligned").length,
    }),
    [rows],
  );

  return {
    rows,
    stats,
    isLoading,
    isError,
    refetch,
    sortBy,
    sortDirection,
    handleSortChange,
  };
}
