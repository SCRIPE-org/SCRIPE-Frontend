/**
 * Tenant Model (DTO)
 *
 * Represents the raw API response/request for tenants.
 * Contains static methods for JSON serialization/deserialization.
 *
 * @module tenants/data
 */

// ===== JSON Shapes (API contracts) =====
export type {
  TenantJson,
  TenantTreeNodeJson,
  TenantListResponseJson,
  TenantTreeListResponseJson,
  CreateTenantJson,
  CreateTenantResultJson,
  UpdateTenantJson,
} from "./TenantJsonContracts";

import type {
  TenantJson,
  TenantTreeNodeJson,
  CreateTenantJson,
  UpdateTenantJson,
} from "./TenantJsonContracts";

// ===== Model Classes =====

/**
 * Exported class defining parameters and fields for tenant model configurations.
 */
export class TenantModel {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly code: string,
    public readonly level: number,
    public readonly path: string,
    public readonly isActive: boolean,
    public readonly createdAt: string,
    public readonly parentId?: string,
    public readonly parentName?: string,
    public readonly description?: string,
    public readonly settings?: Record<string, unknown>,
    public readonly modifiedAt?: string,
    public readonly children?: TenantModel[],
    public readonly address?: string,
    public readonly editionName?: string,
    public readonly editionEndDate?: string,
    public readonly primaryDomain?: string,
    public readonly domainCount?: number,
    public readonly adminEmail?: string,
    public readonly countryCode?: string,
    public readonly timeZone?: string,
    public readonly tenantKind?: string,
  ) {}
  static fromJson(json: TenantJson): TenantModel {
    return new TenantModel(
      json.id,
      json.name,
      json.code,
      // Backend returns hierarchyLevel, frontend uses level
      json.level ?? json.hierarchyLevel ?? 0,
      json.path ?? "",
      json.isActive,
      json.createdAt,
      // Backend returns parentTenantId, frontend uses parentId
      json.parentId ?? json.parentTenantId,
      json.parentName ?? json.parentTenantName,
      json.description,
      json.settings,
      json.modifiedAt,
      json.children?.map((c) => TenantModel.fromJson(c)),
      json.address,
      json.editionName,
      json.editionEndDate,
      json.primaryDomain,
      json.domainCount,
      json.adminEmail,
      json.countryCode,
      json.timeZone,
      json.tenantKind,
    );
  }
  toJson(): TenantJson {
    return {
      id: this.id,
      name: this.name,
      code: this.code,
      level: this.level,
      path: this.path,
      isActive: this.isActive,
      createdAt: this.createdAt,
      parentId: this.parentId,
      parentName: this.parentName,
      description: this.description,
      settings: this.settings,
      modifiedAt: this.modifiedAt,
      children: this.children?.map((c) => c.toJson()),
      address: this.address,
      editionName: this.editionName,
      editionEndDate: this.editionEndDate,
      primaryDomain: this.primaryDomain,
      domainCount: this.domainCount,
      adminEmail: this.adminEmail,
      countryCode: this.countryCode,
      timeZone: this.timeZone,
      tenantKind: this.tenantKind,
    };
  }
}
/**
 * Exported class defining parameters and fields for tenant tree node model configurations.
 */
export class TenantTreeNodeModel {
  constructor(
    public readonly id: string | null, // null for "System" pseudo-tenant
    public readonly name: string,
    public readonly code: string,
    public readonly level: number,
    public readonly isActive: boolean,
    public readonly children: TenantTreeNodeModel[],
    public readonly description?: string,
    public readonly parentId?: string,
    public readonly editionName?: string,
    public readonly editionEndDate?: string,
    public readonly isSuspended?: boolean,
    public readonly suspensionType?: string,
    public readonly suspensionReason?: string,
    public readonly subscriptionStatus?: string,
    public readonly tenantKind?: string,
  ) {}
  static fromJson(json: TenantTreeNodeJson): TenantTreeNodeModel {
    return new TenantTreeNodeModel(
      json.id,
      json.name,
      json.code,
      json.level,
      json.isActive,
      (json.children || []).map((c) => TenantTreeNodeModel.fromJson(c)),
      json.description,
      json.parentId,
      json.editionName,
      json.editionEndDate,
      json.isSuspended,
      json.suspensionType,
      json.suspensionReason,
      json.subscriptionStatus,
      json.tenantKind,
    );
  }
  toJson(): TenantTreeNodeJson {
    return {
      id: this.id,
      name: this.name,
      code: this.code,
      level: this.level,
      isActive: this.isActive,
      isSuspended: this.isSuspended,
      suspensionType: this.suspensionType,
      suspensionReason: this.suspensionReason,
      description: this.description,
      parentId: this.parentId,
      editionName: this.editionName,
      editionEndDate: this.editionEndDate,
      subscriptionStatus: this.subscriptionStatus,
      tenantKind: this.tenantKind,
      children: this.children.map((c) => c.toJson()),
    };
  }
}
/**
 * Exported class defining parameters and fields for create tenant model configurations.
 */
export class CreateTenantModel {
  constructor(
    public readonly name: string,
    public readonly code: string,
    public readonly adminEmail: string,
    public readonly parentId?: string,
    public readonly description?: string,
    public readonly address?: string,
    public readonly adminUsername?: string,
    public readonly editionId?: string,
    public readonly subscriptionType?: string,
    public readonly currency?: string,
    public readonly promotionId?: string,
    public readonly promoCode?: string,
    public readonly skipPayment?: boolean,
    public readonly countryCode?: string,
    public readonly timeZone?: string,
    public readonly organizationType?: string,
    public readonly adminFirstName?: string,
    public readonly adminLastName?: string,
    public readonly adminPhoneNumber?: string,
    public readonly adminPhone?: string,
    public readonly adminCustomFieldValues?: Record<string, unknown>,
  ) {}
  toJson(): CreateTenantJson {
    return {
      name: this.name,
      code: this.code,
      parentTenantId: this.parentId,
      description: this.description,
      address: this.address,
      adminEmail: this.adminEmail,
      adminUsername: this.adminUsername,
      adminFirstName: this.adminFirstName,
      adminLastName: this.adminLastName,
      adminPhoneNumber: this.adminPhoneNumber,
      adminPhone: this.adminPhone,
      adminCustomFieldValues: this.adminCustomFieldValues,
      editionId: this.editionId,
      subscriptionType: this.subscriptionType,
      currency: this.currency,
      promotionId: this.promotionId,
      promoCode: this.promoCode,
      skipPayment: this.skipPayment,
      countryCode: this.countryCode,
      timeZone: this.timeZone,
      organizationType: this.organizationType,
    };
  }
}
/**
 * Exported class defining parameters and fields for update tenant model configurations.
 */
export class UpdateTenantModel {
  constructor(
    public readonly name?: string,
    public readonly description?: string,
    public readonly isActive?: boolean,
    public readonly address?: string,
  ) {}
  toJson(): UpdateTenantJson {
    return {
      name: this.name,
      description: this.description,
      isActive: this.isActive,
      address: this.address,
    };
  }
}
