import { V1 } from "@/core/config/api-endpoints/_shared";

export const TEAM_ENDPOINTS = {
  LIST: `${V1}/Teams`,
  BY_ID: (id: string) => `${V1}/Teams/${encodeURIComponent(id)}`,
  CREATE: `${V1}/Teams`,
  UPDATE: (id: string) => `${V1}/Teams/${encodeURIComponent(id)}`,
  DELETE: (id: string) => `${V1}/Teams/${encodeURIComponent(id)}`,
  MEMBERS: (id: string) => `${V1}/Teams/${encodeURIComponent(id)}/members`,
  UPSERT_MEMBER: (id: string) => `${V1}/Teams/${encodeURIComponent(id)}/members`,
  REVOKE_MEMBER: (id: string, adminId: string) =>
    `${V1}/Teams/${encodeURIComponent(id)}/members/${encodeURIComponent(adminId)}`,
  CURRENT_TENANT_ADMINS: `${V1}/admins/current-tenant`,
  TENANT_ADMINS: (tenantId: string) => `${V1}/Admins/byTenantId/${encodeURIComponent(tenantId)}`,
} as const;
