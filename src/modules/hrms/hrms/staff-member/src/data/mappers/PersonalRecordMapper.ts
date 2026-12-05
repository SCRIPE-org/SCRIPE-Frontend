import { StaffPersonalRecord } from "../../domain/entities/StaffPersonalRecord";
import type { PersonalRecordResponseDto } from "../models/PersonalRecordModel";

export class PersonalRecordMapper {
  static toDomain(dto: PersonalRecordResponseDto): StaffPersonalRecord {
    return new StaffPersonalRecord({
      id: dto.id,
      staffMemberId: dto.staffMemberId,
      dateOfBirth: dto.dateOfBirth ?? null,
      gender: dto.gender ?? null,
      nationality: dto.nationality ?? null,
      maritalStatus: dto.maritalStatus ?? null,
      militaryStatus: dto.militaryStatus ?? "NotApplicable",
      nationalId: dto.nationalId ?? null,
      socialInsuranceNumber: dto.socialInsuranceNumber ?? null,
      taxId: dto.taxId ?? null,
      emergencyContactName: dto.emergencyContactName ?? null,
      emergencyContactRelationship: dto.emergencyContactRelationship ?? null,
      emergencyContactPhone: dto.emergencyContactPhone ?? null,
      dependentsCount: dto.dependentsCount ?? 0,
      bankName: dto.bankName ?? null,
      bankAccountNumber: dto.bankAccountNumber ?? null,
      iban: dto.iban ?? null,
      swiftCode: dto.swiftCode ?? null,
      medicalFitnessStatus: dto.medicalFitnessStatus ?? "NotSpecified",
      medicalCertificateExpiryDate: dto.medicalCertificateExpiryDate ?? null,
      medicalRestrictions: dto.medicalRestrictions ?? null,
      notes: dto.notes ?? null,
      isMasked: Boolean(dto.isMasked),
      createdAt: dto.createdAt,
      modifiedAt: dto.modifiedAt ?? null,
    });
  }

  static toEntity(dto: PersonalRecordResponseDto): StaffPersonalRecord {
    return PersonalRecordMapper.toDomain(dto);
  }
}
