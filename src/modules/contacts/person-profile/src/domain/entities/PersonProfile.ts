/**
 * PersonProfile Entity
 *
 * Domain entity representing a PersonProfile.
 */

/**
 * PersonProfile data from API
 */
export interface PersonProfileData {
  id: string;
  contactId: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  givenName?: string | null;
  middleNames?: string | null;
  familyName?: string | null;
  dateOfBirth?: string | null;
  isMinor: boolean;
  createdAt: string;
  modifiedAt?: string | null;
}

/**
 * PersonProfile entity class
 */
export class PersonProfile {
  constructor(public readonly data: PersonProfileData) {}

  get id(): string {
    return this.data.id;
  }

  get contactId(): string {
    return this.data.contactId;
  }

  get firstName(): string {
    return this.data.firstName ?? this.data.givenName ?? "";
  }

  get lastName(): string {
    return this.data.lastName ?? this.data.familyName ?? "";
  }

  get givenName(): string {
    return this.data.givenName ?? this.data.firstName ?? "";
  }

  get middleNames(): string {
    return this.data.middleNames ?? "";
  }

  get familyName(): string {
    return this.data.familyName ?? this.data.lastName ?? "";
  }

  get fullName(): string | undefined {
    return this.data.fullName ?? undefined;
  }

  get displayName(): string {
    return (
      this.data.fullName ||
      [this.givenName, this.middleNames, this.familyName].filter(Boolean).join(" ") ||
      "—"
    );
  }

  get dateOfBirth(): string | undefined {
    return this.data.dateOfBirth ?? undefined;
  }

  get isMinor(): boolean {
    return this.data.isMinor;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt ?? undefined;
  }

  /**
   * Creates an immutable copy of the entity with updated contact person data.
   *
   * @param updates - Partial properties to merge into the entity.
   * @returns A new PersonProfile instance with updated values.
   */
  copyWith(updates: Partial<PersonProfileData>): PersonProfile {
    return new PersonProfile({ ...this.data, ...updates });
  }
}
