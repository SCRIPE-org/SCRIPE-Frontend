/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * API Keys List ViewModel
 *
 * Orchestrates state, mutations, and actions for API Key management.
 * Uses useCrudViewModel for list fetching and revocation.
 */
"use client";

import { useCallback } from "react";
import { usePermission } from "@core/hooks/use-permission";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { useApiKeyIssuance } from "./useApiKeyIssuance";
import { integrationsContainer } from "@modules/integrations/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermissionCatalog } from "@core/hooks/use-permission-catalog";
import { resolveBilingualLabel } from "@core/common/utils";
import type { ApiKey, CreateApiKeyRequest } from "../../domain/entities/ApiKey";

// Query keys for caching
/**
 * Documentation for module export
 */
export const apiKeyKeys = {
  all: ["apikeys"] as const,
  list: (filters: Record<string, unknown>) => ["apikeys", "list", filters] as const,
};

/**
 * Documentation for module export
 */
export function useApiKeysViewModel() {
  const { apiKeyRepository } = integrationsContainer;
  const { t, language } = useI18n();
  const { success, error: toastError } = useEnhancedToast();

  // Query permissions based on active tenant scope via core catalog hook
  const { data: permissions = [] } = usePermissionCatalog();

  const canCreate = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_CREATE);
  const issuance = useApiKeyIssuance(canCreate);

  // The generic mutation cache must never retain issuance responses or transport errors.
  async function createItem(data: CreateApiKeyRequest) {
    const request: CreateApiKeyRequest = {
      ...data,
      scopes: Array.isArray(data.scopes) ? data.scopes.join(",") : data.scopes,
      rateLimitPerMinute: data.rateLimitPerMinute ? Number(data.rateLimitPerMinute) : null,
      monthlyQuota: data.monthlyQuota ? Number(data.monthlyQuota) : null,
      description: data.description || "",
      ipWhitelist: data.ipWhitelist || undefined,
    };
    const created = await issuance.issue(() => apiKeyRepository.create(request));
    // Reject so GenericCrudView skips custom fields and the deferred success effect.
    if (!created) {
      // A stale or duplicate submission has no error to display in the current form.
      const cancelled = new Error();
      cancelled.name = "AbortError";
      throw cancelled;
    }
    if ("message" in created) throw new Error(created.message);
    return created;
  }

  // Core CRUD hook
  const vm = useCrudViewModel<ApiKey, any, any>(
    [...apiKeyKeys.all],
    {
      getAll: async (params) => {
        const res = await apiKeyRepository.getAll({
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
            pagesCount: Math.ceil(res.totalCount / params.pageSize),
          },
        };
      },
      update: async () => {
        return {} as ApiKey;
      },
      delete: async (id: string) => {
        try {
          await apiKeyRepository.revoke(id);
          success({
            title: t("apikeys.revoked"),
            description: t("apikeys.revokedDesc"),
          });
        } catch (err: any) {
          toastError({
            title: t("common.error"),
            description: err.message || "Failed to revoke API Key",
          });
          throw err;
        }
      },
    },
    { deferSuccessEffects: true },
  );

  // Configuration for GenericCrudView
  const getConfigBase = useCallback(
    (): Partial<CrudConfig<ApiKey>> => ({
      createFields: [
        {
          name: "name",
          label: t("apikeys.name"),
          type: "text" as const,
          placeholder: t("apikeys.namePlaceholder"),
          required: true,
        },
        {
          name: "scopes",
          label: t("apikeys.scopes"),
          type: "multi-select" as const,
          required: true,
          placeholder: t("apikeys.scopesPlaceholder"),
          searchPlaceholder: t("apikeys.scopesSearch"),
          searchType: "client" as const,
          description: t("apikeys.scopesDescription"),
          options: permissions.map((p) => ({
            label: `${resolveBilingualLabel(p.nameEn ?? p.displayNameEn ?? "", p.nameAr ?? p.displayNameAr ?? "", language) || p.code} (${p.code})`,
            value: p.code,
          })),
        },
        {
          name: "expiryDays",
          label: t("apikeys.expiration"),
          type: "select" as const,
          placeholder: t("apikeys.expirationPlaceholder"),
          required: false,
          options: [
            { label: t("apikeys.expirations.never"), value: "" },
            { label: t("apikeys.expirations.days30"), value: "30" },
            { label: t("apikeys.expirations.days90"), value: "90" },
            { label: t("apikeys.expirations.days365"), value: "365" },
          ],
        },
        {
          name: "description",
          label: t("apikeys.settings.desc"),
          type: "textarea" as const,
          placeholder: t("apikeys.settings.descPlaceholder"),
          required: false,
        },
        {
          name: "rateLimitPerMinute",
          label: t("apikeys.settings.rateLimit"),
          type: "number" as const,
          placeholder: "e.g. 100",
          required: false,
        },
        {
          name: "monthlyQuota",
          label: t("apikeys.settings.quota"),
          type: "number" as const,
          placeholder: "e.g. 50000 (leave blank for unlimited)",
          required: false,
        },
        {
          name: "ipWhitelist",
          label: t("apikeys.settings.whitelist"),
          type: "text" as const,
          placeholder: "e.g. 192.168.1.1, 10.0.0.0/24",
          required: false,
        },
      ],
      createInitialValues: {
        name: "",
        scopes: [],
        expiryDays: null,
        description: "",
        rateLimitPerMinute: null,
        monthlyQuota: null,
        ipWhitelist: "",
      },
      getItemDisplayName: (item: ApiKey) => item.name || item.prefix,
      deleteService: async (id: string) => {
        await apiKeyRepository.revoke(id);
      },
      permissions: {
        canCreate: "apikeys.create",
        canDelete: "apikeys.delete",
      },
    }),
    [t, language, apiKeyRepository, permissions],
  );

  return {
    vm: { ...vm, createItem, isCreating: issuance.pending },
    getConfigBase,
    generatedKey: issuance.secret,
    clearGeneratedKey: issuance.clear,
    t,
  };
}
