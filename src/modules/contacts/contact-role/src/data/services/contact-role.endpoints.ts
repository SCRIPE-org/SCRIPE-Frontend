import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * ContactRole Submodule API Endpoints
 * Co-located with ContactRoleService according to SCRIPE frontend architecture rules.
 */
export const CONTACT_ROLE_ENDPOINTS = {
  LIST: `${V1}/contact-roles`,
  BY_ID: (id: string) => `${V1}/contact-roles/${id}`,
  CREATE: `${V1}/contact-roles`,
  UPDATE: (id: string) => `${V1}/contact-roles/${id}`,
  DELETE: (id: string) => `${V1}/contact-roles/${id}`,
} as const;
