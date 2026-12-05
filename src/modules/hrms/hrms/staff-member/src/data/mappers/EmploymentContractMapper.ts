import { EmploymentContract } from "../../domain/entities/EmploymentContract";
import { EmploymentContractResponseDto } from "../models/EmploymentContractModel";

export class EmploymentContractMapper {
  static toDomain(dto: EmploymentContractResponseDto): EmploymentContract {
    return new EmploymentContract({
      id: dto.id,
      staffMemberId: dto.staffMemberId,
      contractNumber: dto.contractNumber || "",
      contractType: dto.contractType,
      status: dto.status,
      startDate: dto.startDate,
      endDate: dto.endDate,
      signedDate: dto.signedDate,
      jobTitle: dto.jobTitle,
      jobGradeId: dto.jobGradeId,
      legalEmployerName: dto.legalEmployerName,
      workingHoursPerWeek: dto.workingHoursPerWeek ?? 40,
      noticePeriodDays: dto.noticePeriodDays ?? 30,
      baseSalary: dto.baseSalary,
      currency: dto.currency || "EGP",
      documentMediaId: dto.documentMediaId,
      documentFileName: dto.documentFileName,
      notes: dto.notes,
      previousContractId: dto.previousContractId,
      amendmentReason: dto.amendmentReason,
      isActive: Boolean(dto.isActive),
      expiringSoon: Boolean(dto.expiringSoon),
      isExpired: Boolean(dto.isExpired),
      createdAt: dto.createdAt,
    });
  }

  static toEntity(dto: EmploymentContractResponseDto): EmploymentContract {
    return EmploymentContractMapper.toDomain(dto);
  }
}
