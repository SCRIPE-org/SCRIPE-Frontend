export interface AnnualLeaveCalculationPreviewJson {
  staffMemberId: string;
  staffFullName: string;
  hireDate: string;
  dateOfBirth?: string | null;
  leaveYear: number;
  priorServiceYears: number;
  hasVerifiedDisability: boolean;
  isHazardousLocation: boolean;
  companyPolicyDaysOverride?: number | null;
  statutoryDays: number;
  calculatedEntitledDays: number;
  ruleApplied: string;
  requiresReview: boolean;
  reviewReason?: string | null;
}

export class AnnualLeaveCalculationPreviewModel {
  constructor(public readonly data: AnnualLeaveCalculationPreviewJson) {}

  static fromJson(json: AnnualLeaveCalculationPreviewJson): AnnualLeaveCalculationPreviewModel {
    return new AnnualLeaveCalculationPreviewModel(json);
  }
}
