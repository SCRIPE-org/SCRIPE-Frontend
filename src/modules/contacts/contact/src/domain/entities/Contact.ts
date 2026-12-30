/**
 * Contact Entity
 *
 * Domain entity representing a Contact.
 */

/**
 * Safe Contact Lookup domain entity for contact selection (ContactPicker, CRM, etc.)
 * Strictly contains canonical encrypted Contact ID with safe name projections.
 * Sensitive fields (phone, email, DOB, minor status, tax identifiers) are omitted.
 */
export interface ContactLookup {
  id: string; // Canonical encrypted Contact ID
  type: "Person" | "Organization";
  displayName: string;
  fullName?: string | null;
  legalName?: string | null;
}

/**
 * Contact data from API
 */
export interface ContactData {
  id: string;
  type: string;
  displayName: string;
  createdAt: string;
  modifiedAt?: string;
  linkedUserId?: string;
  linkedCustomerAccountId?: string;
  fullName?: string | null;
  legalName?: string | null;
  primaryPhone?: string | null;
  primaryEmail?: string | null;
  roles?: string[];
}

/**
 * Contact entity class
 */
export class Contact {
  constructor(public readonly data: ContactData) {}

  get id(): string {
    return this.data.id;
  }

  get type(): string {
    return this.data.type;
  }

  get displayName(): string {
    return this.data.displayName;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt;
  }

  get linkedUserId(): string | undefined {
    return this.data.linkedUserId;
  }

  get linkedCustomerAccountId(): string | undefined {
    return this.data.linkedCustomerAccountId;
  }

  get fullName(): string | null {
    return this.data.fullName ?? null;
  }

  get legalName(): string | null {
    return this.data.legalName ?? null;
  }

  get primaryPhone(): string | null {
    return this.data.primaryPhone ?? null;
  }

  get primaryEmail(): string | null {
    return this.data.primaryEmail ?? null;
  }

  get roles(): string[] {
    return this.data.roles ?? [];
  }

  get isPerson(): boolean {
    return this.data.type?.toLowerCase() === "person";
  }

  get isOrganization(): boolean {
    return this.data.type?.toLowerCase() === "organization";
  }

  get initials(): string {
    if (!this.displayName) return "P";
    const parts = this.displayName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /**
   * Creates an immutable copy of the entity with updated contact data.
   *
   * @param updates - Partial properties to merge into the entity.
   * @returns A new Contact instance with updated values.
   */
  copyWith(updates: Partial<ContactData>): Contact {
    return new Contact({ ...this.data, ...updates });
  }
}
