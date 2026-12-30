import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * ContactRelationship Submodule API Endpoints
 * Co-located with ContactRelationshipService according to SCRIPE frontend architecture rules.
 */
export const CONTACT_RELATIONSHIP_ENDPOINTS = {
  LIST: `${V1}/contact-relationships`,
  BY_ID: (id: string) => `${V1}/contact-relationships/${id}`,
  CREATE: `${V1}/contact-relationships`,
  UPDATE: (id: string) => `${V1}/contact-relationships/${id}`,
  DELETE: (id: string) => `${V1}/contact-relationships/${id}`,
} as const;
