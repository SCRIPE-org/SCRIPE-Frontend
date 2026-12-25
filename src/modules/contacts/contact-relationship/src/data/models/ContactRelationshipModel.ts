/**
 * ContactRelationship Model (DTO)
 *
 * Represents the API data transfer object for ContactRelationship.
 * Service uses this for API communication.
 * Mapper converts between ContactRelationshipModel <-> ContactRelationship Entity.
 */

/**
 * ContactRelationship JSON shape from API
 */
export interface ContactRelationshipJson {
  id: string;
  sourceContactId: string;
  targetContactId: string;
  relationshipType: string;
  createdAt: string;
  modifiedAt?: string;
}

/**
 * Paginated ContactRelationship list response from API
 */
export interface ContactRelationshipListResponseJson {
  items: ContactRelationshipJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * ContactRelationship Model class
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class ContactRelationshipModel {
  constructor(
    public readonly id: string,
    public readonly sourceContactId: string,
    public readonly targetContactId: string,
    public readonly relationshipType: string,
    public readonly createdAt: string,
    public readonly modifiedAt?: string,
  ) {}

  /**
   * Create ContactRelationshipModel from API JSON
   */
  static fromJson(json: ContactRelationshipJson): ContactRelationshipModel {
    return new ContactRelationshipModel(
      json.id,
      json.sourceContactId,
      json.targetContactId,
      json.relationshipType,
      json.createdAt,
      json.modifiedAt,
    );
  }

  /**
   * Convert ContactRelationshipModel to API JSON
   */
  toJson(): ContactRelationshipJson {
    return {
      id: this.id,
      sourceContactId: this.sourceContactId,
      targetContactId: this.targetContactId,
      relationshipType: this.relationshipType,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}
