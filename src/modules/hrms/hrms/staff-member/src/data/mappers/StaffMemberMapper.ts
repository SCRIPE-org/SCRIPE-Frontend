/**
 * StaffMember Mapper
 *
 * Converts between StaffMemberModel (DTO) and StaffMember (Entity).
 * Repository uses this to transform service responses.
 */
import { StaffMember, type StaffMemberData } from "../../domain/entities/StaffMember";
import { StaffMemberModel, type StaffMemberJson } from "../models/StaffMemberModel";

/**
 * Documentation for module export
 */
export class StaffMemberMapper {
  /**
   * Convert StaffMemberModel to StaffMember Entity
   */
  static toEntity(model: StaffMemberModel): StaffMember {
    const data: StaffMemberData = {
      id: model.id,
      identityUserId: model.identityUserId,
      fullName: model.fullName,
      firstName: model.firstName,
      lastName: model.lastName,
      email: model.email,
      phone: model.phone,
      jobTitle: model.jobTitle,
      employeeCode: model.employeeCode,
      hireDate: model.hireDate,
      homeBranchId: model.homeBranchId,
      homeBranchName: model.homeBranchName,
      primaryDepartmentId: model.primaryDepartmentId,
      primaryDepartmentName: model.primaryDepartmentName,
      primaryDepartmentNameEn: model.primaryDepartmentNameEn ?? null,
      primaryDepartmentNameAr: model.primaryDepartmentNameAr ?? null,
      additionalDepartmentIds: model.additionalDepartmentIds,
      additionalDepartmentNames: model.additionalDepartmentNames,
      jobDefinitionId: model.jobDefinitionId,
      jobGradeId: model.jobGradeId,
      jobGradeLabel: model.jobGradeLabel,
      directManagerId: model.directManagerId,
      directManagerName: model.directManagerName,
      status: model.status,
      isActive: model.isActive,
      endDate: model.endDate,
      terminationReason: model.terminationReason,
      terminationNotes: model.terminationNotes,
      probationStartDate: model.probationStartDate,
      probationEndDate: model.probationEndDate,
      probationOutcome: model.probationOutcome,
      probationNotes: model.probationNotes,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
      rowVersion: model.rowVersion ?? null,
    };
    return new StaffMember(data);
  }

  /**
   * Convert StaffMember Entity to StaffMemberModel
   */
  static toModel(entity: StaffMember): StaffMemberModel {
    return new StaffMemberModel(
      entity.id,
      entity.identityUserId,
      entity.firstName,
      entity.lastName,
      entity.email,
      entity.phone,
      entity.jobTitle,
      entity.employeeCode,
      entity.hireDate,
      entity.homeBranchId,
      entity.homeBranchName,
      entity.primaryDepartmentId,
      entity.primaryDepartmentName,
      entity.additionalDepartmentIds,
      entity.additionalDepartmentNames,
      entity.jobDefinitionId,
      entity.jobGradeId,
      entity.jobGradeLabel,
      entity.directManagerId,
      entity.directManagerName,
      entity.status,
      entity.isActive,
      entity.createdAt,
      entity.modifiedAt,
      entity.endDate,
      entity.terminationReason,
      entity.terminationNotes,
      entity.probationStartDate,
      entity.probationEndDate,
      entity.probationOutcome,
      entity.probationNotes,
      entity.fullName,
      entity.primaryDepartmentNameEn,
      entity.primaryDepartmentNameAr,
      entity.rowVersion,
    );
  }

  /**
   * Convert StaffMemberJson (raw API) to StaffMember Entity
   */
  static fromJsonToEntity(json: StaffMemberJson): StaffMember {
    const model = StaffMemberModel.fromJson(json);
    return StaffMemberMapper.toEntity(model);
  }
}
