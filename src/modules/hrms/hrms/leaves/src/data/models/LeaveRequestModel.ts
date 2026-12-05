import type { LeaveCategory } from "../../domain/entities/LeaveType";
import type { LeaveRequestData, LeaveRequestStatus } from "../../domain/entities/LeaveRequest";

export interface LeaveRequestJson {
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

export interface LeaveRequestListJson {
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
  hasAttachment: boolean;
  createdAt: string;
}

export type LeaveRequestListModel = LeaveRequestModel;

export class LeaveRequestModel {
  constructor(public readonly data: LeaveRequestData) {}

  static fromJson(json: LeaveRequestJson | LeaveRequestListJson): LeaveRequestModel {
    return new LeaveRequestModel({
      id: json.id,
      staffMemberId: json.staffMemberId,
      employeeCode: json.employeeCode ?? "",
      staffFullName: json.staffFullName ?? "",
      departmentName: json.departmentName,
      branchName: json.branchName,
      leaveTypeId: json.leaveTypeId,
      leaveTypeCode: json.leaveTypeCode ?? "",
      leaveTypeNameEn: json.leaveTypeNameEn ?? "",
      leaveTypeNameAr: json.leaveTypeNameAr ?? "",
      category: json.category,
      deductsFromAnnualBalance: json.deductsFromAnnualBalance ?? true,
      startDate: json.startDate,
      endDate: json.endDate,
      totalDays: json.totalDays ?? 0,
      status: json.status,
      reason: "reason" in json ? (json.reason ?? "") : "",
      attachmentMediaId: "attachmentMediaId" in json ? json.attachmentMediaId : undefined,
      attachmentFileName: "attachmentFileName" in json ? json.attachmentFileName : undefined,
      decisionByUserId: "decisionByUserId" in json ? json.decisionByUserId : undefined,
      decisionAt: "decisionAt" in json ? json.decisionAt : undefined,
      decisionReason: "decisionReason" in json ? json.decisionReason : undefined,
      cancellationReason: "cancellationReason" in json ? json.cancellationReason : undefined,
      cancelledAt: "cancelledAt" in json ? json.cancelledAt : undefined,
      cancelledByUserId: "cancelledByUserId" in json ? json.cancelledByUserId : undefined,
      createdAt: json.createdAt,
    });
  }

  toJson(): LeaveRequestJson {
    return { ...this.data };
  }
}

export interface CreateLeaveRequestPayload {
  staffMemberId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  totalDays?: number | null;
  reason: string;
  attachmentMediaId?: string | null;
  attachmentFileName?: string | null;
}

export interface ApproveLeaveRequestPayload {
  decisionReason?: string | null;
}

export interface RejectLeaveRequestPayload {
  reason: string;
}

export interface CancelLeaveRequestPayload {
  reason: string;
}
