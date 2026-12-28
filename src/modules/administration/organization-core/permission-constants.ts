/**
 * OrganizationCore Module Permissions
 *
 * Canonical permission constants aligned 1:1 with backend OrganizationCorePermissionProvider.
 */
export const ORGANIZATION_CORE_PERMISSIONS = {
  LEGAL_ENTITY_VIEW: "legal-entities.view",
  LEGAL_ENTITY_CREATE: "legal-entities.create",
  LEGAL_ENTITY_UPDATE: "legal-entities.update",
  LEGAL_ENTITY_DELETE: "legal-entities.delete",
  BUSINESS_UNIT_VIEW: "business-units.view",
  BUSINESS_UNIT_CREATE: "business-units.create",
  BUSINESS_UNIT_UPDATE: "business-units.update",
  BUSINESS_UNIT_DELETE: "business-units.delete",
  BRANCH_VIEW: "branches.view",
  BRANCH_CREATE: "branches.create",
  BRANCH_UPDATE: "branches.update",
  BRANCH_DELETE: "branches.delete",
  BRANCH_SCOPE_OVERRIDE: "branches.scope-override",
  DEPARTMENT_VIEW: "departments.view",
  DEPARTMENT_CREATE: "departments.create",
  DEPARTMENT_UPDATE: "departments.update",
  DEPARTMENT_DELETE: "departments.delete",
  TEAM_VIEW: "teams.view",
  TEAM_CREATE: "teams.create",
  TEAM_UPDATE: "teams.update",
  TEAM_DELETE: "teams.delete",
} as const;
