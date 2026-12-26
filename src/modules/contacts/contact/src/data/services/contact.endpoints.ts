import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Contacts Aggregate API Endpoints (formerly Contact)
 * Co-located with ContactService according to SCRIPE frontend architecture rules.
 * Untyped POST /contacts is retired (ADR-P03-08); creation uses /people or /organizations.
 */
export const CONTACT_ENDPOINTS = {
  LIST: `${V1}/contacts`,
  BY_ID: (id: string) => `${V1}/contacts/${id}`,
  PROFILE: (id: string) => `${V1}/contacts/${id}/profile`,
  ORGANIZATIONS: `${V1}/contacts/organizations`,
  PEOPLE: `${V1}/contacts/people`,
  PEOPLE_LOOKUP: `${V1}/contacts/people/lookup`,
  ORGANIZATIONS_LOOKUP: `${V1}/contacts/organizations/lookup`,
  INTEGRITY_AUDIT: `${V1}/contacts/integrity-audit`,
  UPDATE: (id: string) => `${V1}/contacts/${id}`,
  PERSON_UPDATE: (id: string) => `${V1}/contacts/people/${id}`,
  ORGANIZATION_UPDATE: (id: string) => `${V1}/contacts/organizations/${id}`,
  DELETE: (id: string) => `${V1}/contacts/${id}`,
} as const;
