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
import { PartyService } from "./party/src/data/services/PartyService";
import { PartyRepository } from "./party/src/data/repositories/PartyRepository";
import type { IPartyService } from "./party/src/domain/interfaces/IPartyService";
import type { IPartyRepository } from "./party/src/domain/interfaces/IPartyRepository";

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

// PartyRelationship
import { PartyRelationshipService } from "./party-relationship/src/data/services/PartyRelationshipService";
import { PartyRelationshipRepository } from "./party-relationship/src/data/repositories/PartyRelationshipRepository";
import type { IPartyRelationshipService } from "./party-relationship/src/domain/interfaces/IPartyRelationshipService";
import type { IPartyRelationshipRepository } from "./party-relationship/src/domain/interfaces/IPartyRelationshipRepository";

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
  // PartyRelationship
  partyRelationshipService: IPartyRelationshipService;
  partyRelationshipRepository: IPartyRelationshipRepository;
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
    const partyRelationshipService = new PartyRelationshipService(apiService);
    const contactPointService = new ContactPointService(apiService);
    const mergeCandidateService = new MergeCandidateService(apiService);
    const personProfileRepository = new PersonProfileRepository(personProfileService);
    const organizationProfileRepository = new OrganizationProfileRepository(organizationProfileService);
    const contactRoleRepository = new ContactRoleRepository(contactRoleService);
    const partyRelationshipRepository = new PartyRelationshipRepository(partyRelationshipService);
    const contactPointRepository = new ContactPointRepository(contactPointService);
    const mergeCandidateRepository = new MergeCandidateRepository(mergeCandidateService);
    const partyRepository = new PartyRepository(
      partyService,
      personProfileRepository,
      organizationProfileRepository,
      contactPointRepository,
      contactRoleRepository,
      partyRelationshipRepository,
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
      // PartyRelationship
      partyRelationshipService,
      partyRelationshipRepository,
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
  // PartyRelationship
  get partyRelationshipRepository() {
    return getPartyKernelContainer().partyRelationshipRepository;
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
