/**
 * OrganizationProfile Model (DTO)
 *
 * Represents the API data transfer object for OrganizationProfile.
 * Service uses this for API communication.
 * Mapper converts between OrganizationProfileModel <-> OrganizationProfile Entity.
 */

/**
 * OrganizationProfile JSON shape from API
 */
export interface OrganizationProfileJson {
  id: string;
  contactId: string;
  legalName: string;
  taxId: string;
  createdAt: string;
  modifiedAt?: string;
}

/**
 * Paginated OrganizationProfile list response from API
 */
export interface OrganizationProfileListResponseJson {
  items: OrganizationProfileJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * OrganizationProfile Model class
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class OrganizationProfileModel {
  constructor(
    public readonly id: string,
    public readonly contactId: string,
    public readonly legalName: string,
    public readonly taxId: string,
    public readonly createdAt: string,
    public readonly modifiedAt?: string,
  ) {}

  /**
   * Create OrganizationProfileModel from API JSON
   */
  static fromJson(json: OrganizationProfileJson): OrganizationProfileModel {
    return new OrganizationProfileModel(
      json.id,
      json.contactId,
      json.legalName,
      json.taxId,
      json.createdAt,
      json.modifiedAt,
    );
  }

  /**
   * Convert OrganizationProfileModel to API JSON
   */
  toJson(): OrganizationProfileJson {
    return {
      id: this.id,
      contactId: this.contactId,
      legalName: this.legalName,
      taxId: this.taxId,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}
