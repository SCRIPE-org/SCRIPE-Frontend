/**
 * ContactRole Model (DTO)
 *
 * Represents the API data transfer object for ContactRole.
 * Service uses this for API communication.
 * Mapper converts between ContactRoleModel <-> ContactRole Entity.
 */

/**
 * ContactRole JSON shape from API
 */
export interface ContactRoleJson {
  id: string;
  contactId: string;
  roleType: string;
  createdAt: string;
  modifiedAt?: string;
}

/**
 * Paginated ContactRole list response from API
 */
export interface ContactRoleListResponseJson {
  items: ContactRoleJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * ContactRole Model class
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class ContactRoleModel {
  constructor(
    public readonly id: string,
    public readonly contactId: string,
    public readonly roleType: string,
    public readonly createdAt: string,
    public readonly modifiedAt?: string,
  ) {}

  /**
   * Create ContactRoleModel from API JSON
   */
  static fromJson(json: ContactRoleJson): ContactRoleModel {
    return new ContactRoleModel(
      json.id,
      json.contactId,
      json.roleType,
      json.createdAt,
      json.modifiedAt,
    );
  }

  /**
   * Convert ContactRoleModel to API JSON
   */
  toJson(): ContactRoleJson {
    return {
      id: this.id,
      contactId: this.contactId,
      roleType: this.roleType,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}
