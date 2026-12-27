// FILE-EXCEPTION: file length
/**
 * Tenant Repository Implementation
 *
 * Implements ITenantRepository using TenantService.
 * Uses TenantMapper to convert Models â†’ Entities.
 *
 * @module tenants/data
 */
import type {
  TenantSettingsModel,
  UpdateTenantSettingsRequest,
} from "@core/common/types/tenant-settings.types";
import type {
  ITenantRepository,
  TenantListParams,
  TenantStats,
} from "../../domain/interfaces/ITenantRepository";
import { Tenant, type TenantTreeNode } from "../../domain/entities/Tenant";
import type { TenantDomain, TenantDomainsConfig } from "../../domain/entities/TenantDomain";
import type {
  CreateTenantRequest,
  CreateTenantResult,
  UpdateTenantRequest,
  DeleteTenantRequest,
} from "../../domain/entities/TenantRequests";
import type { PagedResult } from "@modules/identity/core/domain/types";
import type { ITenantService } from "../../domain/interfaces/ITenantService";
import { TenantMapper } from "../mappers/TenantMapper";
import { TenantIdentityProviderMapper } from "../mappers/TenantIdentityProviderMapper";
import type {
  CreateTenantIdentityProviderPayload,
  TenantIdentityProviderDetail,
  TenantIdentityProviderListItem,
  TenantIdentityProviderListParams,
  TenantIdpTestConnectionResult,
  UpdateTenantIdentityProviderPayload,
} from "../../domain/entities/TenantIdentityProvider";
import type { Permission, PermissionModuleGroup } from "@modules/identity/core";
import { PermissionMapper } from "@modules/identity/core";
import { appLogger } from "@core/common/logger";
import type {
  SubscriptionModel,
  PagedEditionResult,
  DowngradeImpactReport,
} from "../models/TenantSubscription";

/**
 * Repository layer implementing client request queries for tenant.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export class TenantRepository implements ITenantRepository {
  constructor(private readonly service: ITenantService) {}

  async getAll(params: TenantListParams): Promise<PagedResult<Tenant>> {
    const result = await this.service.getAll(params);

    return {
      items: TenantMapper.toEntityList(result.items),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getTree(): Promise<TenantTreeNode[]> {
    const models = await this.service.getTree();
    return TenantMapper.toTreeNodeList(models);
  }

  async getCurrentTenantChildren(params?: TenantListParams): Promise<PagedResult<TenantTreeNode>> {
    const result = await this.service.getCurrentTenantChildren(params);
    return {
      items: TenantMapper.toTreeNodeList(result.items),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getChildren(parentId: string): Promise<TenantTreeNode[]> {
    const models = await this.service.getChildren(parentId);
    return TenantMapper.toTreeNodeList(models);
  }

  async getCurrentTenantHierarchy(search?: string): Promise<TenantTreeNode[]> {
    const models = await this.service.getCurrentTenantHierarchy(search);
    return TenantMapper.toTreeNodeList(models);
  }

  async getById(id: string): Promise<Tenant> {
    const model = await this.service.getById(id);
    return TenantMapper.toEntity(model);
  }

  async getStats(id: string): Promise<TenantStats> {
    return this.service.getStats(id);
  }

  async create(request: CreateTenantRequest): Promise<CreateTenantResult> {
    const model = TenantMapper.toCreateModel(request);
    const response = await this.service.create(model.toJson());
    return {
      tenantId: response.tenantId,
      userId: response.userId,
      operationalUsername: response.operationalUsername,
      userEmail: response.userEmail,
      accountSetupUrl: response.accountSetupUrl,
      subscriptionId: response.subscriptionId,
    };
  }

  async update(id: string, request: UpdateTenantRequest): Promise<void> {
    const model = TenantMapper.toUpdateModel(request);
    await this.service.update(id, model.toJson());
  }

  async delete(id: string, options?: DeleteTenantRequest): Promise<void> {
    const params = new URLSearchParams();
    if (options?.cascadeChildren) {
      params.append("cascadeChildren", "true");
    }
    const queryString = params.toString();
    await this.service.delete(queryString ? `${id}?${queryString}` : id);
  }

  async getDescendantCount(id: string): Promise<number> {
    return this.service.getDescendantCount(id);
  }

  async getCreationPermissions(parentId?: string, search?: string): Promise<Permission[]> {
    const models = await this.service.getCreationPermissions(parentId, search);
    return PermissionMapper.toEntityList(models);
  }

  async getTenantPermissions(tenantId: string, search?: string): Promise<Permission[]> {
    const models = await this.service.getTenantPermissions(tenantId, search);
    return PermissionMapper.toEntityList(models);
  }

  async getAvailablePermissions(
    tenantId: string,
    parentId?: string,
    search?: string,
  ): Promise<Permission[]> {
    appLogger.debug(
      "[Repo] getAvailablePermissions called with tenantId:",
      tenantId,
      "parentId:",
      parentId,
      "search:",
      search,
    );
    // If tenant has a parent, get the parent's permissions
    // If tenant is a root tenant (no parent), get all available permissions from current user's perspective
    if (parentId) {
      // Child tenant: available permissions = parent tenant's permissions
      appLogger.debug("[Repo] Fetching PARENT tenant permissions for:", parentId);
      const models = await this.service.getTenantPermissions(parentId, search);
      appLogger.debug("[Repo] Parent permissions count:", models?.length);
      return PermissionMapper.toEntityList(models);
    } else {
      // Root tenant: available permissions = creation permissions (current user's perspective)
      appLogger.debug("[Repo] Fetching CREATION permissions (no parent)");
      const models = await this.service.getCreationPermissions(undefined, search);
      appLogger.debug("[Repo] Creation permissions count:", models?.length);
      return PermissionMapper.toEntityList(models);
    }
  }

  async updateTenantPermissions(tenantId: string, permissionIds: string[]): Promise<void> {
    await this.service.updateTenantPermissions(tenantId, permissionIds);
  }

  async getTenantPermissionsGrouped(
    tenantId: string,
    search?: string,
  ): Promise<PermissionModuleGroup[]> {
    const json = await this.service.getTenantPermissionsGrouped(tenantId, search);
    return PermissionMapper.toEntityGrouped(json);
  }

  setTenantContext(tenantId: string | null): void {
    this.service.setTenantContext(tenantId);
  }

  async getAvailableEditions(
    page?: number,
    pageSize?: number,
    search?: string,
  ): Promise<PagedEditionResult> {
    return this.service.getAvailableEditions(page, pageSize, search);
  }

  async getEditionPromotions(editionId: string) {
    return this.service.getEditionPromotions(editionId);
  }

  async validatePromoCode(editionId: string, promoCode: string) {
    return this.service.validatePromoCode(editionId, promoCode);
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
    return this.service.assignEdition(
      tenantId,
      editionId,
      type,
      endDate,
      currency,
      promoCode,
      promotionId,
    );
  }

  async changeEdition(
    tenantId: string,
    editionId: string,
    type: string = "Lifetime",
    currency?: string,
    promoCode?: string,
    promotionId?: string,
  ): Promise<void> {
    return this.service.changeEdition(tenantId, editionId, type, currency, promoCode, promotionId);
  }

  async renewSubscription(tenantId: string, type: string): Promise<string> {
    return this.service.renewSubscription(tenantId, type);
  }

  async convertTrial(tenantId: string, type: string): Promise<string> {
    return this.service.convertTrial(tenantId, type);
  }

  async suspendSubscription(
    tenantId: string,
    reason: string,
    useFallback?: boolean,
    refundType?: string,
    customRefundAmount?: number,
  ): Promise<string> {
    return this.service.suspendSubscription(
      tenantId,
      reason,
      useFallback,
      refundType,
      customRefundAmount,
    );
  }

  async resumeSubscription(tenantId: string, type?: string): Promise<string> {
    return this.service.resumeSubscription(tenantId, type);
  }

  async cancelSubscription(
    tenantId: string,
    reason?: string,
    useFallback?: boolean,
    refundType?: string,
    customRefundAmount?: number,
  ): Promise<string> {
    return this.service.cancelSubscription(
      tenantId,
      reason,
      useFallback,
      refundType,
      customRefundAmount,
    );
  }

  async resyncPermissions(tenantId: string): Promise<void> {
    return this.service.resyncPermissions(tenantId);
  }

  async getTenantSubscriptions(tenantId: string): Promise<SubscriptionModel[]> {
    return this.service.getTenantSubscriptions(tenantId);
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
    return this.service.getResolvedFeatures(tenantId);
  }

  async changeCurrency(tenantId: string, currency: string): Promise<string> {
    return this.service.changeCurrency(tenantId, currency);
  }

  async getDowngradeImpact(
    tenantId: string,
    targetEditionId: string,
  ): Promise<DowngradeImpactReport> {
    return this.service.getDowngradeImpact(tenantId, targetEditionId);
  }

  async previewPrice(editionId: string, currency: string, type: string): Promise<number> {
    return this.service.previewPrice(editionId, currency, type);
  }

  // â”€â”€ Domain Management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async getDomains(tenantId: string): Promise<TenantDomainsConfig> {
    const raw = await this.service.getDomains(tenantId);
    return TenantMapper.toDomainsConfig(raw);
  }

  async addDomain(
    tenantId: string,
    domain: string,
    redirectTo?: string | null,
    redirectStatusCode?: number | null,
  ): Promise<void> {
    await this.service.addDomain(tenantId, domain, redirectTo, redirectStatusCode);
  }

  async updateDomain(
    tenantId: string,
    domainId: string,
    redirectTo?: string | null,
    redirectStatusCode?: number | null,
  ): Promise<void> {
    await this.service.updateDomain(tenantId, domainId, redirectTo, redirectStatusCode);
  }

  async verifyDomain(tenantId: string, domainId: string): Promise<TenantDomain> {
    const raw = await this.service.verifyDomain(tenantId, domainId);
    return TenantMapper.toTenantDomain(raw);
  }

  async setDomainPrimary(tenantId: string, domainId: string): Promise<void> {
    await this.service.setDomainPrimary(tenantId, domainId);
  }

  async removeDomain(tenantId: string, domainId: string): Promise<void> {
    await this.service.removeDomain(tenantId, domainId);
  }

  // â”€â”€ Platform-User Tenant-Scoped Identity Providers â”€â”€â”€â”€â”€â”€â”€

  async getIdentityProviders(
    tenantId: string,
    params?: TenantIdentityProviderListParams,
  ): Promise<PagedResult<TenantIdentityProviderListItem>> {
    const raw = await this.service.getIdentityProviders(tenantId, params);
    return {
      items: (raw.items ?? []).map(TenantIdentityProviderMapper.toListItem),
      totalCount: raw.totalCount ?? 0,
      page: raw.pageNumber ?? raw.page ?? 1,
      pageSize: raw.pageSize ?? 20,
      totalPages: raw.totalPages ?? 1,
      hasNextPage: Boolean(raw.hasNextPage),
      hasPreviousPage: Boolean(raw.hasPreviousPage),
    };
  }

  async getIdentityProviderById(
    tenantId: string,
    id: string,
  ): Promise<TenantIdentityProviderDetail> {
    const raw = await this.service.getIdentityProviderById(tenantId, id);
    return TenantIdentityProviderMapper.toDetail(raw);
  }

  async createIdentityProvider(
    tenantId: string,
    payload: CreateTenantIdentityProviderPayload,
  ): Promise<{ id: string }> {
    const dto = TenantIdentityProviderMapper.toCreateDto(payload);
    return this.service.createIdentityProvider(tenantId, dto);
  }

  async updateIdentityProvider(
    tenantId: string,
    id: string,
    payload: UpdateTenantIdentityProviderPayload,
  ): Promise<void> {
    const dto = TenantIdentityProviderMapper.toUpdateDto(payload);
    await this.service.updateIdentityProvider(tenantId, id, dto);
  }

  async deleteIdentityProvider(tenantId: string, id: string): Promise<void> {
    await this.service.deleteIdentityProvider(tenantId, id);
  }

  async testIdentityProviderConnection(
    tenantId: string,
    id: string,
  ): Promise<TenantIdpTestConnectionResult> {
    const raw = await this.service.testIdentityProviderConnection(tenantId, id);
    return TenantIdentityProviderMapper.toTestResult(raw);
  }

  async toggleStatus(id: string, isActive: boolean): Promise<void> {
    await this.service.toggleStatus(id, isActive);
  }

  async getSettings(tenantId: string): Promise<TenantSettingsModel> {
    return this.service.getSettings(tenantId);
  }

  async updateSettings(tenantId: string, request: UpdateTenantSettingsRequest): Promise<void> {
    await this.service.updateSettings(tenantId, request);
  }

  async uploadLogo(tenantId: string, file: File): Promise<{ url: string }> {
    return this.service.uploadLogo(tenantId, file);
  }
}
