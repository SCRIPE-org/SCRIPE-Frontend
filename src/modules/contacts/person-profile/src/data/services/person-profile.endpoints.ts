import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * PersonProfile Submodule API Endpoints
 * Co-located with PersonProfileService according to SCRIPE frontend architecture rules.
 */
export const PERSON_PROFILE_ENDPOINTS = {
  LIST: `${V1}/person-profiles`,
  BY_ID: (id: string) => `${V1}/person-profiles/${id}`,
  CREATE: `${V1}/person-profiles`,
  UPDATE: (id: string) => `${V1}/person-profiles/${id}`,
  DELETE: (id: string) => `${V1}/person-profiles/${id}`,
} as const;
