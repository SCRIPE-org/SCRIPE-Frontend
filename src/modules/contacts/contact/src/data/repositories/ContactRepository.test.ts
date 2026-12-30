import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContactRepository } from "./ContactRepository";
import { ContactModel } from "../models/ContactModel";
import { PersonProfile } from "@modules/contacts/person-profile/src/domain/entities/PersonProfile";
import { ContactPoint } from "@modules/contacts/contact-point/src/domain/entities/ContactPoint";
import { ContactRole } from "@modules/contacts/contact-role/src/domain/entities/ContactRole";
import { ContactRelationship } from "@modules/contacts/contact-relationship/src/domain/entities/ContactRelationship";
import { MergeCandidate } from "@modules/contacts/merge-candidate/src/domain/entities/MergeCandidate";
import type { IContactService } from "../../domain/interfaces/IContactService";
import type { IPersonProfileRepository } from "@modules/contacts/person-profile/src/domain/interfaces/IPersonProfileRepository";
import type { IOrganizationProfileRepository } from "@modules/contacts/organization-profile/src/domain/interfaces/IOrganizationProfileRepository";
import type { IContactPointRepository } from "@modules/contacts/contact-point/src/domain/interfaces/IContactPointRepository";
import type { IContactRoleRepository } from "@modules/contacts/contact-role/src/domain/interfaces/IContactRoleRepository";
import type { IContactRelationshipRepository } from "@modules/contacts/contact-relationship/src/domain/interfaces/IContactRelationshipRepository";
import type { IMergeCandidateRepository } from "@modules/contacts/merge-candidate/src/domain/interfaces/IMergeCandidateRepository";

describe("ContactRepository", () => {
  const contactService = {
    getAll: vi.fn(),
    getById: vi.fn(),
    getProfile: vi.fn(),
    createPerson: vi.fn(),
    createOrganization: vi.fn(),
    lookupPeople: vi.fn(),
    lookupOrganizations: vi.fn(),
    update: vi.fn(),
    updatePerson: vi.fn(),
    updateOrganization: vi.fn(),
    delete: vi.fn(),
  };

  const personRepo = {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const organizationRepo = {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const contactPointRepo = {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const roleRepo = {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const relationshipRepo = {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const mergeCandidateRepo = {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  let repository: ContactRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new ContactRepository(
      contactService as unknown as IContactService,
      personRepo as unknown as IPersonProfileRepository,
      organizationRepo as unknown as IOrganizationProfileRepository,
      contactPointRepo as unknown as IContactPointRepository,
      roleRepo as unknown as IContactRoleRepository,
      relationshipRepo as unknown as IContactRelationshipRepository,
      mergeCandidateRepo as unknown as IMergeCandidateRepository,
    );
  });

  describe("getAll", () => {
    it("returns paginated contacts and respects type filtering", async () => {
      contactService.getAll.mockResolvedValue({
        items: [
          new ContactModel("p1", "Person", "Nora Al-Mansoor", "2026-01-01T00:00:00Z"),
          new ContactModel("p2", "Organization", "Al-Hilal Academy", "2026-01-02T00:00:00Z"),
        ],
        totalCount: 2,
        page: 1,
        pageSize: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });

      const allResult = await repository.getAll({ page: 1, pageSize: 20, type: "all" });
      expect(allResult.items).toHaveLength(2);

      const peopleResult = await repository.getAll({ page: 1, pageSize: 20, type: "Person" });
      expect(peopleResult.items).toHaveLength(1);
      expect(peopleResult.items[0].displayName).toBe("Nora Al-Mansoor");
      expect(peopleResult.items[0].isPerson).toBe(true);

      const orgResult = await repository.getAll({ page: 1, pageSize: 20, type: "Organization" });
      expect(orgResult.items).toHaveLength(1);
      expect(orgResult.items[0].displayName).toBe("Al-Hilal Academy");
      expect(orgResult.items[0].isOrganization).toBe(true);
    });
  });

  describe("createPerson", () => {
    it("creates person atomically via backend endpoint with contact points", async () => {
      contactService.createPerson.mockResolvedValue({ id: "person-contact-1" });
      contactPointRepo.create.mockResolvedValue({ id: "cp-1" });

      const contactId = await repository.createPerson({
        fullName: "Dr. Fatima Zahra Al-Sayed",
        phone: "+966501234567",
        email: "fatima.zahra@scripe.com",
      });

      expect(contactId).toBe("person-contact-1");
      expect(contactService.createPerson).toHaveBeenCalledWith(
        {
          fullName: "Dr. Fatima Zahra Al-Sayed",
          displayName: "Dr. Fatima Zahra Al-Sayed",
          givenName: null,
          middleNames: null,
          familyName: null,
        },
        expect.any(String),
      );
      expect(contactPointRepo.create).toHaveBeenCalledWith({
        contactId: "person-contact-1",
        type: "Phone",
        value: "+966501234567",
        isPrimary: true,
      });
      expect(contactPointRepo.create).toHaveBeenCalledWith({
        contactId: "person-contact-1",
        type: "Email",
        value: "fatima.zahra@scripe.com",
        isPrimary: true,
      });
    });

    it("throws error when full name is empty", async () => {
      await expect(
        repository.createPerson({
          fullName: "   ",
        }),
      ).rejects.toThrow("Full name is required");

      expect(contactService.createPerson).not.toHaveBeenCalled();
    });
  });

  describe("createOrganization", () => {
    it("creates organization atomically via backend endpoint with primary contact point", async () => {
      contactService.createOrganization.mockResolvedValue({ id: "org-contact-200" });
      contactPointRepo.create.mockResolvedValue("contact-200");

      const contactId = await repository.createOrganization({
        displayName: "Riyadh Sports Hub",
        legalName: "Riyadh Sports Hub LLC",
        taxId: "TAX-12345-SA",
        phone: "+966114445555",
      });

      expect(contactId).toBe("org-contact-200");
      expect(contactService.createOrganization).toHaveBeenCalledWith(
        {
          legalName: "Riyadh Sports Hub LLC",
          displayName: "Riyadh Sports Hub",
        },
        expect.any(String),
      );
      expect(contactPointRepo.create).toHaveBeenCalledWith({
        contactId: "org-contact-200",
        type: "Phone",
        value: "+966114445555",
        isPrimary: true,
      });
    });

    it("propagates backend errors directly without fallback to root-only creation", async () => {
      contactService.createOrganization.mockRejectedValue(new Error("Organization quota exceeded"));

      await expect(
        repository.createOrganization({
          displayName: "Riyadh Sports Hub",
          legalName: "Riyadh Sports Hub LLC",
        }),
      ).rejects.toThrow("Organization quota exceeded");
    });
  });

  describe("getProfile", () => {
    it("assembles composite ContactProfile across sub-repositories", async () => {
      contactService.getById.mockResolvedValue(
        new ContactModel("p-1", "Person", "Tariq Aziz", "2026-02-01T10:00:00Z"),
      );
      contactService.getProfile.mockResolvedValue({
        id: "p-1",
        type: "Person",
        displayName: "Tariq Aziz",
        fullName: "Tariq Aziz",
        legalName: null,
      });
      personRepo.getAll.mockResolvedValue({
        items: [
          new PersonProfile({
            id: "pp-1",
            contactId: "p-1",
            firstName: "Tariq",
            lastName: "Aziz",
            isMinor: false,
            createdAt: "2026-02-01T10:00:00Z",
          }),
        ],
      });
      contactPointRepo.getAll.mockResolvedValue({
        items: [
          new ContactPoint({
            id: "cp-1",
            contactId: "p-1",
            type: "phone",
            value: "+966550001122",
            isPrimary: true,
            createdAt: "2026-02-01T10:00:00Z",
          }),
        ],
      });
      roleRepo.getAll.mockResolvedValue({
        items: [
          new ContactRole({
            id: "pr-1",
            contactId: "p-1",
            roleType: "Head Coach",
            createdAt: "2026-02-01T10:00:00Z",
          }),
        ],
      });
      relationshipRepo.getAll.mockResolvedValue({
        items: [
          new ContactRelationship({
            id: "rel-1",
            sourceContactId: "p-1",
            targetContactId: "org-1",
            relationshipType: "EmployeeOf",
            createdAt: "2026-02-01T10:00:00Z",
          }),
        ],
      });
      mergeCandidateRepo.getAll.mockResolvedValue({
        items: [
          new MergeCandidate({
            id: "mc-1",
            primaryContactId: "p-1",
            duplicateContactId: "p-legacy-9",
            status: "Pending",
            reason: "Phone match",
            matchScore: 0.95,
            createdAt: "2026-02-01T10:00:00Z",
          }),
        ],
      });

      const profile = await repository.getProfile("p-1");

      expect(profile.id).toBe("p-1");
      expect(profile.displayName).toBe("Tariq Aziz");
      expect(profile.isPerson).toBe(true);
      expect(profile.primaryPhone).toBe("+966550001122");
      expect(profile.contactPoints).toHaveLength(1);
      expect(profile.roles).toHaveLength(1);
      expect(profile.roles[0].roleType).toBe("Head Coach");
      expect(profile.relationships).toHaveLength(1);
      expect(profile.mergeCandidates).toHaveLength(1);
      expect(profile.mergeCandidates[0].matchScore).toBe(0.95);
      const optionalReads = [
        personRepo,
        contactPointRepo,
        roleRepo,
        relationshipRepo,
        mergeCandidateRepo,
      ];
      for (const repo of optionalReads) repo.getAll.mockClear();
      const restricted = await repository.getProfile("p-1", {
        includeMergeCandidates: false,
        includePerson: false,
        includeOrganization: false,
        includeContacts: false,
        includeRoles: false,
        includeRelationships: false,
      });
      expect(restricted.mergeCandidates).toHaveLength(0);
      for (const repo of optionalReads) expect(repo.getAll).not.toHaveBeenCalled();
    });
  });

  describe("updateContactName and immutability", () => {
    it("updates only displayName while preserving ContactId and Contact.Type", async () => {
      await repository.updateContactName("p-1", "Tariq Aziz Updated");
      expect(contactService.update).toHaveBeenCalledWith("p-1", {
        displayName: "Tariq Aziz Updated",
      });
    });
  });

  describe("create routing (Task 2 & Task 3)", () => {
    it("routes typed person payloads with fullName to atomic createPerson", async () => {
      contactService.createPerson.mockResolvedValue({ id: "typed-person-1" });

      const contactId = await repository.create({
        type: "Person",
        fullName: "Dr. Fatima Zahra",
        displayName: "Fatima Zahra",
      });

      expect(contactId).toBe("typed-person-1");
      expect(contactService.createPerson).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: "Dr. Fatima Zahra",
          displayName: "Fatima Zahra",
        }),
        expect.any(String),
      );
    });

    it("routes typed organization payloads with explicit legalName to createOrganization", async () => {
      contactService.createOrganization.mockResolvedValue({ id: "typed-org-1" });

      const contactId = await repository.create({
        type: "Organization",
        legalName: "Riyadh Falcons Sports Academy LLC",
        displayName: "Riyadh Falcons",
      });

      expect(contactId).toBe("typed-org-1");
      expect(contactService.createOrganization).toHaveBeenCalledWith(
        {
          legalName: "Riyadh Falcons Sports Academy LLC",
          displayName: "Riyadh Falcons",
        },
        expect.any(String),
      );
    });

    it("rejects untyped or missing legalName on Organization creation without falling back to generic root create", async () => {
      await expect(
        repository.create({
          type: "Organization",
          displayName: "Unnamed Org Display Only",
        }),
      ).rejects.toThrow("Organization creation requires legalName");

      expect(contactService.createOrganization).not.toHaveBeenCalled();
    });

    it("rejects untyped or missing fullName on Person creation without falling back to generic root create", async () => {
      await expect(
        repository.create({
          type: "Person",
          displayName: "Unnamed Person Display Only",
        }),
      ).rejects.toThrow("Person creation requires fullName");

      expect(contactService.createPerson).not.toHaveBeenCalled();
    });

    it("preserves stable idempotency key provided by caller across retries", async () => {
      contactService.createPerson.mockResolvedValue({ id: "idempotent-person-1" });

      const stableKey = "custom-idempotency-key-12345";
      const contactId = await repository.createPerson({
        fullName: "Ali Mansoor",
        idempotencyKey: stableKey,
      });

      expect(contactId).toBe("idempotent-person-1");
      expect(contactService.createPerson).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: "Ali Mansoor",
        }),
        stableKey,
      );
    });

    it("passes derived idempotency keys to contact point sub-writes when caller supplies idempotencyKey", async () => {
      contactService.createPerson.mockResolvedValue({ id: "idempotent-person-2" });
      contactPointRepo.create.mockResolvedValue("cp-id-1");

      const stableKey = "intent-uuid-456";
      const contactId = await repository.createPerson({
        fullName: "Yousef Al-Harbi",
        phone: "+966551122334",
        email: "yousef@harbi.sa",
        idempotencyKey: stableKey,
      });

      expect(contactId).toBe("idempotent-person-2");
      expect(contactPointRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: "idempotent-person-2",
          type: "Phone",
          value: "+966551122334",
        }),
        "intent-uuid-456:phone",
      );
      expect(contactPointRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: "idempotent-person-2",
          type: "Email",
          value: "yousef@harbi.sa",
        }),
        "intent-uuid-456:email",
      );
    });

    it("survives contact point failure and triggers onContactPointFailure without blocking contact creation", async () => {
      contactService.createPerson.mockResolvedValue({ id: "resilient-person-1" });
      contactPointRepo.create.mockRejectedValue(new Error("Contact point quota exceeded"));

      const failureCallback = vi.fn();
      const contactId = await repository.createPerson({
        fullName: "Maryam Khalid",
        phone: "+966500000000",
        onContactPointFailure: failureCallback,
      });

      expect(contactId).toBe("resilient-person-1");
      expect(failureCallback).toHaveBeenCalledWith(expect.any(Error), "resilient-person-1");
    });
  });

  describe("lookupContacts and typed lookups", () => {
    it("delegates to lookupPeople when type is Person", async () => {
      contactService.lookupPeople.mockResolvedValue({
        items: [
          {
            id: "person-1",
            type: "Person",
            displayName: "Dr. Fatima Zahra",
            fullName: "Dr. Fatima Zahra",
            legalName: null,
          },
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      });

      const res = await repository.lookupContacts({ search: "Fatima", type: "Person" });
      expect(contactService.lookupPeople).toHaveBeenCalledWith({
        search: "Fatima",
        page: 1,
        pageSize: 20,
      });
      expect(res.items).toHaveLength(1);
      expect(res.items[0].displayName).toBe("Dr. Fatima Zahra");
      expect(res.items[0].type).toBe("Person");
    });

    it("delegates to lookupOrganizations when type is Organization", async () => {
      contactService.lookupOrganizations.mockResolvedValue({
        items: [
          {
            id: "org-1",
            type: "Organization",
            displayName: "Riyadh Falcons",
            fullName: null,
            legalName: "Riyadh Falcons Sports LLC",
          },
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      });

      const res = await repository.lookupContacts({ search: "Falcons", type: "Organization" });
      expect(contactService.lookupOrganizations).toHaveBeenCalledWith({
        search: "Falcons",
        page: 1,
        pageSize: 20,
      });
      expect(res.items).toHaveLength(1);
      expect(res.items[0].legalName).toBe("Riyadh Falcons Sports LLC");
    });

    it("queries both people and organizations concurrently and sorts alphabetically when type is all", async () => {
      contactService.lookupPeople.mockResolvedValue({
        items: [
          {
            id: "p-2",
            type: "Person",
            displayName: "Zaid Omar",
            fullName: "Zaid Omar",
            legalName: null,
          },
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      });
      contactService.lookupOrganizations.mockResolvedValue({
        items: [
          {
            id: "org-2",
            type: "Organization",
            displayName: "Al-Ahli Club",
            fullName: null,
            legalName: "Al-Ahli Club LLC",
          },
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      });

      const res = await repository.lookupContacts({ type: "all" });
      expect(contactService.lookupPeople).toHaveBeenCalled();
      expect(contactService.lookupOrganizations).toHaveBeenCalled();
      expect(res.items).toHaveLength(2);
      expect(res.items[0].displayName).toBe("Al-Ahli Club");
      expect(res.items[1].displayName).toBe("Zaid Omar");
    });
  });

  describe("addContactPoint and partial-save recovery", () => {
    it("attaches contact point to an existing contact ID without re-invoking creation", async () => {
      contactPointRepo.create.mockResolvedValue({ id: "cp-recovery-1" });

      await repository.addContactPoint({
        contactId: "existing-contact-123",
        type: "phone",
        value: "+966509998877",
        isPrimary: true,
      });

      expect(contactPointRepo.create).toHaveBeenCalledWith(
        {
          contactId: "existing-contact-123",
          type: "phone",
          value: "+966509998877",
          isPrimary: true,
        },
        undefined,
      );
      expect(contactService.createPerson).not.toHaveBeenCalled();
      expect(contactService.createOrganization).not.toHaveBeenCalled();
    });

    it("forwards caller idempotencyKey to contactPointRepo.create", async () => {
      contactPointRepo.create.mockResolvedValue({ id: "cp-recovery-2" });

      await repository.addContactPoint({
        contactId: "existing-contact-456",
        type: "email",
        value: "info@example.com",
        isPrimary: true,
        idempotencyKey: "retry-key-abc:email",
      });

      expect(contactPointRepo.create).toHaveBeenCalledWith(
        {
          contactId: "existing-contact-456",
          type: "email",
          value: "info@example.com",
          isPrimary: true,
        },
        "retry-key-abc:email",
      );
    });
  });

  describe("updateContactName and updatePerson concurrency rowVersion", () => {
    it("forwards explicit rowVersion to service.updatePerson without calling getProfile", async () => {
      contactService.updatePerson.mockResolvedValue(undefined);

      await repository.updateContactName("p-person-1", "Dr. Fatima Al-Zahra", {
        type: "Person",
        fullName: "Dr. Fatima Bint Al-Zahra",
        rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
      });

      expect(contactService.updatePerson).toHaveBeenCalledWith("p-person-1", {
        fullName: "Dr. Fatima Bint Al-Zahra",
        displayName: "Dr. Fatima Al-Zahra",
        rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
      });
      expect(contactService.getProfile).not.toHaveBeenCalled();
    });

    it("fetches rowVersion from service.getProfile when updating a Person without explicit rowVersion", async () => {
      contactService.getProfile.mockResolvedValue({
        id: "p-person-2",
        type: "Person",
        displayName: "Tariq Aziz",
        fullName: "Tariq Aziz",
        legalName: null,
        rowVersion: "AQEBAQEBAQEBAQEBAQEBAQ==",
      });
      contactService.updatePerson.mockResolvedValue(undefined);

      await repository.updateContactName("p-person-2", "Tariq Aziz Updated", {
        type: "Person",
        fullName: "Tariq Aziz Full",
      });

      expect(contactService.getProfile).toHaveBeenCalledWith("p-person-2");
      expect(contactService.updatePerson).toHaveBeenCalledWith("p-person-2", {
        fullName: "Tariq Aziz Full",
        displayName: "Tariq Aziz Updated",
        rowVersion: "AQEBAQEBAQEBAQEBAQEBAQ==",
      });
    });

    it("forwards dateOfBirth and isMinor when creating or updating a Person (C1.1)", async () => {
      contactService.createPerson.mockResolvedValue({ id: "person-dob-1" });

      const contactId = await repository.createPerson({
        fullName: "Layla Al-Rashid",
        dateOfBirth: "2014-05-15",
        isMinor: true,
      });

      expect(contactId).toBe("person-dob-1");
      expect(contactService.createPerson).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: "Layla Al-Rashid",
          dateOfBirth: "2014-05-15",
          isMinor: true,
        }),
        expect.any(String),
      );

      contactService.updatePerson.mockResolvedValue(undefined);
      await repository.updateContactName("person-dob-1", "Layla Al-Rashid", {
        type: "Person",
        fullName: "Layla Al-Rashid",
        givenName: "Layla",
        familyName: "Al-Rashid",
        dateOfBirth: "2014-05-15",
        isMinor: true,
        rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
      });

      expect(contactService.updatePerson).toHaveBeenCalledWith("person-dob-1", {
        fullName: "Layla Al-Rashid",
        displayName: "Layla Al-Rashid",
        givenName: "Layla",
        familyName: "Al-Rashid",
        dateOfBirth: "2014-05-15",
        isMinor: true,
        rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
      });
    });

    it("forwards taxId when creating or updating an Organization (C1.1)", async () => {
      contactService.createOrganization.mockResolvedValue({ id: "org-tax-1" });
      contactService.getProfile.mockResolvedValue({
        id: "org-tax-1",
        type: "Organization",
        displayName: "Al-Nassr Academy",
        legalName: "Al-Nassr Academy LLC",
        rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
      });
      contactService.updateOrganization.mockResolvedValue(undefined);

      const orgId = await repository.createOrganization({
        legalName: "Al-Nassr Academy LLC",
        displayName: "Al-Nassr Academy",
        taxId: "300987654300003",
      });

      expect(orgId).toBe("org-tax-1");
      expect(contactService.createOrganization).toHaveBeenCalledWith(
        {
          legalName: "Al-Nassr Academy LLC",
          displayName: "Al-Nassr Academy",
        },
        expect.any(String),
      );
      expect(contactService.updateOrganization).toHaveBeenCalledWith("org-tax-1", {
        legalName: "Al-Nassr Academy LLC",
        displayName: "Al-Nassr Academy",
        taxId: "300987654300003",
        rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
      });

      contactService.updateOrganization.mockClear();
      await repository.updateContactName("org-tax-1", "Al-Nassr Academy Pro", {
        type: "Organization",
        legalName: "Al-Nassr Academy Pro LLC",
        taxId: "300987654300999",
        rowVersion: "AQEBAQEBAQEBAQEBAQEBAQ==",
      });

      expect(contactService.updateOrganization).toHaveBeenCalledWith("org-tax-1", {
        legalName: "Al-Nassr Academy Pro LLC",
        displayName: "Al-Nassr Academy Pro",
        taxId: "300987654300999",
        rowVersion: "AQEBAQEBAQEBAQEBAQEBAQ==",
      });
    });

    it("passes contactId filter to sub-repositories in getProfile for >100 contact scale (C1.1)", async () => {
      contactService.getById.mockResolvedValue(
        new ContactModel("p-scale-150", "Person", "Scale Person", "2026-03-01T00:00:00Z"),
      );
      contactService.getProfile.mockResolvedValue({
        id: "p-scale-150",
        type: "Person",
        displayName: "Scale Person",
        fullName: "Scale Person",
      });
      personRepo.getAll.mockResolvedValue({ items: [] });
      contactPointRepo.getAll.mockResolvedValue({ items: [] });
      roleRepo.getAll.mockResolvedValue({ items: [] });
      relationshipRepo.getAll.mockResolvedValue({ items: [] });
      mergeCandidateRepo.getAll.mockResolvedValue({ items: [] });

      await repository.getProfile("p-scale-150");

      expect(personRepo.getAll).toHaveBeenCalledWith(
        expect.objectContaining({ contactId: "p-scale-150" }),
      );
      expect(contactPointRepo.getAll).toHaveBeenCalledWith(
        expect.objectContaining({ contactId: "p-scale-150" }),
      );
      expect(roleRepo.getAll).toHaveBeenCalledWith(
        expect.objectContaining({ contactId: "p-scale-150" }),
      );
      expect(relationshipRepo.getAll).toHaveBeenCalledWith(
        expect.objectContaining({ contactId: "p-scale-150" }),
      );
      expect(mergeCandidateRepo.getAll).toHaveBeenCalledWith(
        expect.objectContaining({ contactId: "p-scale-150" }),
      );
    });
  });
});
