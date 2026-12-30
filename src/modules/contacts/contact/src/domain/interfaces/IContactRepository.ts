/**
 * IContactRepository Interface
 *
 * Defines the contract for Contact data access and composite profile orchestration.
 */
import type { Contact, ContactLookup } from "../entities/Contact";
import type { ContactProfile } from "../entities/ContactProfile";

/**
 * Parameters for listing contacts
 */
export interface ContactListParams {
  page: number;
  pageSize: number;
  search?: string;
  type?: string;
  sortBy?: string;
}

/**
 * Parameters for creating a person contact
 */
export interface CreatePersonParams {
  fullName: string;
  displayName?: string;
  givenName?: string;
  middleNames?: string;
  familyName?: string;
  dateOfBirth?: string;
  isMinor?: boolean;
  phone?: string;
  email?: string;
  idempotencyKey?: string;
  onContactPointFailure?: (error: Error, contactId: string) => void;
}

/**
 * Parameters for creating an organization contact
 */
export interface CreateOrganizationParams {
  displayName?: string;
  legalName: string;
  taxId?: string;
  phone?: string;
  email?: string;
  idempotencyKey?: string;
  onContactPointFailure?: (error: Error, contactId: string) => void;
}

/**
 * Parameters for adding a contact point to a contact
 */
export interface AddContactPointParams {
  contactId: string;
  type: string;
  value: string;
  isPrimary?: boolean;
  idempotencyKey?: string;
}

/**
 * Parameters for adding a role to a contact
 */
export interface AddContactRoleParams {
  contactId: string;
  roleType: string;
  validFrom?: string;
  validTo?: string;
}

/**
 * Parameters for adding a relationship between contacts
 */
export interface AddContactRelationshipParams {
  sourceContactId: string;
  targetContactId: string;
  relationshipType: string;
  validFrom?: string;
  validTo?: string;
}

/**
 * Contract for Contact repository operations
 */
export interface ContactProfileOptions {
  includeMergeCandidates?: boolean;
  includePerson?: boolean;
  includeOrganization?: boolean;
  includeContacts?: boolean;
  includeRoles?: boolean;
  includeRelationships?: boolean;
}

export interface IContactRepository {
  getAll(params: ContactListParams): Promise<{
    items: Contact[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<Contact>;
  getProfile(id: string, options?: ContactProfileOptions): Promise<ContactProfile>;
  create(data: Record<string, unknown>): Promise<string>;
  createPerson(params: CreatePersonParams, idempotencyKey?: string): Promise<string>;
  createOrganization(params: CreateOrganizationParams, idempotencyKey?: string): Promise<string>;
  lookupPeople(params: { page?: number; pageSize?: number; search?: string }): Promise<{
    items: ContactLookup[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }>;
  lookupOrganizations(params: { page?: number; pageSize?: number; search?: string }): Promise<{
    items: ContactLookup[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }>;
  lookupContacts(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    type?: "all" | "Person" | "Organization";
  }): Promise<{
    items: ContactLookup[];
    totalCount: number;
  }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  updateContactName(
    id: string,
    displayName: string,
    options?: { type?: string; fullName?: string; rowVersion?: string | null },
  ): Promise<void>;
  updatePerson(
    id: string,
    data: {
      fullName: string;
      displayName?: string | null;
      givenName?: string | null;
      middleNames?: string | null;
      familyName?: string | null;
      dateOfBirth?: string | null;
      isMinor?: boolean | null;
      rowVersion?: string | null;
    },
  ): Promise<void>;
  updateOrganization(
    id: string,
    data: {
      legalName: string;
      displayName?: string | null;
      taxId?: string | null;
      rowVersion?: string | null;
    },
  ): Promise<void>;
  delete(id: string): Promise<void>;
  addContactPoint(params: AddContactPointParams): Promise<string>;
  updateContactPoint(
    id: string,
    params: {
      contactId: string;
      type: string;
      value: string;
      isPrimary?: boolean;
    },
  ): Promise<void>;
  removeContactPoint(id: string): Promise<void>;
  addRole(params: AddContactRoleParams): Promise<string>;
  removeRole(id: string): Promise<void>;
  addRelationship(params: AddContactRelationshipParams): Promise<string>;
  removeRelationship(id: string): Promise<void>;
}
