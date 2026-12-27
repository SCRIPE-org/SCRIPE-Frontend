/**
 * Identity Module — Permission Constants
 *
 * Covers: Admins, Roles, User Groups, Customer Accounts, Permissions,
 * Tenants, Tenant Settings, Identity Providers, OAuth Apps, Passkeys
 *
 * ⚠️ Named `permission-constants.ts` to avoid collision with the
 *    `permissions/` sub-module directory (which handles the CRUD UI
 *    for permission management).
 */
export const IDENTITY_PERMISSIONS = {
  // ── Admins ──────────────────────────────────────────────
  USERS_VIEW: "users.view",
  USERS_VIEW_DETAILS: "users.view_details",
  USERS_CREATE: "users.create",
  USERS_UPDATE: "users.update",
  USERS_DELETE: "users.delete",
  USERS_ASSIGN_ROLES: "users.assign_roles",
  USERS_RESET_PASSWORD: "users.reset_password",
  USERS_BULK_ACTIVATE: "users.bulk_activate",
  USERS_BULK_DEACTIVATE: "users.bulk_deactivate",
  USERS_BULK_DELETE: "users.bulk_delete",
  USERS_IMPERSONATE: "users.impersonate",
  USERS_TRANSFER: "users.transfer",
  USERS_IMPORT: "users.import",
  USERS_EXPORT: "users.export",

  // ── Profile ───────────────────────────────────────────────
  PROFILE_VIEW: "profile.view",
  PROFILE_UPDATE: "profile.update",

  // ── Roles ───────────────────────────────────────────────
  ROLES_VIEW: "roles.view",
  ROLES_CREATE: "roles.create",
  ROLES_UPDATE: "roles.update",
  ROLES_DELETE: "roles.delete",
  ROLES_MANAGE_PERMISSIONS: "roles.manage_permissions",
  ROLES_CLONE: "roles.clone",

  // ── User Groups ─────────────────────────────────────────
  USER_GROUPS_VIEW: "user_groups.view",
  USER_GROUPS_CREATE: "user_groups.create",
  USER_GROUPS_UPDATE: "user_groups.update",
  USER_GROUPS_DELETE: "user_groups.delete",

  // ── Users (Client Users) ────────────────────────────────
  CUSTOMER_ACCOUNTS_VIEW: "customer-accounts.view",
  CUSTOMER_ACCOUNTS_CREATE: "customer-accounts.create",
  CUSTOMER_ACCOUNTS_UPDATE: "customer-accounts.update",
  CUSTOMER_ACCOUNTS_DELETE: "customer-accounts.delete",
  CUSTOMER_ACCOUNTS_UNLOCK: "customer-accounts.unlock",
  CUSTOMER_ACCOUNTS_IMPORT: "customer-accounts.import",
  CUSTOMER_ACCOUNTS_EXPORT: "customer-accounts.export",
  CUSTOMER_ACCOUNTS_RESET_PASSWORD: "customer-accounts.reset_password",
  CUSTOMER_ACCOUNTS_IMPERSONATE: "customer-accounts.impersonate",
  CUSTOMER_ACCOUNTS_ASSIGN_GROUP: "customer-accounts.assign_group",

  // ── Permissions ─────────────────────────────────────────
  PERMISSIONS_VIEW: "permissions.view",

  // ── Tenants ─────────────────────────────────────────────
  TENANTS_VIEW: "tenants.view",
  TENANTS_VIEW_SELF: "tenants.view_self",
  TENANTS_VIEW_DETAILS: "tenants.view_details",
  TENANTS_VIEW_SUBTENANTS: "tenants.view_subTenants",
  TENANTS_DRILL_DOWN: "tenants.drill_down",
  TENANTS_VIEW_ADMINS: "tenants.view_admins",
  TENANTS_VIEW_ROLES: "tenants.view_roles",
  TENANTS_CREATE: "tenants.create",
  TENANTS_UPDATE: "tenants.update",
  TENANTS_DELETE: "tenants.delete",
  TENANTS_CASCADE_DELETE: "tenants.cascade_delete",
  TENANTS_MANAGE_QUOTAS: "tenants.manage_quotas",
  TENANTS_MANAGE_SETTINGS: "tenants.manage_settings",

  // ── Tenant Settings ─────────────────────────────────────
  TENANT_SETTINGS_VIEW: "tenant_settings.view",
  TENANT_SETTINGS_UPDATE: "tenant_settings.update",
  TENANT_SECURITY_POLICY_UPDATE: "tenant_security_policy.update",

  // ── Identity Providers ──────────────────────────────────
  IDENTITY_PROVIDERS_VIEW: "identity_providers.view",
  IDENTITY_PROVIDERS_CREATE: "identity_providers.create",
  IDENTITY_PROVIDERS_UPDATE: "identity_providers.update",
  IDENTITY_PROVIDERS_DELETE: "identity_providers.delete",

  // ── OAuth Applications ──────────────────────────────────
  OAUTH_APPS_VIEW: "oauth_apps.view",
  OAUTH_APPS_CREATE: "oauth_apps.create",
  OAUTH_APPS_UPDATE: "oauth_apps.update",
  OAUTH_APPS_DELETE: "oauth_apps.delete",

  // ── System ──────────────────────────────────────────────
  SYSTEM_IMPERSONATE: "system.impersonate",
  SYSTEM_MANAGE_SETTINGS: "system.manage_settings",
  SYSTEM_SECURITY_MANAGE: "system.security.manage",
  SYSTEM_SETTINGS_VIEW: "system_settings.view",
  SYSTEM_SETTINGS_UPDATE: "system_settings.update",

  // ── Identity Context (tenant-switch / scoped access / device sessions) ──
  IDENTITY_CONTEXT_SWITCH: "identity_context.switch",
  IDENTITY_CONTEXT_SCOPES_VIEW: "identity_context.scopes_view",
  IDENTITY_CONTEXT_SCOPES_MANAGE: "identity_context.scopes_manage",
  IDENTITY_CONTEXT_DEVICES_MANAGE: "identity_context.devices_manage",
} as const;
