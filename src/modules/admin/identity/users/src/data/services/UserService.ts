/**
 * User Service
 *
 * Handles all API calls for the User module.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 *
 * @module users/data
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import {
  UserModel,
  type UserJson,
  type UserListResponseJson,
  type UserRoleJson,
  type CreateUserJson,
  type UpdateUserJson,
  type AssignRoleJson,
  type ResetUserMfaJson,
  type BulkUsersFilterJson,
} from "../models/UserModel";
import type {
  IUserService,
  ServiceUserListParams,
  UserListResult,
} from "../../domain/interfaces/IUserService";
import { USER_ENDPOINTS } from "./users.endpoints";

/**
 * Http API network service for admin.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export class UserService implements IUserService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: ServiceUserListParams): Promise<UserListResult> {
    const url = buildUrl(USER_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      isActive: params.isActive,
      sortBy: params.sortBy,
      sortDirection: params.sortDirection,
    });

    const response = await this.api.get<UserListResponseJson>(url);

    return {
      items: response.items.map((json) => UserModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getByTenantId(tenantId: string, params: ServiceUserListParams): Promise<UserListResult> {
    const url = buildUrl(USER_ENDPOINTS.BY_TENANT_ID(tenantId), {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      isActive: params.isActive,
      sortBy: params.sortBy,
      sortDirection: params.sortDirection,
    });

    const response = await this.api.get<UserListResponseJson>(url);

    return {
      items: response.items.map((json) => UserModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getCurrentTenantUsers(params: ServiceUserListParams): Promise<UserListResult> {
    const url = buildUrl(USER_ENDPOINTS.CURRENT_TENANT, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      isActive: params.isActive,
      sortBy: params.sortBy,
      sortDirection: params.sortDirection,
    });

    const response = await this.api.get<UserListResponseJson>(url);

    return {
      items: response.items.map((json) => UserModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<UserModel> {
    const json = await this.api.get<UserJson>(USER_ENDPOINTS.BY_ID(id));
    return UserModel.fromJson(json);
  }

  async create(json: CreateUserJson): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(USER_ENDPOINTS.CREATE, json);
  }

  async createInCurrentTenant(json: Omit<CreateUserJson, "tenantId">): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(USER_ENDPOINTS.CREATE_IN_CURRENT_TENANT, json);
  }

  async update(id: string, json: UpdateUserJson): Promise<void> {
    await this.api.put(USER_ENDPOINTS.UPDATE(id), json);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(USER_ENDPOINTS.DELETE(id));
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    await this.api.patch(USER_ENDPOINTS.SET_ACTIVE(id), isActive);
  }

  async assignRole(userId: string, json: AssignRoleJson): Promise<void> {
    await this.api.post(USER_ENDPOINTS.ROLES(userId), json);
  }

  async removeRole(userId: string, roleId: string, tenantId?: string): Promise<void> {
    const url = buildUrl(USER_ENDPOINTS.REMOVE_ROLE(userId, roleId), {
      tenantId,
    });
    await this.api.delete(url);
  }

  async syncRoles(
    userId: string,
    assignments: import("../models/UserModel").SyncRoleAssignmentJson[],
    scopeTenantId?: string,
  ): Promise<void> {
    await this.api.post(USER_ENDPOINTS.SYNC_ROLES(userId), { assignments, scopeTenantId });
  }

  async getRoles(userId: string): Promise<UserRoleJson[]> {
    return this.api.get<UserRoleJson[]>(USER_ENDPOINTS.ROLES(userId));
  }

  async resetPassword(id: string, reason?: string): Promise<void> {
    const trimmedReason = reason?.trim();
    await this.api.post(
      USER_ENDPOINTS.RESET_PASSWORD(id),
      trimmedReason ? { reason: trimmedReason } : {},
    );
  }

  async resetMfa(id: string, json: ResetUserMfaJson): Promise<void> {
    const trimmedReason = json.reason?.trim();
    await this.api.post(USER_ENDPOINTS.RESET_MFA(id), {
      ...(trimmedReason ? { reason: trimmedReason } : {}),
      revokePasskeys: json.revokePasskeys,
    });
  }

  async changePassword(id: string, currentPassword: string, newPassword: string): Promise<void> {
    await this.api.post(USER_ENDPOINTS.CHANGE_PASSWORD(id), {
      currentPassword,
      newPassword,
    });
  }

  async bulkActivate(ids: string[]): Promise<number> {
    return this.api.post<number>(USER_ENDPOINTS.BULK.ACTIVATE, ids);
  }

  async bulkDeactivate(ids: string[]): Promise<number> {
    return this.api.post<number>(USER_ENDPOINTS.BULK.DEACTIVATE, ids);
  }

  async bulkDelete(ids: string[]): Promise<number> {
    return this.api.post<number>(USER_ENDPOINTS.BULK.DELETE, ids);
  }

  async bulkActivateAll(filter: BulkUsersFilterJson): Promise<number> {
    return this.api.post<number>(USER_ENDPOINTS.BULK.ACTIVATE_ALL, filter);
  }

  async bulkDeactivateAll(filter: BulkUsersFilterJson): Promise<number> {
    return this.api.post<number>(USER_ENDPOINTS.BULK.DEACTIVATE_ALL, filter);
  }

  async bulkDeleteAll(filter: BulkUsersFilterJson): Promise<number> {
    return this.api.post<number>(USER_ENDPOINTS.BULK.DELETE_ALL, filter);
  }

  async transfer(
    id: string,
    json: import("../models/UserModel").TransferUserJson,
  ): Promise<void> {
    await this.api.post(USER_ENDPOINTS.TRANSFER(id), json);
  }

  async transferProtection(targetUserId: string): Promise<void> {
    await this.api.post(USER_ENDPOINTS.TRANSFER_PROTECTION, { targetUserId });
  }

  async resendSetupEmail(userId: string): Promise<void> {
    await this.api.post(USER_ENDPOINTS.RESEND_SETUP_EMAIL, { userId });
  }
}
