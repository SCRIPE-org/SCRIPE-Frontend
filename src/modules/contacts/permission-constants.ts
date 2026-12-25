/**
 * Contacts Module Permissions (formerly PartyKernel)
 *
 * Covers: Contact, PersonProfile, OrganizationProfile, ContactRole,
 * ContactRelationship, ContactPoint, ContactMergeCandidate.
 *
 * Keys MUST match the backend ContactsPermissionProvider resource keys
 * ({resource}.{action}, kebab-case plural) exactly for permission parity.
 * JS constant keys use singular CONTACT_* to avoid collision with
 * CRM_PERMISSIONS.CONTACTS_* (which govern /crm/contacts).
 */
export const CONTACTS_PERMISSIONS = {
  // ── Contacts ────────────────────────────────────────────
  CONTACT_VIEW: "contacts.view",
  CONTACT_CREATE: "contacts.create",
  CONTACT_UPDATE: "contacts.update",
  CONTACT_DELETE: "contacts.delete",
  CONTACT_AUDIT: "contacts.audit",
  CONTACT_IMPORT: "contacts.import",
  CONTACT_EXPORT: "contacts.export",

  // ── Person Profiles ─────────────────────────────────────
  PERSON_PROFILE_VIEW: "person-profiles.view",
  PERSON_PROFILE_CREATE: "person-profiles.create",
  PERSON_PROFILE_UPDATE: "person-profiles.update",
  PERSON_PROFILE_DELETE: "person-profiles.delete",
  PERSON_PROFILE_IMPORT: "person-profiles.import",
  PERSON_PROFILE_EXPORT: "person-profiles.export",

  // ── Organization Profiles ───────────────────────────────
  ORGANIZATION_PROFILE_VIEW: "organization-profiles.view",
  ORGANIZATION_PROFILE_CREATE: "organization-profiles.create",
  ORGANIZATION_PROFILE_UPDATE: "organization-profiles.update",
  ORGANIZATION_PROFILE_DELETE: "organization-profiles.delete",
  ORGANIZATION_PROFILE_IMPORT: "organization-profiles.import",
  ORGANIZATION_PROFILE_EXPORT: "organization-profiles.export",

  // ── Contact Roles ───────────────────────────────────────
  CONTACT_ROLE_VIEW: "contact-roles.view",
  CONTACT_ROLE_CREATE: "contact-roles.create",
  CONTACT_ROLE_UPDATE: "contact-roles.update",
  CONTACT_ROLE_DELETE: "contact-roles.delete",

  // ── Contact Relationships ───────────────────────────────
  CONTACT_RELATIONSHIP_VIEW: "contact-relationships.view",
  CONTACT_RELATIONSHIP_CREATE: "contact-relationships.create",
  CONTACT_RELATIONSHIP_UPDATE: "contact-relationships.update",
  CONTACT_RELATIONSHIP_DELETE: "contact-relationships.delete",

  // ── Contact Points ──────────────────────────────────────
  CONTACT_POINT_VIEW: "contact-points.view",
  CONTACT_POINT_CREATE: "contact-points.create",
  CONTACT_POINT_UPDATE: "contact-points.update",
  CONTACT_POINT_DELETE: "contact-points.delete",
  CONTACT_POINT_IMPORT: "contact-points.import",
  CONTACT_POINT_EXPORT: "contact-points.export",

  // ── Merge Candidates ────────────────────────────────────
  MERGE_CANDIDATE_VIEW: "merge-candidates.view",
  MERGE_CANDIDATE_CREATE: "merge-candidates.create",
  MERGE_CANDIDATE_UPDATE: "merge-candidates.update",
  MERGE_CANDIDATE_DELETE: "merge-candidates.delete",
} as const;
