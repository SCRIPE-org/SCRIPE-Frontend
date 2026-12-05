export interface StaffShiftAssignmentData {
  id: string;
  staffMemberId: string;
  staffMemberName: string;
  employeeCode: string;
  shiftTemplateId: string;
  shiftTemplateName: string;
  shiftTemplateCode: string;
  date: string;
  customStartTime?: string | null;
  customEndTime?: string | null;
  isOvernight: boolean;
  durationHours: number;
  colorHex?: string | null;
  notes?: string | null;
  createdAt?: string;
  modifiedAt?: string | null;
}

export class StaffShiftAssignment {
  constructor(private readonly data: StaffShiftAssignmentData) {}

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
  get shiftTemplateId() {
    return this.data.shiftTemplateId;
  }
  get shiftTemplateName() {
    return this.data.shiftTemplateName;
  }
  get shiftTemplateCode() {
    return this.data.shiftTemplateCode;
  }
  get date() {
    return this.data.date;
  }
  get customStartTime() {
    return this.data.customStartTime;
  }
  get customEndTime() {
    return this.data.customEndTime;
  }
  get isOvernight() {
    return this.data.isOvernight;
  }
  get durationHours() {
    return this.data.durationHours;
  }
  get colorHex() {
    return this.data.colorHex;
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

  copyWith(updates: Partial<StaffShiftAssignmentData>): StaffShiftAssignment {
    return new StaffShiftAssignment({ ...this.data, ...updates });
  }
}
