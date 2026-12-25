import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Documentation for module export
 */
export const ADMIN_ENDPOINTS = {
  LIST: `${V1}/users`,
  BY_ID: (id: string) => `${V1}/users/${id}`,
  BY_TENANT_ID: (tenantId: string) => `${V1}/users/byTenantId/${tenantId}`,
  CURRENT_TENANT: `${V1}/users/current-tenant`,
  CREATE: `${V1}/users`,
  CREATE_IN_CURRENT_TENANT: `${V1}/users/current-tenant`,
  UPDATE: (id: string) => `${V1}/users/${id}`,
  DELETE: (id: string) => `${V1}/users/${id}`,
  SET_ACTIVE: (id: string) => `${V1}/users/${id}/active`,
  ROLES: (id: string) => `${V1}/users/${id}/roles`,
  REMOVE_ROLE: (adminId: string, roleId: string) => `${V1}/users/${adminId}/roles/${roleId}`,
  RESET_PASSWORD: (id: string) => `${V1}/users/${id}/reset-password`,
  RESET_MFA: (id: string) => `${V1}/users/${id}/reset-mfa`,
  CHANGE_PASSWORD: (id: string) => `${V1}/users/${id}/change-password`,
  BULK: {
    ACTIVATE: `${V1}/users/bulk/activate`,
    DEACTIVATE: `${V1}/users/bulk/deactivate`,
    DELETE: `${V1}/users/bulk/delete`,
    ACTIVATE_ALL: `${V1}/users/bulk/activate-all`,
    DEACTIVATE_ALL: `${V1}/users/bulk/deactivate-all`,
    DELETE_ALL: `${V1}/users/bulk/delete-all`,
  },
  TRANSFER: (id: string) => `${V1}/users/${id}/transfer`,
  TRANSFER_PROTECTION: `${V1}/users/transfer-protection`,
  SYNC_ROLES: (id: string) => `${V1}/users/${id}/roles/sync`,
  RESEND_SETUP_EMAIL: `${V1}/account-setup/resend`,
} as const;
