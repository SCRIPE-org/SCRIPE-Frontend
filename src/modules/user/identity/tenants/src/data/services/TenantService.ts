// FILE-EXCEPTION: file length
/**
 * Tenant Service
 *
 * Handles all API calls for the Tenants module.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 *
 * @module tenants/data
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import {
  TenantModel,
  TenantTreeNodeModel,
  type TenantJson,
  type TenantTreeNodeJson,
  type TenantListResponseJson,
  type TenantTreeListResponseJson,
  type CreateTenantJson,
  type CreateTenantResultJson,
  type UpdateTenantJson,
} from "../models/TenantModel";
import type {
  ITenantService,
  ServiceTenantListParams,
  TenantListResult,
  TenantTreeListResult,
  TenantDomainJson,
} from "../../domain/interfaces/ITenantService";
import type { TenantStats } from "../../domain/interfaces/ITenantRepository";
import { PermissionModel } from "@modules/identity/core";
import type { PermissionModuleGroupJson, PermissionJson } from "@modules/identity/core";
import {
  TENANT_SECURITY_POLICY_KEYS,
  type TenantSettingsModel,
  type UpdateTenantSecurityPolicyRequest,
  type UpdateTenantSettingsRequest,
} from "@core/common/types/tenant-settings.types";
import type {
  SubscriptionModel,
  PagedEditionResult,
  DowngradeImpactReport,
} from "../models/TenantSubscription";
import { TENANTS_ENDPOINTS } from "./tenants.endpoints";
import { TenantIdentityProviderService } from "./TenantIdentityProviderService";
import type { TenantIdentityProviderListParams } from "../../domain/entities/TenantIdentityProvider";
import type {
  CreateTenantIdentityProviderDto,
  TenantIdentityProviderDetailDto,
  TenantIdentityProviderPagedDto,
  TenantIdpTestConnectionDto,
  UpdateTenantIdentityProviderDto,
} from "../models/TenantIdentityProviderModels";

/**
 * Http API network service for tenant.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export class TenantService implements ITenantService {
  private readonly identityProviderService: TenantIdentityProviderService;

  constructor(private readonly api: IApiService) {
    this.identityProviderService = new TenantIdentityProviderService(api);
  }

  async getAll(params: ServiceTenantListParams): Promise<TenantListResult> {
    const url = buildUrl(TENANTS_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      parentId: params.parentId,
      sortBy: params.sortBy,
      sortDirection: params.sortDirection,
    });

    const response = await this.api.get<TenantListResponseJson>(url);

    return {
      items: response.items.map((json) => TenantModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber || 1,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getTree(): Promise<TenantTreeNodeModel[]> {
    const jsonList = await this.api.get<TenantTreeNodeJson[]>(TENANTS_ENDPOINTS.TREE);
    return jsonList.map((json) => TenantTreeNodeModel.fromJson(json));
  }

  async getCurrentTenantChildren(params?: ServiceTenantListParams): Promise<TenantTreeListResult> {
    const url = buildUrl(TENANTS_ENDPOINTS.CURRENT_TENANT_CHILDREN, {
      page: params?.page,
      pageSize: params?.pageSize,
      search: params?.search,
      sortBy: params?.sortBy,
      sortDirection: params?.sortDirection,
    });
    const response = await this.api.get<TenantTreeListResponseJson>(url);
    return {
      items: response.items.map((json) => TenantTreeNodeModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber || 1,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  /**
   * Get current user's tenant AND all children tenants
   * For Admin Transfer dialog - returns own tenant + all descendants
   * System admins get a "System" pseudo-tenant (null ID)
   */
  async getCurrentTenantHierarchy(search?: string): Promise<TenantTreeNodeModel[]> {
    const url = buildUrl(TENANTS_ENDPOINTS.CURRENT_TENANT_HIERARCHY, { search });
    const jsonList = await this.api.get<TenantTreeNodeJson[]>(url);
    return jsonList.map((json) => TenantTreeNodeModel.fromJson(json));
  }

  async getChildren(parentId: string): Promise<TenantTreeNodeModel[]> {
    const jsonList = await this.api.get<TenantTreeNodeJson[]>(TENANTS_ENDPOINTS.CHILDREN(parentId));
    return jsonList.map((json) => TenantTreeNodeModel.fromJson(json));
  }

  async getById(id: string): Promise<TenantModel> {
    const json = await this.api.get<TenantJson>(TENANTS_ENDPOINTS.BY_ID(id));
    return TenantModel.fromJson(json);
  }

  async create(json: CreateTenantJson): Promise<CreateTenantResultJson> {
    return this.api.post<CreateTenantResultJson>(TENANTS_ENDPOINTS.CREATE, json);
  }

  async update(id: string, json: UpdateTenantJson): Promise<void> {
    await this.api.put(TENANTS_ENDPOINTS.UPDATE(id), json);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(TENANTS_ENDPOINTS.DELETE(id));
  }

  async getStats(id: string): Promise<TenantStats> {
    return this.api.get<TenantStats>(TENANTS_ENDPOINTS.STATS(id));
  }

  async getDescendantCount(id: string): Promise<number> {
    return this.api.get<number>(`${TENANTS_ENDPOINTS.BY_ID(id)}/descendant-count`);
  }

  async getCreationPermissions(parentId?: string, search?: string): Promise<PermissionModel[]> {
    const url = buildUrl(TENANTS_ENDPOINTS.CREATION_PERMISSIONS, {
      parentId,
      search,
    });
    const jsonList = await this.api.get<PermissionJson[]>(url);
    return jsonList.map((json) => PermissionModel.fromJson(json));
  }

  async getTenantPermissions(tenantId: string, search?: string): Promise<PermissionModel[]> {
    const url = buildUrl(TENANTS_ENDPOINTS.PERMISSIONS(tenantId), {
      search,
    });
    const jsonList = await this.api.get<PermissionJson[]>(url);
    return jsonList.map((json) => PermissionModel.fromJson(json));
  }

  /** GET /Tenants/{id}/permissions/grouped â€” backend groups by Module â†’ Category */
  async getTenantPermissionsGrouped(
    tenantId: string,
    search?: string,
  ): Promise<PermissionModuleGroupJson[]> {
    const url = buildUrl(TENANTS_ENDPOINTS.PERMISSIONS_GROUPED(tenantId), { search });
    return this.api.get(url);
  }

  async updateTenantPermissions(tenantId: string, permissionIds: string[]): Promise<void> {
    await this.api.put(TENANTS_ENDPOINTS.PERMISSIONS(tenantId), { permissionIds });
  }

  async toggleStatus(id: string, isActive: boolean): Promise<void> {
    // Backend requires Name/Description/Address for any update
    // So we must Fetch -> Update
    const current = await this.getById(id);

    const payload: UpdateTenantJson = {
      name: current.name,
      description: current.description,
      address: current.address,
      countryCode: current.countryCode,
      timeZone: current.timeZone,
      isActive: isActive,
    };

    await this.api.put(TENANTS_ENDPOINTS.UPDATE(id), payload);
  }

  setTenantContext(tenantId: string | null): void {
    this.api.setTenantContext(tenantId);
  }

  async getSettings(tenantId: string): Promise<TenantSettingsModel> {
    return this.api.get<TenantSettingsModel>(TENANTS_ENDPOINTS.SETTINGS(tenantId));
  }

  async updateSettings(tenantId: string, request: UpdateTenantSettingsRequest): Promise<void> {
    const record = request as Record<string, unknown>;
    const securityPayload: UpdateTenantSecurityPolicyRequest = {};
    const customizationPayload: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(record)) {
      if (value === undefined || key === "rowVersion" || key === "stepUpToken") continue;
      if (TENANT_SECURITY_POLICY_KEYS.has(key)) {
        (securityPayload as Record<string, unknown>)[key] = value;
      } else {
        customizationPayload[key] = value;
      }
    }

    const hasSecurityFields = Object.keys(securityPayload).length > 0;
    const hasCustomizationFields = Object.keys(customizationPayload).length > 0;

    if (!hasSecurityFields && !hasCustomizationFields) {
      await this.api.put(TENANTS_ENDPOINTS.SETTINGS(tenantId), request);
      return;
    }

    let baselineSecuritySnapshot: Record<string, unknown> | null = null;
    if (hasCustomizationFields && hasSecurityFields) {
      const preflight = await this.getSettings(tenantId);
      if (
        request.rowVersion !== undefined &&
        preflight?.rowVersion &&
        preflight.rowVersion !== request.rowVersion
      ) {
        throw new Error(
          "Tenant settings version conflict detected before applying mixed customization and security policy changes.",
        );
      }
      baselineSecuritySnapshot = {};
      const preRecord = (preflight ?? {}) as unknown as Record<string, unknown>;
      for (const secKey of TENANT_SECURITY_POLICY_KEYS) {
        baselineSecuritySnapshot[secKey] = preRecord[secKey];
      }
    }

    if (hasCustomizationFields) {
      if (request.rowVersion !== undefined) {
        customizationPayload.rowVersion = request.rowVersion;
      }
      await this.api.put(TENANTS_ENDPOINTS.SETTINGS(tenantId), customizationPayload);
    }

    if (hasSecurityFields) {
      let rowVersion = request.rowVersion;
      if (hasCustomizationFields) {
        const refreshed = await this.getSettings(tenantId);
        if (baselineSecuritySnapshot && refreshed) {
          const refRecord = refreshed as unknown as Record<string, unknown>;
          for (const secKey of TENANT_SECURITY_POLICY_KEYS) {
            if (baselineSecuritySnapshot[secKey] !== refRecord[secKey]) {
              throw new Error(
                "Security policy settings changed concurrently; customization changes were saved. Reload and review security settings before retrying.",
              );
            }
          }
        }
        rowVersion = refreshed.rowVersion ?? rowVersion;
      }
      if (rowVersion !== undefined) {
        securityPayload.rowVersion = rowVersion;
      }
      await this.api.put(TENANTS_ENDPOINTS.SECURITY_POLICY(tenantId), securityPayload);
    }
  }

  async uploadLogo(tenantId: string, file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append("file", file);

    // NOTE: When sending FormData, let the browser set Content-Type header (it adds boundary)
    // ApiService should handle FormData correctly or allow overriding headers
    return this.api.post<{ url: string }>(
      `${TENANTS_ENDPOINTS.BY_ID(tenantId)}/logo`,
      formData,
      // Assuming ApiService supports a way to handle FormData implicitly or explicitly.
      // If strictly JSON, we might need a specific handling.
      // Standard axios/fetch handles FormData passed as body.
    );
  }

  async getAvailableEditions(
    page: number = 1,
    pageSize: number = 100,
    search?: string,
  ): Promise<PagedEditionResult> {
    const url = buildUrl(TENANTS_ENDPOINTS.ENTITLEMENTS.EDITIONS.LIST, {
      page,
      pageSize,
      search,
    });
    return this.api.get<PagedEditionResult>(url);
  }

  async getEditionPromotions(editionId: string): Promise<
    Array<{
      id: string;
      name: string;
      type: string;
      discountValue: number;
      discountCurrency?: string;
      applicableCycle?: string;
      requiresCode: boolean;
      promoCode?: string;
      isActive: boolean;
      validFrom?: string;
      validUntil?: string;
      maxRedemptions?: number;
      currentRedemptions: number;
      firstTimeOnly: boolean;
    }>
  > {
    return this.api.get(TENANTS_ENDPOINTS.ENTITLEMENTS.EDITIONS.PROMOTIONS(editionId));
  }

  async validatePromoCode(
    editionId: string,
    promoCode: string,
  ): Promise<{
    isValid: boolean;
    errorCode?: string;
    errorMessage?: string;
    promotionName?: string;
    discountType?: string;
    discountValue?: number;
  }> {
    return this.api.post(TENANTS_ENDPOINTS.ENTITLEMENTS.EDITIONS.VALIDATE_PROMO_CODE(editionId), {
      promoCode,
    });
  }

  async assignEdition(
    tenantId: string,
    editionId: string,
    type?: string,
    endDate?: string,
    currency?: string,
    promoCode?: string,
    promotionId?: string,
  ): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.ASSIGN(tenantId),
      { editionId, type, endDate, currency: currency || "USD", promoCode, promotionId },
    );
  }

  async changeEdition(
    tenantId: string,
    editionId: string,
    type: string,
    currency?: string,
    promoCode?: string,
    promotionId?: string,
  ): Promise<void> {
    await this.api.put(TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.CHANGE(tenantId), {
      editionId,
      type,
      currency,
      promoCode,
      promotionId,
    });
  }

  async renewSubscription(tenantId: string, type: string): Promise<string> {
    const res = await this.api.post<{ message: string }>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.RENEW(tenantId),
      { type },
    );
    return res?.message || "";
  }

  async convertTrial(tenantId: string, type: string): Promise<string> {
    const res = await this.api.post<{ message: string }>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.CONVERT(tenantId),
      { type },
    );
    return res?.message || "";
  }

  async suspendSubscription(
    tenantId: string,
    reason: string,
    useFallback?: boolean,
    refundType?: string,
    customRefundAmount?: number,
  ): Promise<string> {
    const res = await this.api.post<{ message: string }>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.SUSPEND(tenantId),
      {
        reason,
        useFallback: useFallback ?? false,
        refundType: refundType ?? "None",
        customRefundAmount,
      },
    );
    return res?.message || "";
  }

  async resumeSubscription(tenantId: string, type?: string): Promise<string> {
    const res = await this.api.post<{ message: string }>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.RESUME(tenantId),
      type ? { type } : {},
    );
    return res?.message || "";
  }

  async cancelSubscription(
    tenantId: string,
    reason?: string,
    useFallback?: boolean,
    refundType?: string,
    customRefundAmount?: number,
  ): Promise<string> {
    const res = await this.api.post<{ message: string }>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.CANCEL(tenantId),
      {
        reason,
        useFallback: useFallback ?? false,
        refundType: refundType ?? "None",
        customRefundAmount,
      },
    );
    return res?.message || "";
  }

  async resyncPermissions(tenantId: string): Promise<void> {
    await this.api.post(TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.RESYNC(tenantId), {});
  }

  async getTenantSubscriptions(tenantId: string): Promise<SubscriptionModel[]> {
    return this.api.get<SubscriptionModel[]>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.LIST_BY_TENANT(tenantId),
    );
  }

  async getResolvedFeatures(tenantId: string): Promise<
    Array<{
      featureId: string;
      key: string;
      nameEn: string;
      nameAr: string;
      effectiveValue: string;
      valueType: string;
      source: string;
    }>
  > {
    return this.api.get<
      Array<{
        featureId: string;
        key: string;
        nameEn: string;
        nameAr: string;
        effectiveValue: string;
        valueType: string;
        source: string;
      }>
    >(TENANTS_ENDPOINTS.ENTITLEMENTS.TENANT_FEATURES.RESOLVED(tenantId));
  }

  async changeCurrency(tenantId: string, currency: string): Promise<string> {
    const res = await this.api.post<{ message: string }>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.CHANGE_CURRENCY(tenantId),
      { currency },
    );
    return res?.message || "";
  }

  async getDowngradeImpact(
    tenantId: string,
    targetEditionId: string,
  ): Promise<DowngradeImpactReport> {
    return this.api.get<DowngradeImpactReport>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.SUBSCRIPTIONS.DOWNGRADE_IMPACT(tenantId, targetEditionId),
    );
  }

  async previewPrice(editionId: string, currency: string, type: string): Promise<number> {
    return this.api.get<number>(
      TENANTS_ENDPOINTS.ENTITLEMENTS.PRICING.PREVIEW(editionId, currency, type),
    );
  }

  // â”€â”€ Domain Management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async getDomains(
    tenantId: string,
  ): Promise<import("../../domain/interfaces/ITenantService").TenantDomainsResponse> {
    return this.api.get(TENANTS_ENDPOINTS.DOMAINS(tenantId));
  }

  async addDomain(
    tenantId: string,
    domain: string,
    redirectTo?: string | null,
    redirectStatusCode?: number | null,
  ): Promise<void> {
    await this.api.post(TENANTS_ENDPOINTS.DOMAINS(tenantId), {
      domain,
      redirectTo: redirectTo || null,
      redirectStatusCode: redirectStatusCode || null,
    });
  }

  async updateDomain(
    tenantId: string,
    domainId: string,
    redirectTo?: string | null,
    redirectStatusCode?: number | null,
  ): Promise<void> {
    await this.api.put(TENANTS_ENDPOINTS.DOMAIN_BY_ID(tenantId, domainId), {
      redirectTo: redirectTo || null,
      redirectStatusCode: redirectStatusCode || null,
    });
  }

  async verifyDomain(tenantId: string, domainId: string): Promise<TenantDomainJson> {
    return this.api.post<TenantDomainJson>(TENANTS_ENDPOINTS.DOMAIN_VERIFY(tenantId, domainId), {});
  }

  async setDomainPrimary(tenantId: string, domainId: string): Promise<void> {
    await this.api.put(TENANTS_ENDPOINTS.DOMAIN_PRIMARY(tenantId, domainId), {});
  }

  async removeDomain(tenantId: string, domainId: string): Promise<void> {
    await this.api.delete(TENANTS_ENDPOINTS.DOMAIN_BY_ID(tenantId, domainId));
  }

  // â”€â”€ Platform-Admin Tenant-Scoped Identity Providers â”€â”€â”€â”€â”€â”€â”€

  async getIdentityProviders(
    tenantId: string,
    params?: TenantIdentityProviderListParams,
  ): Promise<TenantIdentityProviderPagedDto> {
    return this.identityProviderService.getAll(tenantId, params);
  }

  async getIdentityProviderById(
    tenantId: string,
    id: string,
  ): Promise<TenantIdentityProviderDetailDto> {
    return this.identityProviderService.getById(tenantId, id);
  }

  async createIdentityProvider(
    tenantId: string,
    payload: CreateTenantIdentityProviderDto,
  ): Promise<{ id: string }> {
    return this.identityProviderService.create(tenantId, payload);
  }

  async updateIdentityProvider(
    tenantId: string,
    id: string,
    payload: UpdateTenantIdentityProviderDto,
  ): Promise<void> {
    return this.identityProviderService.update(tenantId, id, payload);
  }

  async deleteIdentityProvider(tenantId: string, id: string): Promise<void> {
    return this.identityProviderService.delete(tenantId, id);
  }

  async testIdentityProviderConnection(
    tenantId: string,
    id: string,
  ): Promise<TenantIdpTestConnectionDto> {
    return this.identityProviderService.testConnection(tenantId, id);
  }
}
