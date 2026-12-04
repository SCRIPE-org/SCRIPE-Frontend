/**
 * Department Domain Entity
 *
 * Immutable domain model representing an organizational department.
 */
export interface DepartmentData {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  nameAr: string;
  branchId: string;
  branchName?: string | null;
  parentDepartmentId?: string | null;
  parentDepartmentName?: string | null;
  description?: string | null;
  isActive: boolean;
  createdAt?: string | null;
  modifiedAt?: string | null;
}

export class Department {
  constructor(private readonly data: DepartmentData) {}

  get id(): string {
    return this.data.id;
  }

  get code(): string {
    return this.data.code;
  }

  get name(): string {
    return this.data.name;
  }

  get nameEn(): string {
    return this.data.nameEn;
  }

  get nameAr(): string {
    return this.data.nameAr;
  }

  get branchId(): string {
    return this.data.branchId;
  }

  get branchName(): string | null {
    return this.data.branchName ?? null;
  }

  get parentDepartmentId(): string | null {
    return this.data.parentDepartmentId ?? null;
  }

  get parentDepartmentName(): string | null {
    return this.data.parentDepartmentName ?? null;
  }

  get description(): string | null {
    return this.data.description ?? null;
  }

  get isActive(): boolean {
    return this.data.isActive;
  }

  get createdAt(): string | null {
    return this.data.createdAt ?? null;
  }

  get modifiedAt(): string | null {
    return this.data.modifiedAt ?? null;
  }

  /**
   * Resolves the localized display name for the active UI language.
   */
  displayName(language: string): string {
    if (language === "ar") {
      return (
        this.data.nameAr?.trim() ||
        this.data.nameEn?.trim() ||
        this.data.name?.trim() ||
        this.data.code
      );
    }
    return (
      this.data.nameEn?.trim() ||
      this.data.name?.trim() ||
      this.data.nameAr?.trim() ||
      this.data.code
    );
  }

  copyWith(updates: Partial<DepartmentData>): Department {
    return new Department({ ...this.data, ...updates });
  }
}
