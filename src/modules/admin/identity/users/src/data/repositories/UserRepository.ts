/**
 * User Repository Implementation
 *
 * Implements IUserRepository using the UserService.
 * Uses UserMapper to convert between Models (DTOs) and Entities.
 *
 * Clean Architecture Pattern:
 * - Service handles API calls, returns Models
 * - Repository uses Mapper to convert to Entities
 * - ViewModel uses Repository, works with Entities
 */
import type { IUserRepository, UserListParams } from "../../domain/interfaces/IUserRepository";
import type { IUserService } from "../../domain/interfaces/IUserService";
import { User, type UserRoleData } from "../../domain/entities/User";
import { UserMapper } from "../mappers/UserMapper";
import type {
  CreateUserRequest,
  UpdateUserRequest,
  AssignRoleRequest,
  ResetUserMfaRequest,
  BulkUsersFilterRequest,
  TransferUserRequest,
  TransferProtectionRequest,
} from "../../domain/entities/UserRequests";
import type { PagedResult } from "@modules/identity/core/domain/types";

/**
 * Repository layer implementing client request queries for admin.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly service: IUserService) {}

  async getAll(params: UserListParams): Promise<PagedResult<User>> {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => UserMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getByTenantId(tenantId: string, params: UserListParams): Promise<PagedResult<User>> {
    const result = await this.service.getByTenantId(tenantId, params);

    return {
      items: result.items.map((model) => UserMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getCurrentTenantUsers(params: UserListParams): Promise<PagedResult<User>> {
    const result = await this.service.getCurrentTenantUsers(params);

    return {
      items: result.items.map((model) => UserMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<User> {
    const model = await this.service.getById(id);
    return UserMapper.toEntity(model);
  }

  async create(request: CreateUserRequest): Promise<string> {
    const model = UserMapper.toCreateModel(request);
    const response = await this.service.create(model.toJson());
    return response.id;
  }

  async createInCurrentTenant(request: Omit<CreateUserRequest, "tenantId">): Promise<string> {
    const model = UserMapper.toCreateModel(request as CreateUserRequest);
    const response = await this.service.createInCurrentTenant(model.toJson());
    return response.id;
  }

  async update(id: string, request: UpdateUserRequest): Promise<void> {
    const model = UserMapper.toUpdateModel(request);
    await this.service.update(id, model.toJson());
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    await this.service.setActive(id, isActive);
  }

  async assignRole(userId: string, request: AssignRoleRequest): Promise<void> {
    await this.service.assignRole(userId, {
      roleId: request.roleId,
      tenantId: request.tenantId,
      expiresAt: request.expiresAt,
      inheritToChildren: request.inheritToChildren,
    });
  }

  async removeRole(userId: string, roleId: string, tenantId?: string): Promise<void> {
    await this.service.removeRole(userId, roleId, tenantId);
  }

  async syncRoles(
    userId: string,
    assignments: import("../../domain/interfaces/IUserRepository").SyncRoleAssignment[],
    scopeTenantId?: string,
  ): Promise<void> {
    await this.service.syncRoles(userId, assignments, scopeTenantId);
  }

  async getRoles(userId: string): Promise<UserRoleData[]> {
    const roles = await this.service.getRoles(userId);
    return UserMapper.toRoleDataList(roles);
  }

  async resetPassword(id: string, reason?: string): Promise<void> {
    await this.service.resetPassword(id, reason);
  }

  async resetMfa(id: string, request: ResetUserMfaRequest): Promise<void> {
    await this.service.resetMfa(id, {
      reason: request.reason,
      revokePasskeys: request.revokePasskeys,
    });
  }

  async changePassword(id: string, currentPassword: string, newPassword: string): Promise<void> {
    await this.service.changePassword(id, currentPassword, newPassword);
  }

  async bulkActivate(ids: string[]): Promise<number> {
    return this.service.bulkActivate(ids);
  }

  async bulkDeactivate(ids: string[]): Promise<number> {
    return this.service.bulkDeactivate(ids);
  }

  async bulkDelete(ids: string[]): Promise<number> {
    return this.service.bulkDelete(ids);
  }

  async bulkActivateAll(filter: BulkUsersFilterRequest): Promise<number> {
    return this.service.bulkActivateAll(filter);
  }

  async bulkDeactivateAll(filter: BulkUsersFilterRequest): Promise<number> {
    return this.service.bulkDeactivateAll(filter);
  }

  async bulkDeleteAll(filter: BulkUsersFilterRequest): Promise<number> {
    return this.service.bulkDeleteAll(filter);
  }

  async transfer(id: string, request: TransferUserRequest): Promise<void> {
    return this.service.transfer(id, {
      targetTenantId: request.targetTenantId,
      targetRoleId: request.targetRoleId,
    });
  }

  async transferProtection(request: TransferProtectionRequest): Promise<void> {
    return this.service.transferProtection(request.targetUserId);
  }

  async resendSetupEmail(userId: string): Promise<void> {
    return this.service.resendSetupEmail(userId);
  }
}
