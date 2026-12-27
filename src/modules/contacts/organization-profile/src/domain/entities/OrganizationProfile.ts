/**
 * OrganizationProfile Entity
 *
 * Domain entity representing a OrganizationProfile.
 */

/**
 * OrganizationProfile data from API
 */
export interface OrganizationProfileData {
  id: string;
  contactId: string;
  legalName: string;
  taxId: string;
  createdAt: string;
  modifiedAt?: string;
}

/**
 * OrganizationProfile entity class
 */
export class OrganizationProfile {
  constructor(public readonly data: OrganizationProfileData) {}

  get id(): string {
    return this.data.id;
  }

  get contactId(): string {
    return this.data.contactId;
  }

  get legalName(): string {
    return this.data.legalName;
  }

  get taxId(): string {
    return this.data.taxId;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt;
  }

  /**
   * Creates an immutable copy of the entity with updated contact organization data.
   *
   * @param updates - Partial properties to merge into the entity.
   * @returns A new OrganizationProfile instance with updated values.
   */
  copyWith(updates: Partial<OrganizationProfileData>): OrganizationProfile {
    return new OrganizationProfile({ ...this.data, ...updates });
  }
}
