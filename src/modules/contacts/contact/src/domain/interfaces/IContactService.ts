/**
 * IContactService Interface
 *
 * Defines the contract for Contact API operations.
 * Implemented by ContactService in the data layer.
 */
import type { ContactModel } from "../../data/models/ContactModel";

export interface ContactListResult {
  items: ContactModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Documentation for module export
 */
export interface IContactService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    type?: string;
    sortBy?: string;
  }): Promise<ContactListResult>;
  getById(id: string): Promise<ContactModel>;
  getProfile?(
    id: string,
  ): Promise<import("../../data/models/ContactModel").ContactProfileResponseJson | null>;
  createPerson?(
    data: import("../../data/models/ContactModel").CreatePersonRequestJson,
    idempotencyKey?: string,
  ): Promise<{ id: string }>;
  createOrganization?(
    data: { legalName: string; displayName?: string; taxId?: string | null },
    idempotencyKey?: string,
  ): Promise<{ id: string }>;
  lookupPeople?(params: {
    page: number;
    pageSize: number;
    search?: string;
  }): Promise<import("../../data/models/ContactModel").ContactLookupPagedResponseJson>;
  lookupOrganizations?(params: {
    page: number;
    pageSize: number;
    search?: string;
  }): Promise<import("../../data/models/ContactModel").ContactLookupPagedResponseJson>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  updatePerson?(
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
  updateOrganization?(
    id: string,
    data: {
      legalName: string;
      displayName?: string | null;
      taxId?: string | null;
      rowVersion?: string | null;
    },
  ): Promise<void>;
  delete(id: string): Promise<void>;
}
