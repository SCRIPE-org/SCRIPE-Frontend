/**
 * Contact Model (DTO)
 *
 * Represents the API data transfer object for Contact.
 * Service uses this for API communication.
 * Mapper converts between ContactModel <-> Contact Entity.
 */

/**
 * Contact JSON shape from API
 */
export interface ContactJson {
  id: string;
  type: string;
  displayName: string;
  createdAt: string;
  modifiedAt?: string;
  fullName?: string | null;
  legalName?: string | null;
  primaryPhone?: string | null;
  primaryEmail?: string | null;
  roles?: string[] | null;
}

/**
 * Canonical Contact Profile Response from API
 */
export interface ContactProfileResponseJson {
  id: string;
  type: string;
  displayName: string;
  fullName?: string | null;
  legalName?: string | null;
  rowVersion?: string | null;
  createdAt?: string | null;
  modifiedAt?: string | null;
}

/**
 * Safe Contact Lookup response JSON shape from API
 * Canonical encrypted Contact ID in id; no subtype IDs or sensitive PII fields.
 */
export interface ContactLookupResponseJson {
  id: string;
  type: string;
  displayName: string;
  fullName?: string | null;
  legalName?: string | null;
}

/**
 * Paginated Contact Contact Lookup response from API
 */
export interface ContactLookupPagedResponseJson {
  items: ContactLookupResponseJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Atomic Person creation request JSON shape
 */
export interface CreatePersonRequestJson {
  fullName: string;
  displayName?: string | null;
  givenName?: string | null;
  middleNames?: string | null;
  familyName?: string | null;
  dateOfBirth?: string | null;
  isMinor?: boolean;
}

/**
 * Atomic Person creation response JSON shape
 */
export interface PersonResponseJson {
  id: string;
  type: string;
  displayName: string;
  fullName: string;
  givenName?: string | null;
  middleNames?: string | null;
  familyName?: string | null;
  dateOfBirth?: string | null;
  isMinor?: boolean;
}

/**
 * Paginated Contact list response from API
 */
export interface ContactListResponseJson {
  items: ContactJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Contact Model class
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class ContactModel {
  constructor(
    public readonly id: string,
    public readonly type: string,
    public readonly displayName: string,
    public readonly createdAt: string,
    public readonly modifiedAt?: string,
    public readonly fullName?: string | null,
    public readonly legalName?: string | null,
    public readonly primaryPhone?: string | null,
    public readonly primaryEmail?: string | null,
    public readonly roles?: string[] | null,
  ) {}

  /**
   * Create ContactModel from API JSON
   */
  static fromJson(json: ContactJson): ContactModel {
    return new ContactModel(
      json.id,
      json.type,
      json.displayName,
      json.createdAt,
      json.modifiedAt,
      json.fullName ?? null,
      json.legalName ?? null,
      json.primaryPhone ?? null,
      json.primaryEmail ?? null,
      json.roles ?? null,
    );
  }

  /**
   * Convert ContactModel to API JSON
   */
  toJson(): ContactJson {
    return {
      id: this.id,
      type: this.type,
      displayName: this.displayName,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
      fullName: this.fullName,
      legalName: this.legalName,
      primaryPhone: this.primaryPhone,
      primaryEmail: this.primaryEmail,
      roles: this.roles,
    };
  }
}
