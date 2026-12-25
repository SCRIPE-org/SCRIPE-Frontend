export interface PersonalRecordResponseDto {
  id: string;
  staffMemberId: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  nationality?: string | null;
  maritalStatus?: string | null;
  militaryStatus: string;
  nationalId?: string | null;
  socialInsuranceNumber?: string | null;
  taxId?: string | null;
  emergencyContactName?: string | null;
  emergencyContactRelationship?: string | null;
  emergencyContactPhone?: string | null;
  dependentsCount: number;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  iban?: string | null;
  swiftCode?: string | null;
  medicalFitnessStatus: string;
  medicalCertificateExpiryDate?: string | null;
  medicalRestrictions?: string | null;
  notes?: string | null;
  isMasked: boolean;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface UpsertPersonalRecordModel {
  dateOfBirth?: string | null;
  gender?: string | null;
  nationality?: string | null;
  maritalStatus?: string | null;
  militaryStatus?: string | null;
  nationalId?: string | null;
  socialInsuranceNumber?: string | null;
  taxId?: string | null;
  emergencyContactName?: string | null;
  emergencyContactRelationship?: string | null;
  emergencyContactPhone?: string | null;
  dependentsCount: number;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  iban?: string | null;
  swiftCode?: string | null;
  medicalFitnessStatus?: string | null;
  medicalCertificateExpiryDate?: string | null;
  medicalRestrictions?: string | null;
  notes?: string | null;
  clearFields?: string[];
}
