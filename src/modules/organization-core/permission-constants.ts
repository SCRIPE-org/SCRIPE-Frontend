/**
 * OrganizationCore Module Permissions
 *
 * Keys MUST match the backend OrganizationCore permission keys
 * ({resource}.{action}, kebab-case plural) exactly for permission parity.
 */
export const ORGANIZATION_CORE_PERMISSIONS = {
  DEPARTMENT_VIEW: "departments.view",
  DEPARTMENT_CREATE: "departments.create",
  DEPARTMENT_UPDATE: "departments.update",
  DEPARTMENT_DELETE: "departments.delete",
  BRANCH_VIEW: "branches.view",
} as const;
