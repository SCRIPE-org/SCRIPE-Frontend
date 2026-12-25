/**
 * PartyKernel Module DI Container
 *
 * Provides dependency injection for the PartyKernel module.
 *
 * Clean Architecture Pattern:
 * - Services wrap IApiService (API calls only)
 * - Repositories use Services and map Models → Entities
 * - ViewModels use Repositories
 */
import { getModuleApiService } from "@/core/services/api-factory";

// Party
import { PartyService } from "./contact/src/data/services/PartyService";
import { PartyRepository } from "./contact/src/data/repositories/PartyRepository";
import type { IPartyService } from "./contact/src/domain/interfaces/IPartyService";
import type { IPartyRepository } from "./contact/src/domain/interfaces/IPartyRepository";

// PersonProfile
import { PersonProfileService } from "@modules/contacts/person-profile/src/data/services/PersonProfileService";
import { PersonProfileRepository } from "@modules/contacts/person-profile/src/data/repositories/PersonProfileRepository";
import type { IPersonProfileService } from "@modules/contacts/person-profile/src/domain/interfaces/IPersonProfileService";
import type { IPersonProfileRepository } from "@modules/contacts/person-profile/src/domain/interfaces/IPersonProfileRepository";

// OrganizationProfile
import { OrganizationProfileService } from "@modules/contacts/organization-profile/src/data/services/OrganizationProfileService";
import { OrganizationProfileRepository } from "@modules/contacts/organization-profile/src/data/repositories/OrganizationProfileRepository";
import type { IOrganizationProfileService } from "@modules/contacts/organization-profile/src/domain/interfaces/IOrganizationProfileService";
import type { IOrganizationProfileRepository } from "@modules/contacts/organization-profile/src/domain/interfaces/IOrganizationProfileRepository";

// ContactRole
import { ContactRoleService } from "@modules/contacts/contact-role/src/data/services/ContactRoleService";
import { ContactRoleRepository } from "@modules/contacts/contact-role/src/data/repositories/ContactRoleRepository";
import type { IContactRoleService } from "@modules/contacts/contact-role/src/domain/interfaces/IContactRoleService";
import type { IContactRoleRepository } from "@modules/contacts/contact-role/src/domain/interfaces/IContactRoleRepository";

// ContactRelationship
import { ContactRelationshipService } from "@modules/contacts/contact-relationship/src/data/services/ContactRelationshipService";
import { ContactRelationshipRepository } from "@modules/contacts/contact-relationship/src/data/repositories/ContactRelationshipRepository";
import type { IContactRelationshipService } from "@modules/contacts/contact-relationship/src/domain/interfaces/IContactRelationshipService";
import type { IContactRelationshipRepository } from "@modules/contacts/contact-relationship/src/domain/interfaces/IContactRelationshipRepository";

// ContactPoint
import { ContactPointService } from "@modules/contacts/contact-point/src/data/services/ContactPointService";
import { ContactPointRepository } from "@modules/contacts/contact-point/src/data/repositories/ContactPointRepository";
import type { IContactPointService } from "@modules/contacts/contact-point/src/domain/interfaces/IContactPointService";
import type { IContactPointRepository } from "@modules/contacts/contact-point/src/domain/interfaces/IContactPointRepository";

// MergeCandidate
import { MergeCandidateService } from "@modules/contacts/merge-candidate/src/data/services/MergeCandidateService";
import { MergeCandidateRepository } from "@modules/contacts/merge-candidate/src/data/repositories/MergeCandidateRepository";
import type { IMergeCandidateService } from "@modules/contacts/merge-candidate/src/domain/interfaces/IMergeCandidateService";
import type { IMergeCandidateRepository } from "@modules/contacts/merge-candidate/src/domain/interfaces/IMergeCandidateRepository";

export interface PartyKernelContainer {
  // Party
  partyService: IPartyService;
  partyRepository: IPartyRepository;
  // PersonProfile
  personProfileService: IPersonProfileService;
  personProfileRepository: IPersonProfileRepository;
  // OrganizationProfile
  organizationProfileService: IOrganizationProfileService;
  organizationProfileRepository: IOrganizationProfileRepository;
  // ContactRole
  contactRoleService: IContactRoleService;
  contactRoleRepository: IContactRoleRepository;
  // ContactRelationship
  contactRelationshipService: IContactRelationshipService;
  contactRelationshipRepository: IContactRelationshipRepository;
  // ContactPoint
  contactPointService: IContactPointService;
  contactPointRepository: IContactPointRepository;
  // MergeCandidate
  mergeCandidateService: IMergeCandidateService;
  mergeCandidateRepository: IMergeCandidateRepository;
}

let _container: PartyKernelContainer | null = null;

/**
 * Get the PartyKernel container (lazy initialization)
 */
export function getPartyKernelContainer(): PartyKernelContainer {
  if (!_container) {
    const apiService = getModuleApiService("CONTACTS");

    // Create Service (wraps IApiService)
    const partyService = new PartyService(apiService);
    const personProfileService = new PersonProfileService(apiService);
    const organizationProfileService = new OrganizationProfileService(apiService);
    const contactRoleService = new ContactRoleService(apiService);
    const contactRelationshipService = new ContactRelationshipService(apiService);
    const contactPointService = new ContactPointService(apiService);
    const mergeCandidateService = new MergeCandidateService(apiService);
    const personProfileRepository = new PersonProfileRepository(personProfileService);
    const organizationProfileRepository = new OrganizationProfileRepository(organizationProfileService);
    const contactRoleRepository = new ContactRoleRepository(contactRoleService);
    const contactRelationshipRepository = new ContactRelationshipRepository(contactRelationshipService);
    const contactPointRepository = new ContactPointRepository(contactPointService);
    const mergeCandidateRepository = new MergeCandidateRepository(mergeCandidateService);
    const partyRepository = new PartyRepository(
      partyService,
      personProfileRepository,
      organizationProfileRepository,
      contactPointRepository,
      contactRoleRepository,
      contactRelationshipRepository,
      mergeCandidateRepository,
    );

    _container = {
      // Party
      partyService,
      partyRepository,
      // PersonProfile
      personProfileService,
      personProfileRepository,
      // OrganizationProfile
      organizationProfileService,
      organizationProfileRepository,
      // ContactRole
      contactRoleService,
      contactRoleRepository,
      // ContactRelationship
      contactRelationshipService,
      contactRelationshipRepository,
      // ContactPoint
      contactPointService,
      contactPointRepository,
      // MergeCandidate
      mergeCandidateService,
      mergeCandidateRepository,
    };
  }

  return _container;
}

/**
 * PartyKernel container accessor (for use in components)
 */
export const partyKernelContainer = {
  // Party
  get partyRepository() {
    return getPartyKernelContainer().partyRepository;
  },
  // PersonProfile
  get personProfileRepository() {
    return getPartyKernelContainer().personProfileRepository;
  },
  // OrganizationProfile
  get organizationProfileRepository() {
    return getPartyKernelContainer().organizationProfileRepository;
  },
  // ContactRole
  get contactRoleRepository() {
    return getPartyKernelContainer().contactRoleRepository;
  },
  // ContactRelationship
  get contactRelationshipRepository() {
    return getPartyKernelContainer().contactRelationshipRepository;
  },
  // ContactPoint
  get contactPointRepository() {
    return getPartyKernelContainer().contactPointRepository;
  },
  // MergeCandidate
  get mergeCandidateRepository() {
    return getPartyKernelContainer().mergeCandidateRepository;
  },
};
