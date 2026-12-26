/**
 * Contacts Module API Endpoints Barrel & Aggregator
 *
 * Each submodule defines its own co-located *.endpoints.ts file in src/data/services/.
 * This file aggregates them for module-level reference and backward compatibility.
 */
import { PARTY_ENDPOINTS } from "./contact/src/data/services/party.endpoints";
import { CONTACT_ENDPOINTS } from "./contact/src/data/services/contact.endpoints";
import { PERSON_PROFILE_ENDPOINTS } from "@modules/contacts/person-profile/src/data/services/person-profile.endpoints";
import { ORGANIZATION_PROFILE_ENDPOINTS } from "@modules/contacts/organization-profile/src/data/services/organization-profile.endpoints";
import { CONTACT_ROLE_ENDPOINTS } from "@modules/contacts/contact-role/src/data/services/contact-role.endpoints";
import { CONTACT_RELATIONSHIP_ENDPOINTS } from "@modules/contacts/contact-relationship/src/data/services/contact-relationship.endpoints";
import { CONTACT_POINT_ENDPOINTS } from "@modules/contacts/contact-point/src/data/services/contact-point.endpoints";
import { MERGE_CANDIDATE_ENDPOINTS } from "@modules/contacts/merge-candidate/src/data/services/merge-candidate.endpoints";

export const CONTACTS_ENDPOINTS = {
  CONTACTS: CONTACT_ENDPOINTS,
  PERSON_PROFILES: PERSON_PROFILE_ENDPOINTS,
  ORGANIZATION_PROFILES: ORGANIZATION_PROFILE_ENDPOINTS,
  CONTACT_ROLES: CONTACT_ROLE_ENDPOINTS,
  CONTACT_RELATIONSHIPS: CONTACT_RELATIONSHIP_ENDPOINTS,
  CONTACT_POINTS: CONTACT_POINT_ENDPOINTS,
  MERGE_CANDIDATES: MERGE_CANDIDATE_ENDPOINTS,
} as const;

export {
  PARTY_ENDPOINTS,
  CONTACT_ENDPOINTS,
  PERSON_PROFILE_ENDPOINTS,
  ORGANIZATION_PROFILE_ENDPOINTS,
  CONTACT_ROLE_ENDPOINTS,
  CONTACT_RELATIONSHIP_ENDPOINTS,
  CONTACT_POINT_ENDPOINTS,
  MERGE_CANDIDATE_ENDPOINTS,
};
