import type { LeaveBalanceData } from "../../domain/entities/LeaveBalance";
import type {
  LeaveBalanceMovementData,
  LeaveBalanceMovementType,
} from "../../domain/entities/LeaveBalanceMovement";

export interface LeaveBalanceJson {
  id: string;
  staffMemberId: string;
  employeeCode: string;
  staffFullName: string;
  departmentName?: string | null;
  branchName?: string | null;
  leaveYear: number;
  entitledDays: number;
  openingBalanceDays: number;
  carriedOverDays: number;
  adjustedDays: number;
  usedDays: number;
  remainingDays: number;
  priorServiceYears?: number;
  hasVerifiedDisability?: boolean;
  isHazardousLocation?: boolean;
  companyPolicyDaysOverride?: number | null;
  entitlementRuleApplied?: string | null;
  requiresReview: boolean;
  reviewReason?: string | null;
  notes?: string | null;
  updatedAt?: string;
}

export interface LeaveBalanceMovementJson {
  id: string;
  leaveBalanceId: string;
  staffMemberId: string;
  movementType: LeaveBalanceMovementType;
  amountDays: number;
  balanceAfter: number;
  reason: string;
  referenceId?: string | null;
  idempotencyKey?: string | null;
  createdAt: string;
}

export class LeaveBalanceModel {
  constructor(public readonly data: LeaveBalanceData) {}

  static fromJson(json: LeaveBalanceJson): LeaveBalanceModel {
    return new LeaveBalanceModel({
      id: json.id,
      staffMemberId: json.staffMemberId,
      employeeCode: json.employeeCode ?? "",
      staffFullName: json.staffFullName ?? "",
      departmentName: json.departmentName,
      branchName: json.branchName,
      leaveYear: json.leaveYear ?? 0,
      entitledDays: json.entitledDays ?? 0,
      openingBalanceDays: json.openingBalanceDays ?? 0,
      carriedOverDays: json.carriedOverDays ?? 0,
      adjustedDays: json.adjustedDays ?? 0,
      usedDays: json.usedDays ?? 0,
      remainingDays: json.remainingDays ?? 0,
      priorServiceYears: json.priorServiceYears ?? 0,
      hasVerifiedDisability: json.hasVerifiedDisability ?? false,
      isHazardousLocation: json.isHazardousLocation ?? false,
      companyPolicyDaysOverride: json.companyPolicyDaysOverride,
      entitlementRuleApplied: json.entitlementRuleApplied,
      requiresReview: json.requiresReview ?? false,
      reviewReason: json.reviewReason,
      notes: json.notes,
      updatedAt: json.updatedAt,
    });
  }

  toJson(): LeaveBalanceJson {
    return { ...this.data };
  }
}

export class LeaveBalanceMovementModel {
  constructor(public readonly data: LeaveBalanceMovementData) {}

  static fromJson(json: LeaveBalanceMovementJson): LeaveBalanceMovementModel {
    return new LeaveBalanceMovementModel({
      id: json.id,
      leaveBalanceId: json.leaveBalanceId,
      staffMemberId: json.staffMemberId,
      movementType: json.movementType,
      amountDays: json.amountDays ?? 0,
      balanceAfter: json.balanceAfter ?? 0,
      reason: json.reason ?? "",
      referenceId: json.referenceId,
      idempotencyKey: json.idempotencyKey,
      createdAt: json.createdAt ?? "",
    });
  }

  toJson(): LeaveBalanceMovementJson {
    return { ...this.data };
  }
}
