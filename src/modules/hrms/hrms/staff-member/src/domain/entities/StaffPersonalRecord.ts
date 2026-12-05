export interface StaffPersonalRecordData {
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

export class StaffPersonalRecord {
  constructor(private readonly data: StaffPersonalRecordData) {}

  get id(): string {
    return this.data.id;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get dateOfBirth(): string | null {
    return this.data.dateOfBirth ?? null;
  }
  get gender(): string | null {
    return this.data.gender ?? null;
  }
  get nationality(): string | null {
    return this.data.nationality ?? null;
  }
  get maritalStatus(): string | null {
    return this.data.maritalStatus ?? null;
  }
  get militaryStatus(): string {
    return this.data.militaryStatus ?? "NotApplicable";
  }
  get nationalId(): string | null {
    return this.data.nationalId ?? null;
  }
  get socialInsuranceNumber(): string | null {
    return this.data.socialInsuranceNumber ?? null;
  }
  get taxId(): string | null {
    return this.data.taxId ?? null;
  }
  get emergencyContactName(): string | null {
    return this.data.emergencyContactName ?? null;
  }
  get emergencyContactRelationship(): string | null {
    return this.data.emergencyContactRelationship ?? null;
  }
  get emergencyContactPhone(): string | null {
    return this.data.emergencyContactPhone ?? null;
  }
  get dependentsCount(): number {
    return this.data.dependentsCount ?? 0;
  }
  get bankName(): string | null {
    return this.data.bankName ?? null;
  }
  get bankAccountNumber(): string | null {
    return this.data.bankAccountNumber ?? null;
  }
  get iban(): string | null {
    return this.data.iban ?? null;
  }
  get swiftCode(): string | null {
    return this.data.swiftCode ?? null;
  }
  get medicalFitnessStatus(): string {
    return this.data.medicalFitnessStatus ?? "NotSpecified";
  }
  get medicalCertificateExpiryDate(): string | null {
    return this.data.medicalCertificateExpiryDate ?? null;
  }
  get medicalRestrictions(): string | null {
    return this.data.medicalRestrictions ?? null;
  }
  get notes(): string | null {
    return this.data.notes ?? null;
  }
  get isMasked(): boolean {
    return this.data.isMasked ?? false;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }
  get modifiedAt(): string | null {
    return this.data.modifiedAt ?? null;
  }

  copyWith(updates: Partial<StaffPersonalRecordData>): StaffPersonalRecord {
    return new StaffPersonalRecord({ ...this.data, ...updates });
  }
}
