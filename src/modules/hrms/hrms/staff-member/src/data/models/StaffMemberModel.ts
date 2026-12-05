/**
 * StaffMember Model (DTO)
 *
 * Represents the API data transfer object for StaffMember.
 * Service uses this for API communication.
 * Mapper converts between StaffMemberModel <-> StaffMember Entity.
 */

/**
 * StaffMember JSON shape from API (Phase 01 Evolved)
 */
export interface StaffMemberJson {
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
  additionalDepartmentIds?: string[] | null;
  additionalDepartmentNames?: string[] | null;
  jobDefinitionId?: string | null;
  jobGradeId?: string | null;
  jobGradeLabel?: string | null;
  directManagerId?: string | null;
  directManagerName?: string | null;
  status?: string | null;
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
 * Paginated StaffMember list response from API
 */
export interface StaffMemberListResponseJson {
  items: StaffMemberJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * StaffMember Model class
 *
 * Wraps API JSON with fromJson/toJson methods.
 */
export class StaffMemberModel {
  constructor(
    public readonly id: string,
    public readonly identityUserId: string | null,
    public readonly firstName: string,
    public readonly lastName: string,
    public readonly email: string | null,
    public readonly phone: string | null,
    public readonly jobTitle: string | null,
    public readonly employeeCode: string | null,
    public readonly hireDate: string | null,
    public readonly homeBranchId: string | null,
    public readonly homeBranchName: string | null,
    public readonly primaryDepartmentId: string | null,
    public readonly primaryDepartmentName: string | null,
    public readonly additionalDepartmentIds: string[],
    public readonly additionalDepartmentNames: string[],
    public readonly jobDefinitionId: string | null,
    public readonly jobGradeId: string | null,
    public readonly jobGradeLabel: string | null,
    public readonly directManagerId: string | null,
    public readonly directManagerName: string | null,
    public readonly status: string,
    public readonly isActive: boolean,
    public readonly createdAt: string,
    public readonly modifiedAt?: string | null,
    public readonly endDate?: string | null,
    public readonly terminationReason?: string | null,
    public readonly terminationNotes?: string | null,
    public readonly probationStartDate?: string | null,
    public readonly probationEndDate?: string | null,
    public readonly probationOutcome?: string | null,
    public readonly probationNotes?: string | null,
    public readonly fullName?: string | null,
    public readonly primaryDepartmentNameEn?: string | null,
    public readonly primaryDepartmentNameAr?: string | null,
    public readonly rowVersion?: string | null,
  ) {}

  /**
   * Create StaffMemberModel from API JSON
   */
  static fromJson(json: StaffMemberJson): StaffMemberModel {
    return new StaffMemberModel(
      json.id,
      json.identityUserId ?? null,
      json.firstName ?? "",
      json.lastName ?? "",
      json.email ?? null,
      json.phone ?? null,
      json.jobTitle ?? null,
      json.employeeCode ?? null,
      json.hireDate ?? null,
      json.homeBranchId ?? null,
      json.homeBranchName ?? null,
      json.primaryDepartmentId ?? null,
      json.primaryDepartmentName ?? null,
      json.additionalDepartmentIds ?? [],
      json.additionalDepartmentNames ?? [],
      json.jobDefinitionId ?? null,
      json.jobGradeId ?? null,
      json.jobGradeLabel ?? null,
      json.directManagerId ?? null,
      json.directManagerName ?? null,
      json.status ?? (json.isActive ? "Active" : "Inactive"),
      json.isActive ?? true,
      json.createdAt,
      json.modifiedAt ?? null,
      json.endDate ?? null,
      json.terminationReason ?? null,
      json.terminationNotes ?? null,
      json.probationStartDate ?? null,
      json.probationEndDate ?? null,
      json.probationOutcome ?? null,
      json.probationNotes ?? null,
      json.fullName ?? null,
      json.primaryDepartmentNameEn ?? null,
      json.primaryDepartmentNameAr ?? null,
      json.rowVersion ?? null,
    );
  }

  /**
   * Convert StaffMemberModel to API JSON
   */
  toJson(): StaffMemberJson {
    return {
      id: this.id,
      identityUserId: this.identityUserId,
      fullName: this.fullName,
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      phone: this.phone,
      jobTitle: this.jobTitle,
      employeeCode: this.employeeCode,
      hireDate: this.hireDate,
      homeBranchId: this.homeBranchId,
      homeBranchName: this.homeBranchName,
      primaryDepartmentId: this.primaryDepartmentId,
      primaryDepartmentName: this.primaryDepartmentName,
      primaryDepartmentNameEn: this.primaryDepartmentNameEn,
      primaryDepartmentNameAr: this.primaryDepartmentNameAr,
      additionalDepartmentIds: this.additionalDepartmentIds,
      additionalDepartmentNames: this.additionalDepartmentNames,
      jobDefinitionId: this.jobDefinitionId,
      jobGradeId: this.jobGradeId,
      jobGradeLabel: this.jobGradeLabel,
      directManagerId: this.directManagerId,
      directManagerName: this.directManagerName,
      status: this.status,
      isActive: this.isActive,
      endDate: this.endDate,
      terminationReason: this.terminationReason,
      terminationNotes: this.terminationNotes,
      probationStartDate: this.probationStartDate,
      probationEndDate: this.probationEndDate,
      probationOutcome: this.probationOutcome,
      probationNotes: this.probationNotes,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
      rowVersion: this.rowVersion ?? null,
    };
  }
}
