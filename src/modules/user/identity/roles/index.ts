/**
 * Role Submodule Public Exports
 */

// Views
export { RolesView } from "./src/presentation/views/RolesView";

// ViewModels
export { useRolesViewModel } from "./src/presentation/viewmodels/useRolesViewModel";

// Entities
export { Role } from "./src/domain/entities/Role";
export {
  getRoleLandingFields,
  getRoleEditInitialValues,
  type RoleLandingFieldsContext,
} from "./src/presentation/views/rolesFormFields";
export type {
  RoleProps,
  RolePermission,
  // Keep backward compatibility aliases
  RoleData,
  RolePermissionData,
} from "./src/domain/entities/Role";
export type {
  CreateRoleRequest,
  UpdateRoleRequest,
  AssignPermissionsRequest,
  CloneRoleRequest,
  DeleteRoleRequest,
  RoleTemplate,
  CreateRoleFromTemplateRequest,
} from "./src/domain/entities/RoleRequests";
export { RoleWorkspaceEntryPolicy } from "./src/domain/entities/RoleWorkspaceEntryPolicy";
export type {
  RoleWorkspaceEntryPolicyData,
  UpsertRoleWorkspaceEntryInput,
} from "./src/domain/entities/RoleWorkspaceEntryPolicy";

// Interfaces
export type { IRoleRepository, RoleListParams } from "./src/domain/interfaces/IRoleRepository";

// Services (for DI)
export { RoleService } from "./src/data/services/RoleService";
export type {
  IRoleService,
  ServiceRoleListParams,
  RoleListResult,
} from "./src/domain/interfaces/IRoleService";
