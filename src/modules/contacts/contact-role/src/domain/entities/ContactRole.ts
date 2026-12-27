/**
 * ContactRole Entity
 *
 * Domain entity representing a ContactRole.
 */

/**
 * ContactRole data from API
 */
export interface ContactRoleData {
  id: string;
  contactId: string;
  roleType: string;
  createdAt: string;
  modifiedAt?: string;
}

/**
 * ContactRole entity class
 */
export class ContactRole {
  constructor(public readonly data: ContactRoleData) {}

  get id(): string {
    return this.data.id;
  }

  get contactId(): string {
    return this.data.contactId;
  }

  get roleType(): string {
    return this.data.roleType;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt;
  }

  /**
   * Creates an immutable copy of the entity with updated contact role data.
   *
   * @param updates - Partial properties to merge into the entity.
   * @returns A new ContactRole instance with updated values.
   */
  copyWith(updates: Partial<ContactRoleData>): ContactRole {
    return new ContactRole({ ...this.data, ...updates });
  }
}
