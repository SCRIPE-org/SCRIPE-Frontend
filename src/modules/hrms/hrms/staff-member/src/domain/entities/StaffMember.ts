/**
 * StaffMember Entity
 *
 * Domain entity representing a StaffMember / Employee.
 */

/**
 * StaffMember data from API
 */
export interface StaffMemberData {
  id: string;
  identityUserId?: string | null;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  employeeCode?: string | null;
  hireDate?: string | null;
  homeBranchId?: string | null;
  homeBranchName?: string | null;
  primaryDepartmentId?: string | null;
  primaryDepartmentName?: string | null;
  primaryDepartmentNameEn?: string | null;
  primaryDepartmentNameAr?: string | null;
  additionalDepartmentIds?: string[];
  additionalDepartmentNames?: string[];
  jobDefinitionId?: string | null;
  jobGradeId?: string | null;
  jobGradeLabel?: string | null;
  directManagerId?: string | null;
  directManagerName?: string | null;
  status?: string;
  isActive: boolean;
  endDate?: string | null;
  terminationReason?: string | null;
  terminationNotes?: string | null;
  probationStartDate?: string | null;
  probationEndDate?: string | null;
  probationOutcome?: string | null;
  probationNotes?: string | null;
  createdAt: string;
  modifiedAt?: string | null;
  rowVersion?: string | null;
}

/**
 * StaffMember entity class
 */
export class StaffMember {
  constructor(public readonly data: StaffMemberData) {}

  get id(): string {
    return this.data.id;
  }

  get identityUserId(): string | null {
    return this.data.identityUserId ?? null;
  }

  get fullName(): string | null {
    return this.data.fullName ?? null;
  }

  get firstName(): string {
    return this.data.firstName ?? "";
  }

  get lastName(): string {
    return this.data.lastName ?? "";
  }

  get displayName(): string {
    if (this.data.fullName && this.data.fullName.trim().length > 0) {
      return this.data.fullName.trim();
    }
    return `${this.data.firstName || ""} ${this.data.lastName || ""}`.trim();
  }

  get initials(): string {
    const name = this.displayName;
    if (!name) return "EM";
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }

  get email(): string {
    return this.data.email ?? "";
  }

  get phone(): string {
    return this.data.phone ?? "";
  }

  get jobTitle(): string {
    return this.data.jobTitle ?? "";
  }

  get employeeCode(): string {
    return this.data.employeeCode ?? `EMP-${this.data.id.substring(0, 6).toUpperCase()}`;
  }

  get hireDate(): string | null {
    return this.data.hireDate ?? null;
  }

  get homeBranchId(): string | null {
    return this.data.homeBranchId ?? null;
  }

  get homeBranchName(): string {
    return this.data.homeBranchName ?? "—";
  }

  get primaryDepartmentId(): string | null {
    return this.data.primaryDepartmentId ?? null;
  }

  get primaryDepartmentName(): string {
    return this.data.primaryDepartmentName ?? "—";
  }

  get primaryDepartmentNameEn(): string | null {
    return this.data.primaryDepartmentNameEn ?? null;
  }

  get primaryDepartmentNameAr(): string | null {
    return this.data.primaryDepartmentNameAr ?? null;
  }

  getPrimaryDepartmentDisplayName(language: string, unassignedLabel = "—"): string {
    if (language === "ar") {
      return (
        this.data.primaryDepartmentNameAr?.trim() ||
        this.data.primaryDepartmentName?.trim() ||
        this.data.primaryDepartmentNameEn?.trim() ||
        unassignedLabel
      );
    }
    return (
      this.data.primaryDepartmentNameEn?.trim() ||
      this.data.primaryDepartmentName?.trim() ||
      this.data.primaryDepartmentNameAr?.trim() ||
      unassignedLabel
    );
  }

  get additionalDepartmentIds(): string[] {
    return this.data.additionalDepartmentIds ?? [];
  }

  get additionalDepartmentNames(): string[] {
    return this.data.additionalDepartmentNames ?? [];
  }

  get jobDefinitionId(): string | null {
    return this.data.jobDefinitionId ?? null;
  }

  get jobGradeId(): string | null {
    return this.data.jobGradeId ?? null;
  }

  get jobGradeLabel(): string {
    return this.data.jobGradeLabel ?? "—";
  }

  get directManagerId(): string | null {
    return this.data.directManagerId ?? null;
  }

  get directManagerName(): string {
    return this.data.directManagerName ?? "—";
  }

  get status(): string {
    if (this.data.status) return this.data.status;
    if (!this.data.isActive) return "Ended";
    if (this.data.endDate && new Date(this.data.endDate) <= new Date()) return "Ended";
    if (this.data.hireDate && new Date(this.data.hireDate) > new Date()) return "PendingStart";
    return "Active";
  }

  get isActive(): boolean {
    return this.data.isActive;
  }

  get endDate(): string | null {
    return this.data.endDate ?? null;
  }

  get terminationReason(): string | null {
    return this.data.terminationReason ?? null;
  }

  get terminationNotes(): string | null {
    return this.data.terminationNotes ?? null;
  }

  get probationStartDate(): string | null {
    return this.data.probationStartDate ?? null;
  }

  get probationEndDate(): string | null {
    return this.data.probationEndDate ?? null;
  }

  get probationOutcome(): string | null {
    return this.data.probationOutcome ?? null;
  }

  get probationNotes(): string | null {
    return this.data.probationNotes ?? null;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt ?? undefined;
  }

  get rowVersion(): string | null {
    return this.data.rowVersion ?? null;
  }

  /**
   * Creates an immutable copy of the entity with updated staff member data.
   *
   * @param updates - Partial properties to merge into the entity.
   * @returns A new StaffMember instance with updated values.
   */
  copyWith(updates: Partial<StaffMemberData>): StaffMember {
    return new StaffMember({ ...this.data, ...updates });
  }
}
