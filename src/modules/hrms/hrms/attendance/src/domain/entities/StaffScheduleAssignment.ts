export interface StaffScheduleAssignmentData {
  id: string;
  staffMemberId: string;
  staffMemberName: string;
  employeeCode: string;
  workScheduleId: string;
  workScheduleName: string;
  workScheduleCode: string;
  weeklyHours: number;
  effectiveStartDate: string;
  effectiveEndDate?: string | null;
  isPrimary: boolean;
  isActive: boolean;
  notes?: string | null;
  createdAt?: string;
  modifiedAt?: string | null;
}

export class StaffScheduleAssignment {
  constructor(private readonly data: StaffScheduleAssignmentData) {}

  get id() {
    return this.data.id;
  }
  get staffMemberId() {
    return this.data.staffMemberId;
  }
  get staffMemberName() {
    return this.data.staffMemberName;
  }
  get employeeCode() {
    return this.data.employeeCode;
  }
  get workScheduleId() {
    return this.data.workScheduleId;
  }
  get workScheduleName() {
    return this.data.workScheduleName;
  }
  get workScheduleCode() {
    return this.data.workScheduleCode;
  }
  get weeklyHours() {
    return this.data.weeklyHours;
  }
  get effectiveStartDate() {
    return this.data.effectiveStartDate;
  }
  get effectiveEndDate() {
    return this.data.effectiveEndDate;
  }
  get isPrimary() {
    return this.data.isPrimary;
  }
  get isActive() {
    return this.data.isActive;
  }
  get notes() {
    return this.data.notes;
  }
  get createdAt() {
    return this.data.createdAt;
  }
  get modifiedAt() {
    return this.data.modifiedAt;
  }

  copyWith(updates: Partial<StaffScheduleAssignmentData>): StaffScheduleAssignment {
    return new StaffScheduleAssignment({ ...this.data, ...updates });
  }
}
