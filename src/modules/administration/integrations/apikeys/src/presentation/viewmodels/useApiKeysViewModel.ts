/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * API Keys List ViewModel
 *
 * Orchestrates state, mutations, and actions for API Key management.
 * Uses useCrudViewModel for list fetching and revocation.
 */
"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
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

  // submitCrudCreate owns the custom-field PUT. A failed PUT leaves this form open
  // after the POST succeeded. Keep only the ID and the normalized, non-secret inputs.
  const { owner, current } = issuance;
  const [form, setForm] = useState(0);
  const activeForm = useRef(form);
  const receipt = useRef<{ id: string; request: CreateApiKeyRequest } | null>(null);
  const retrying = useRef(false);
  const { setIsCreateModalOpen: setCreateOpen } = vm;
  // Authority can change without changing the query scope key. Discard the
  // original form along with its receipt so a retry cannot become a new POST.
  useLayoutEffect(() => {
    receipt.current = null;
    setCreateOpen(false);
  }, [owner, setCreateOpen]);

  function endForm() {
    receipt.current = null;
    activeForm.current += 1;
    setForm(activeForm.current);
  }

  function confirmCreateSuccess() {
    if (!current() || activeForm.current !== form) return;
    endForm();
    vm.confirmCreateSuccess();
  }

  function setIsCreateModalOpen(open: boolean) {
    if (!current() || activeForm.current !== form || open === vm.isCreateModalOpen) return;
    // Ignore Escape and outside focus during the POST and the one-time reveal.
    if (issuance.isLocked()) return;
    if (!open) issuance.acknowledge();
    endForm();
    setCreateOpen(open);
  }

  function optionalInteger(value: unknown) {
    if (value == null || (typeof value === "string" && !value.trim())) return null;
    if (
      (typeof value !== "number" && typeof value !== "string") ||
      !Number.isInteger(Number(value))
    ) {
      throw new Error(t("apikeys.invalidInteger"));
    }
    return Number(value);
  }

  async function createItem(data: Record<string, unknown>) {
    const cancelled = new Error();
    cancelled.name = "AbortError";
    if (
      !vm.isCreateModalOpen ||
      !current() ||
      activeForm.current !== form ||
      issuance.isLocked() ||
      retrying.current
    )
      throw cancelled;

    const scopes = Array.isArray(data.scopes) ? data.scopes.join(",") : data.scopes;
    if (typeof data.name !== "string" || typeof scopes !== "string") {
      throw new Error(t("apikeys.createRejected"));
    }
    const request: CreateApiKeyRequest = {
      name: data.name,
      expiryDays: optionalInteger(data.expiryDays),
      scopes,
      rateLimitPerMinute: optionalInteger(data.rateLimitPerMinute),
      monthlyQuota: optionalInteger(data.monthlyQuota),
      description: typeof data.description === "string" ? data.description : "",
      ipWhitelist:
        typeof data.ipWhitelist === "string" && data.ipWhitelist ? data.ipWhitelist : undefined,
    };

    const issued = receipt.current;
    if (issued) {
      if (
        Object.entries(request).some(
          ([field, value]) => issued.request[field as keyof CreateApiKeyRequest] !== value,
        )
      ) {
        throw new Error(t("apikeys.keyAlreadyIssued"));
      }
      // GenericForm disables Save while awaiting the PUT. Fence same-turn submissions too.
      retrying.current = true;
      queueMicrotask(() => {
        retrying.current = false;
      });
      return { id: issued.id };
    }

    const created = await issuance.issue(() => apiKeyRepository.create(request));
    if (!created || !current() || activeForm.current !== form) throw cancelled;
    if ("message" in created) throw new Error(created.message);
    receipt.current = { id: created.id, request };
    return created;
  }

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
          placeholder: t("apikeys.rateLimitExample"),
          required: false,
        },
        {
          name: "monthlyQuota",
          label: t("apikeys.settings.quota"),
          type: "number" as const,
          placeholder: t("apikeys.quotaExample"),
          required: false,
        },
        {
          name: "ipWhitelist",
          label: t("apikeys.settings.whitelist"),
          type: "text" as const,
          placeholder: t("apikeys.whitelistExample"),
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
    vm: {
      ...vm,
      createItem,
      confirmCreateSuccess,
      setIsCreateModalOpen,
      isCreating: issuance.pending,
    },
    getConfigBase,
    generatedKey: issuance.secret,
    clearGeneratedKey: issuance.clear,
    t,
  };
}
