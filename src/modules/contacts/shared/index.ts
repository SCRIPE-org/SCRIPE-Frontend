/**
 * Shared domain contracts barrel for cross-sub-module coordination inside Contacts.
 * Type-only re-exports avoid runtime coupling and preserve FE-018 sub-module boundaries.
 */
export type { PersonProfile } from "../person-profile/src/domain/entities/PersonProfile";
export type { IPersonProfileRepository } from "../person-profile/src/domain/interfaces/IPersonProfileRepository";
export type { OrganizationProfile } from "../organization-profile/src/domain/entities/OrganizationProfile";
export type { IOrganizationProfileRepository } from "../organization-profile/src/domain/interfaces/IOrganizationProfileRepository";
export type { ContactPoint } from "../contact-point/src/domain/entities/ContactPoint";
export type { IContactPointRepository } from "../contact-point/src/domain/interfaces/IContactPointRepository";
export type { ContactRole } from "../contact-role/src/domain/entities/ContactRole";
export type { IContactRoleRepository } from "../contact-role/src/domain/interfaces/IContactRoleRepository";
export type { ContactRelationship } from "../contact-relationship/src/domain/entities/ContactRelationship";
export type { IContactRelationshipRepository } from "../contact-relationship/src/domain/interfaces/IContactRelationshipRepository";
export type { MergeCandidate } from "../merge-candidate/src/domain/entities/MergeCandidate";
export type { IMergeCandidateRepository } from "../merge-candidate/src/domain/interfaces/IMergeCandidateRepository";
