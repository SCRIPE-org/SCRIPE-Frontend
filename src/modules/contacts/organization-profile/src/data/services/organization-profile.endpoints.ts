import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * OrganizationProfile Submodule API Endpoints
 * Co-located with OrganizationProfileService according to SCRIPE frontend architecture rules.
 */
export const ORGANIZATION_PROFILE_ENDPOINTS = {
  LIST: `${V1}/organization-profiles`,
  BY_ID: (id: string) => `${V1}/organization-profiles/${id}`,
  CREATE: `${V1}/organization-profiles`,
  UPDATE: (id: string) => `${V1}/organization-profiles/${id}`,
  DELETE: (id: string) => `${V1}/organization-profiles/${id}`,
} as const;
