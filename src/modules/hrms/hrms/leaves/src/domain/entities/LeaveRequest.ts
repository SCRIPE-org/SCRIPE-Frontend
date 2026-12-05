import type { LeaveCategory } from "./LeaveType";

export type LeaveRequestStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";

export interface LeaveRequestData {
  id: string;
  staffMemberId: string;
  employeeCode: string;
  staffFullName: string;
  departmentName?: string | null;
  branchName?: string | null;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeNameEn: string;
  leaveTypeNameAr: string;
  category: LeaveCategory;
  deductsFromAnnualBalance: boolean;
  startDate: string;
  endDate: string;
  totalDays: number;
  status: LeaveRequestStatus;
  reason: string;
  attachmentMediaId?: string | null;
  attachmentFileName?: string | null;
  decisionByUserId?: string | null;
  decisionAt?: string | null;
  decisionReason?: string | null;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  cancelledByUserId?: string | null;
  createdAt: string;
}

export class LeaveRequest {
  constructor(private readonly data: LeaveRequestData) {}

  get id(): string {
    return this.data.id;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get employeeCode(): string {
    return this.data.employeeCode;
  }
  get staffFullName(): string {
    return this.data.staffFullName;
  }
  get departmentName(): string | null | undefined {
    return this.data.departmentName;
  }
  get branchName(): string | null | undefined {
    return this.data.branchName;
  }
  get leaveTypeId(): string {
    return this.data.leaveTypeId;
  }
  get leaveTypeCode(): string {
    return this.data.leaveTypeCode;
  }
  get leaveTypeNameEn(): string {
    return this.data.leaveTypeNameEn;
  }
  get leaveTypeNameAr(): string {
    return this.data.leaveTypeNameAr;
  }
  get category(): LeaveCategory {
    return this.data.category;
  }
  get deductsFromAnnualBalance(): boolean {
    return this.data.deductsFromAnnualBalance;
  }
  get startDate(): string {
    return this.data.startDate;
  }
  get endDate(): string {
    return this.data.endDate;
  }
  get totalDays(): number {
    return this.data.totalDays;
  }
  get status(): LeaveRequestStatus {
    return this.data.status;
  }
  get reason(): string {
    return this.data.reason;
  }
  get attachmentMediaId(): string | null | undefined {
    return this.data.attachmentMediaId;
  }
  get attachmentFileName(): string | null | undefined {
    return this.data.attachmentFileName;
  }
  get decisionByUserId(): string | null | undefined {
    return this.data.decisionByUserId;
  }
  get decisionAt(): string | null | undefined {
    return this.data.decisionAt;
  }
  get decisionReason(): string | null | undefined {
    return this.data.decisionReason;
  }
  get cancellationReason(): string | null | undefined {
    return this.data.cancellationReason;
  }
  get cancelledAt(): string | null | undefined {
    return this.data.cancelledAt;
  }
  get cancelledByUserId(): string | null | undefined {
    return this.data.cancelledByUserId;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }

  get canApprove(): boolean {
    return this.data.status === "Pending";
  }

  get canReject(): boolean {
    return this.data.status === "Pending";
  }

  get canCancel(): boolean {
    return this.data.status === "Pending" || this.data.status === "Approved";
  }

  get hasAttachment(): boolean {
    return Boolean(this.data.attachmentMediaId || this.data.attachmentFileName);
  }

  get leaveTypeName(): string {
    return this.data.leaveTypeNameEn;
  }

  get isPending(): boolean {
    return this.data.status === "Pending";
  }

  get isApproved(): boolean {
    return this.data.status === "Approved";
  }

  get isRejected(): boolean {
    return this.data.status === "Rejected";
  }

  get isCancelled(): boolean {
    return this.data.status === "Cancelled";
  }

  copyWith(updates: Partial<LeaveRequestData>): LeaveRequest {
    return new LeaveRequest({ ...this.data, ...updates });
  }
}
