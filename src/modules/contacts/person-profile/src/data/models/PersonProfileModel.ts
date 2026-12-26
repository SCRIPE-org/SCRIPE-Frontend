/**
 * PersonProfile Model (DTO)
 *
 * Represents the API data transfer object for PersonProfile.
 * Service uses this for API communication.
 * Mapper converts between PersonProfileModel <-> PersonProfile Entity.
 */

/**
 * PersonProfile JSON shape from API
 */
export interface PersonProfileJson {
  id: string;
  contactId?: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  givenName?: string | null;
  middleNames?: string | null;
  familyName?: string | null;
  dateOfBirth?: string | null;
  isMinor?: boolean;
  createdAt?: string;
  modifiedAt?: string | null;
}

/**
 * Paginated PersonProfile list response from API
 */
export interface PersonProfileListResponseJson {
  items: PersonProfileJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * PersonProfile Model class
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class PersonProfileModel {
  constructor(
    public readonly id: string,
    public readonly contactId: string,
    public readonly firstName: string,
    public readonly lastName: string,
    public readonly isMinor: boolean,
    public readonly createdAt: string,
    public readonly modifiedAt?: string,
    public readonly fullName?: string,
    public readonly dateOfBirth?: string,
    public readonly givenName?: string,
    public readonly middleNames?: string,
    public readonly familyName?: string,
  ) {}

  /**
   * Create PersonProfileModel from API JSON
   */
  static fromJson(json: PersonProfileJson): PersonProfileModel {
    return new PersonProfileModel(
      json.id,
      json.contactId ?? "",
      json.firstName ?? "",
      json.lastName ?? "",
      json.isMinor ?? false,
      json.createdAt ?? "",
      json.modifiedAt ?? undefined,
      json.fullName ?? undefined,
      json.dateOfBirth ?? undefined,
      json.givenName ?? json.firstName ?? undefined,
      json.middleNames ?? undefined,
      json.familyName ?? json.lastName ?? undefined,
    );
  }

  /**
   * Convert PersonProfileModel to API JSON
   */
  toJson(): PersonProfileJson {
    return {
      id: this.id,
      contactId: this.contactId,
      firstName: this.firstName,
      lastName: this.lastName,
      fullName: this.fullName,
      givenName: this.givenName,
      middleNames: this.middleNames,
      familyName: this.familyName,
      dateOfBirth: this.dateOfBirth,
      isMinor: this.isMinor,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}
