/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * API Keys List ViewModel
 *
 * Orchestrates state, mutations, and actions for API Key management.
 * Uses useCrudViewModel for list fetching. Revocation retains the record.
 */
"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import { usePermission } from "@core/hooks/use-permission";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import {
  isApiKeyLifecycleRestricted,
  useIsApiKeyFieldRestricted,
} from "./useApiKeyRestrictedFields";
import { apiKeyWriteFailure } from "./apiKeyWriteFailure";
import { useApiKeyIssuance } from "./useApiKeyIssuance";
import { integrationsContainer } from "@modules/integrations/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useApiKeyFeedbackTranslation } from "./useApiKeyFeedbackTranslation";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useApiKeyExpiryRefresh } from "./useApiKeyExpiryRefresh";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermissionCatalog } from "@core/hooks/use-permission-catalog";
import { resolveBilingualLabel } from "@core/common/utils";
import {
  indexApiKeyScopes,
  type ApiKey,
  type CreateApiKeyRequest,
} from "../../domain/entities/ApiKey";
import {
  isApiKeyEnvironment,
  isApiKeyIconColor,
  isApiKeyIconKey,
  isApiKeyUseCase,
  normalizeAllowedOrigins,
} from "../../domain/entities/ApiKeyMetadata";
import { apiKeyDashboardKeys } from "./useApiKeyDashboardSummary";
import { maxApiKeyDays, noExpiry, validApiKeyDays } from "./apiKeyExpiry";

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
export function useApiKeysViewModel(canView: boolean) {
  const { apiKeyRepository } = integrationsContainer;
  const { t, language } = useI18n();
  const feedback = useApiKeyFeedbackTranslation();
  const restricted = useIsApiKeyFieldRestricted();
  const hideName = restricted("name");
  const { success, error: toastError } = useEnhancedToast();

  const canCreate = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_CREATE);
  // Query permissions based on active tenant scope via core catalog hook
  const catalog = usePermissionCatalog({ enabled: canView || canCreate });
  const { data: permissions = [] } = catalog;

  const issuance = useApiKeyIssuance(canCreate);

  // Core CRUD hook
  const vm = useCrudViewModel<ApiKey, any, any>(
    [...apiKeyKeys.all],
    {
      getAll: async (params) => {
        const res = await apiKeyRepository.getAll({
          page: params.page,
          pageSize: params.pageSize,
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
    },
    { enabled: canView, deferSuccessEffects: true },
  );

  // A confirmed action can outlive the row, workspace or permission that opened it.
  const client = useQueryClient();
  const { epoch, tenantScope, tenantSegment, isScopeReady } = useModuleQueryScope({
    requireAuth: true,
  });

  // Drop cached list rows for this tenant scope as soon as view access is lost.
  useLayoutEffect(() => {
    if (canView || !isScopeReady) return;
    client.removeQueries({
      queryKey: [...apiKeyKeys.all, "__tenant", tenantSegment],
      predicate: ({ queryKey }) => {
        const scope = queryKey.indexOf("__scope");
        return scope === -1 || queryKey[scope + 1] === tenantScope;
      },
    });
  }, [canView, client, isScopeReady, tenantSegment, tenantScope]);

  const hideScopes = restricted("scopes");
  const hideStatus = isApiKeyLifecycleRestricted(restricted);
  const allowRevoke = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_DELETE);
  const canRevoke = canView && allowRevoke && !hideStatus;
  // The list API supports paging only. Never send search text or infer other pages' status.
  const filterScope = JSON.stringify([
    epoch,
    tenantSegment,
    tenantScope,
    vm.page,
    vm.pageSize,
    canView,
    hideName,
    hideStatus,
    hideScopes,
  ]);
  const [filters, setFilters] = useState<{
    scope: string;
    name: string;
    status: ApiKey["status"] | null;
    code: string | null;
    owner: string | null;
    selectedIds: string[];
  }>({ scope: filterScope, name: "", status: null, code: null, owner: null, selectedIds: [] });
  const visibleItems = canView ? vm.items : [];
  const ownerOptions = (() => {
    const map = new Map<string, string>();
    for (const item of visibleItems) {
      const id = item.ownerUserId?.trim();
      const label = item.ownerName?.trim();
      if (id && label && !map.has(id)) map.set(id, label);
    }
    return [...map.entries()].map(([userId, displayName]) => ({ userId, displayName }));
  })();
  const pageScopes = indexApiKeyScopes(
    hideScopes || vm.isPlaceholderData || vm.error || !isScopeReady
      ? []
      : visibleItems.flatMap((item) => item.scopesList ?? []),
  );
  const scopeCodes = [...pageScopes.values()].sort();
  const selectedScope =
    filters.code === null ? null : (pageScopes.get(filters.code.toLowerCase()) ?? null);
  const selectedOwner =
    filters.owner !== null && ownerOptions.some((opt) => opt.userId === filters.owner)
      ? filters.owner
      : null;
  if (filters.scope !== filterScope) {
    setFilters({
      scope: filterScope,
      name: "",
      status: null,
      code: null,
      owner: null,
      selectedIds: [],
    });
  } else if (
    (filters.code !== null && selectedScope === null) ||
    (filters.owner !== null && selectedOwner === null)
  ) {
    setFilters({ ...filters, code: selectedScope, owner: selectedOwner });
  }
  const selectedCode = selectedScope?.toLowerCase();
  const searchValue = hideName ? "" : filters.name;
  const selectedStatus = hideStatus ? null : filters.status;
  const term = searchValue.trim().toLowerCase();
  const pageItems = visibleItems.filter(
    (item) =>
      (!term ||
        item.name.toLowerCase().includes(term) ||
        item.prefix.toLowerCase().includes(term) ||
        (item.description ?? "").toLowerCase().includes(term)) &&
      (selectedOwner === null || item.ownerUserId === selectedOwner) &&
      (selectedCode === undefined ||
        item.scopesList?.some((code) => code.toLowerCase() === selectedCode)),
  );
  const visibleIdSet = new Set(pageItems.map((item) => item.id));
  const selectedIds = filters.selectedIds.filter((id) => visibleIdSet.has(id));
  const setSelectedIds = (nextIds: string[]) =>
    setFilters((current) => ({ ...current, selectedIds: nextIds }));
  // The expired-only filter must also pick up newly expired keys.
  useApiKeyExpiryRefresh(
    isScopeReady && !hideStatus && !vm.isPlaceholderData && !vm.error ? pageItems : [],
  );
  const items = selectedStatus
    ? pageItems.filter((item) => item.status === selectedStatus)
    : pageItems;

  const live = useRef<{
    authority: {
      epoch: number;
      tenantScope: string;
      tenantSegment: string;
      canRevoke: boolean;
      isScopeReady: boolean;
    };
    pending: boolean;
    rows: ApiKey[];
  } | null>(null);
  const revokeBlocked =
    !canRevoke || !isScopeReady || vm.isFetching || vm.isPlaceholderData || !!vm.error;
  useLayoutEffect(() => {
    live.current = {
      authority: { epoch, tenantScope, tenantSegment, canRevoke, isScopeReady },
      pending: false,
      rows: [],
    };
    return () => {
      live.current = null;
    };
  }, [epoch, tenantScope, tenantSegment, canRevoke, isScopeReady]);

  useLayoutEffect(() => {
    if (live.current) live.current.rows = revokeBlocked ? [] : items;
  }, [epoch, tenantScope, tenantSegment, canRevoke, isScopeReady, items, revokeBlocked]);

  async function revoke(item: ApiKey) {
    const active = live.current;
    const cancelled = new DOMException("Confirmation expired", "AbortError");
    if (
      !active ||
      active.authority.epoch !== epoch ||
      active.authority.tenantScope !== tenantScope ||
      active.authority.tenantSegment !== tenantSegment ||
      active.authority.canRevoke !== canRevoke ||
      active.authority.isScopeReady !== isScopeReady ||
      active.pending ||
      !active.rows.includes(item) ||
      item.status !== "active" ||
      isContextEpochStale(epoch)
    )
      throw cancelled;

    active.pending = true;
    const idempotencyKey = crypto.randomUUID();
    try {
      let failure: ReturnType<typeof apiKeyWriteFailure> | undefined;
      try {
        await apiKeyRepository.revoke(item.id, idempotencyKey);
      } catch (cause) {
        if (isSudoCancelledError(cause)) throw cause;
        failure = apiKeyWriteFailure(cause);
      }

      // The row action owns the single refresh after a confirmed revocation attempt.
      // Cancel pre-revocation reads and invalidate the other pages of this scope only.
      const list = {
        queryKey: [...apiKeyKeys.all, "__tenant", tenantSegment],
        predicate: ({ queryKey }: { queryKey: readonly unknown[] }) => {
          const scope = queryKey.indexOf("__scope");
          return scope === -1 || queryKey[scope + 1] === tenantScope;
        },
      };
      void client.cancelQueries(list);
      void client.invalidateQueries({ ...list, refetchType: "none" });
      void client.invalidateQueries({
        queryKey: apiKeyDashboardKeys.all,
        predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
        refetchType: "active",
      });
      const detail = { queryKey: ["apikey-detail", item.id, tenantScope], exact: true };
      if (isContextEpochStale(epoch)) {
        client.removeQueries(detail);
        throw cancelled;
      }
      void client.resetQueries(detail);
      if (live.current !== active) throw cancelled;
      if (failure) {
        toastError({
          title: feedback(failure.title),
          description: feedback(failure.recovery),
        });
      } else {
        success({
          title: feedback("apikeys.revoked"),
          description: feedback("apikeys.revokedDesc"),
        });
      }
      await vm.refreshItems();
    } finally {
      active.pending = false;
    }
  }

  async function revokeMany(targetIds: string[]) {
    const active = live.current;
    if (
      !active ||
      active.authority.epoch !== epoch ||
      active.authority.tenantScope !== tenantScope ||
      active.authority.tenantSegment !== tenantSegment ||
      active.authority.canRevoke !== canRevoke ||
      active.authority.isScopeReady !== isScopeReady ||
      active.pending ||
      isContextEpochStale(epoch)
    ) {
      return;
    }
    const idSet = new Set(targetIds);
    const targets = active.rows.filter((row) => idSet.has(row.id) && row.status === "active");
    if (targets.length === 0) {
      toastError({ title: feedback("apikeys.flagship.table.bulkRevokeNoneActive") });
      setSelectedIds([]);
      return;
    }

    active.pending = true;
    let succeeded = 0;
    let failed = 0;
    try {
      for (const row of targets) {
        if (isContextEpochStale(epoch) || live.current !== active) break;
        const detail = { queryKey: ["apikey-detail", row.id, tenantScope], exact: true };
        try {
          await apiKeyRepository.revoke(row.id, crypto.randomUUID());
          succeeded++;
        } catch (cause) {
          if (isSudoCancelledError(cause)) break;
          failed++;
        }
        if (isContextEpochStale(epoch)) client.removeQueries(detail);
        else void client.resetQueries(detail);
      }

      const list = {
        queryKey: [...apiKeyKeys.all, "__tenant", tenantSegment],
        predicate: ({ queryKey }: { queryKey: readonly unknown[] }) => {
          const scope = queryKey.indexOf("__scope");
          return scope === -1 || queryKey[scope + 1] === tenantScope;
        },
      };
      void client.cancelQueries(list);
      void client.invalidateQueries({ ...list, refetchType: "none" });
      void client.invalidateQueries({
        queryKey: apiKeyDashboardKeys.all,
        predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
        refetchType: "active",
      });
      setSelectedIds([]);
      if (failed === 0 && succeeded > 0) {
        success({
          title: t("apikeys.flagship.table.bulkRevokeDone", { count: succeeded }),
        });
      } else if (succeeded > 0 || failed > 0) {
        toastError({
          title: t("apikeys.flagship.table.bulkRevokePartial", {
            succeeded,
            total: targets.length,
            failed,
          }),
        });
      }
      await vm.refreshItems();
    } finally {
      active.pending = false;
    }
  }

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
    void client.invalidateQueries({
      queryKey: apiKeyDashboardKeys.all,
      predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
    });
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
    const issued = receipt.current;
    const days = data.expiryDays;
    if (days !== noExpiry && !validApiKeyDays(days, maxApiKeyDays())) {
      throw new Error(t(issued ? "apikeys.keyAlreadyIssued" : "apikeys.expirationPlaceholder"));
    }
    const request: CreateApiKeyRequest = {
      name: data.name,
      expiryDays: days === noExpiry ? null : Number(days),
      scopes,
      rateLimitPerMinute: optionalInteger(data.rateLimitPerMinute),
      monthlyQuota: optionalInteger(data.monthlyQuota),
      description: typeof data.description === "string" ? data.description : "",
      ipWhitelist:
        typeof data.ipWhitelist === "string" && data.ipWhitelist ? data.ipWhitelist : undefined,
    };
    // Forward optional flagship metadata strictly when supplied and allowlist-valid.
    if (isApiKeyEnvironment(data.environment)) request.environment = data.environment;
    if (isApiKeyUseCase(data.useCase)) request.useCase = data.useCase;
    if (isApiKeyIconKey(data.iconKey)) request.iconKey = data.iconKey;
    if (isApiKeyIconColor(data.iconColor)) request.iconColor = data.iconColor;
    if (typeof data.allowedOrigins === "string" && data.allowedOrigins.trim()) {
      const normalized = normalizeAllowedOrigins(
        data.allowedOrigins,
        request.environment ?? "Production",
      );
      if (normalized.errors.length > 0) {
        throw new Error(t(`apikeys.flagship.origins.${normalized.errors[0].code}`));
      }
      if (normalized.serialized) request.allowedOrigins = normalized.serialized;
    }
    if (typeof data.ownerUserId === "string" && data.ownerUserId.trim()) {
      request.ownerUserId = data.ownerUserId.trim();
    }
    if (typeof data.notifyOnExpiry === "boolean") request.notifyOnExpiry = data.notifyOnExpiry;
    if (typeof data.notifyOnUnusualActivity === "boolean") {
      request.notifyOnUnusualActivity = data.notifyOnUnusualActivity;
    }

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

    const created = await issuance.issue((idempotencyKey) =>
      apiKeyRepository.create(request, idempotencyKey),
    );
    if (!created || !current() || activeForm.current !== form) throw cancelled;
    if (created instanceof Error) throw created;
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
          maxLength: 100,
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

          options: permissions.map((p) => ({
            label:
              resolveBilingualLabel(
                p.nameEn ?? p.displayNameEn ?? "",
                p.nameAr ?? p.displayNameAr ?? "",
                language,
              ) || p.code,
            value: p.code,
          })),
        },
        {
          name: "expiryDays",
          label: t("apikeys.expiration"),
          type: "select" as const,
          // Never is an explicit choice. Clearing a duration must not silently remove its limit.
          required: true,
          options: [
            { label: t("apikeys.expirations.days30"), value: "30" },
            { label: t("apikeys.expirations.days90"), value: "90" },
            { label: t("apikeys.expirations.days365"), value: "365" },
            { label: t("apikeys.expirations.never"), value: noExpiry },
          ],
        },
        {
          name: "description",
          maxLength: 500,
          label: t("apikeys.settings.desc"),
          type: "textarea" as const,
          placeholder: t("apikeys.settings.descPlaceholder"),
          required: false,
        },
        {
          name: "rateLimitPerMinute",
          min: 0,
          max: 2147483647,
          description: t("apikeys.guide.limitHint"),
          label: t("apikeys.settings.rateLimit"),
          type: "number" as const,
          placeholder: t("apikeys.rateLimitExample"),
          required: false,
        },
        {
          name: "monthlyQuota",
          min: 0,
          max: 2147483647,
          description: t("apikeys.guide.monthlyHint"),
          label: t("apikeys.settings.quota"),
          type: "number" as const,
          placeholder: t("apikeys.quotaExample"),
          required: false,
        },
        {
          name: "ipWhitelist",
          maxLength: 200,
          label: t("apikeys.settings.whitelist"),
          type: "text" as const,
          placeholder: t("apikeys.whitelistExample"),
          required: false,
        },
        {
          name: "environment",
          label: t("apikeys.flagship.table.environment"),
          type: "select" as const,
          required: false,
          options: [
            { label: t("apikeys.flagship.environments.Production"), value: "Production" },
            { label: t("apikeys.flagship.environments.Staging"), value: "Staging" },
            { label: t("apikeys.flagship.environments.Development"), value: "Development" },
          ],
        },
        {
          name: "useCase",
          label: t("apikeys.flagship.wizard.useCaseStepLabel"),
          type: "select" as const,
          required: false,
        },
        {
          name: "iconKey",
          label: t("apikeys.flagship.wizard.customIconLabel"),
          type: "text" as const,
          required: false,
        },
        {
          name: "iconColor",
          label: t("apikeys.flagship.wizard.customColorLabel"),
          type: "text" as const,
          required: false,
        },
        {
          name: "ownerUserId",
          label: t("apikeys.flagship.owner.label"),
          type: "select" as const,
          required: false,
        },
        {
          name: "allowedOrigins",
          maxLength: 2000,
          label: t("apikeys.flagship.origins.title"),
          type: "text" as const,
          required: false,
        },
        {
          name: "notifyOnExpiry",
          label: t("apikeys.flagship.notifications.notifyOnExpiry"),
          type: "checkbox" as const,
          required: false,
        },
        {
          name: "notifyOnUnusualActivity",
          label: t("apikeys.flagship.notifications.notifyOnUnusualActivity"),
          type: "checkbox" as const,
          required: false,
        },
      ],
      createInitialValues: {
        name: "",
        scopes: [],
        expiryDays: "",
        description: "",
        rateLimitPerMinute: null,
        monthlyQuota: null,
        ipWhitelist: "",
        environment: "Production",
        useCase: "system_integration",
        iconKey: "",
        iconColor: "",
        ownerUserId: "",
        allowedOrigins: "",
        notifyOnExpiry: true,
        notifyOnUnusualActivity: false,
      },
      // An empty label would make the grid fall back to the raw record name.
      getItemDisplayName: (item: ApiKey) =>
        hideName ? t("apikeys.detailTitle") : item.name || t("apikeys.untitled"),
      permissions: {
        canCreate: "apikeys.create",
        canDelete: "apikeys.delete",
      },
    }),
    [t, language, permissions, hideName],
  );

  return {
    vm: {
      ...vm,
      items,
      pagination: canView
        ? vm.pagination
        : { itemsCount: 0, pageSize: vm.pageSize, page: vm.page, pagesCount: 0 },
      loading: canView ? vm.loading : false,
      isFetching: canView ? vm.isFetching : false,
      error: canView ? vm.error : null,
      searchValue,
      handleSearchChange: (name: string) => setFilters((current) => ({ ...current, name })),
      createItem,
      confirmCreateSuccess,
      setIsCreateModalOpen,
      isCreating: issuance.pending,
    },
    hideStatus,
    hideName,
    canCreate,
    scopeCodes,
    selectedScope,
    selectScope: (code: string | null) => setFilters((current) => ({ ...current, code })),
    ownerOptions,
    selectedOwner,
    selectOwner: (ownerId: string | null) =>
      setFilters((current) => ({ ...current, owner: ownerId })),
    selectedIds,
    setSelectedIds,
    pageItems,
    selectedStatus,
    selectStatus: (status: ApiKey["status"] | null) =>
      setFilters((current) => ({ ...current, status })),
    getConfigBase,
    revoke,
    revokeMany,
    revokeBlocked,
    catalog,
    unconfirmed: issuance.unconfirmed,
    hasReceipt: () => receipt.current !== null,
    generatedKey: issuance.secret,
    clearGeneratedKey: issuance.clear,
    t,
  };
}
