import type { PagedResult } from "@modules/identity/core/domain/types";
import type { UserGroup } from "../entities/UserGroup";
import type {
  CreateUserGroupRequest,
  UpdateUserGroupRequest,
  AddMembersRequest,
  SetGroupRolesRequest,
  SetGroupRestrictionsRequest,
} from "../entities/UserGroupRequests";

/**
 * Interface defining property specifications, keys types, and structural contract rules for user group list params.
 */
export interface UserGroupListParams {
  page: number;
  pageSize: number;
  search?: string;
  tenantId?: string;
  isActive?: boolean;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

/**
 * Repository layer implementing client request queries for i user group.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export interface IUserGroupRepository {
  getAll(params: UserGroupListParams): Promise<PagedResult<UserGroup>>;
  getCurrentTenantGroups(params: UserGroupListParams): Promise<PagedResult<UserGroup>>;
  getById(id: string): Promise<UserGroup>;
  getByTenantId(tenantId: string): Promise<UserGroup[]>;
  create(request: CreateUserGroupRequest): Promise<string>;
  createInCurrentTenant(request: Omit<CreateUserGroupRequest, "tenantId">): Promise<string>;
  update(id: string, request: UpdateUserGroupRequest): Promise<void>;
  delete(id: string, cascadeAdmins?: boolean): Promise<void>;
  addMembers(groupId: string, request: AddMembersRequest): Promise<void>;
  removeMember(groupId: string, adminId: string): Promise<void>;
  setRoles(groupId: string, request: SetGroupRolesRequest): Promise<void>;
  setRestrictions(groupId: string, request: SetGroupRestrictionsRequest): Promise<void>;
  toggleStatus(id: string, isActive: boolean, cascadeAdmins?: boolean): Promise<void>;
  bulkActivate(ids: string[], cascadeAdmins?: boolean): Promise<number>;
  bulkDeactivate(ids: string[], cascadeAdmins?: boolean): Promise<number>;
  bulkDelete(ids: string[], cascadeAdmins?: boolean): Promise<number>;
}
