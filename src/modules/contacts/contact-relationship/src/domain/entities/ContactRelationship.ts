/**
 * ContactRelationship Entity
 *
 * Domain entity representing a ContactRelationship.
 */

/**
 * ContactRelationship data from API
 */
export interface ContactRelationshipData {
  id: string;
  sourceContactId: string;
  targetContactId: string;
  relationshipType: string;
  createdAt: string;
  modifiedAt?: string;
}

/**
 * ContactRelationship entity class
 */
export class ContactRelationship {
  constructor(public readonly data: ContactRelationshipData) {}

  get id(): string {
    return this.data.id;
  }

  get sourceContactId(): string {
    return this.data.sourceContactId;
  }

  get targetContactId(): string {
    return this.data.targetContactId;
  }

  get relationshipType(): string {
    return this.data.relationshipType;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt;
  }

  /**
   * Creates an immutable copy of the entity with updated contact relationship data.
   *
   * @param updates - Partial properties to merge into the entity.
   * @returns A new ContactRelationship instance with updated values.
   */
  copyWith(updates: Partial<ContactRelationshipData>): ContactRelationship {
    return new ContactRelationship({ ...this.data, ...updates });
  }
}
