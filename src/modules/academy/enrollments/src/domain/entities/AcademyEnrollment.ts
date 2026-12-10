export type EnrollmentStatus =
  | "Draft"
  | "Review"
  | "PendingFinance"
  | "Active"
  | "Paused"
  | "Transferred"
  | "Completed"
  | "Cancelled"
  | "Withdrawn";

export type BillingStatus =
  | "Unbilled"
  | "Invoiced"
  | "Paid"
  | "Overdue"
  | "Waived"
  | "FinanceUnavailable"
  | "PendingExternalReference"
  | "ExternallyConfirmed"
  | "FreeNonCommercial";

export type EnrollmentSettlementMode =
  | "NativeFinance"
  | "ExternalSettlement"
  | "FreeNonCommercial";

export type EnrollmentExternalSettlementStatus =
  | "NotApplicable"
  | "PendingExternalReference"
  | "ExternallyConfirmed";

export interface AcademyEnrollment {
  id: string;
  athleteId: string;
  athleteNameEn?: string | null;
  athleteNameAr?: string | null;
  offeringId: string;
  offeringNameEn?: string | null;
  offeringNameAr?: string | null;
  enrollmentDate: string;
  status: EnrollmentStatus;
  catalogPriceId?: string | null;
  payerPartyId?: string | null;
  trialId?: string | null;
  priceAmount: number;
  priceCurrency: string;
  billingStatus: BillingStatus;
  financeInvoiceReference?: string | null;
  notes?: string | null;
  athleteDateOfBirth?: string | null;
  athleteExactAge?: number | null;
  athleteCompetitionAge?: number | null;
  isAgeOverride?: boolean;
  settlementMode?: EnrollmentSettlementMode;
  externalSettlementStatus?: EnrollmentExternalSettlementStatus;
  externalSettlementReference?: string | null;
  externalSettlementConfirmedAtUtc?: string | null;
}

export interface CreateEnrollmentPayload {
  athleteId: string;
  offeringId: string;
  catalogPriceId?: string | null;
  trialId?: string | null;
  priceAmount: number;
  priceCurrency?: string;
  notes?: string | null;
  ageOverrideJustification?: string | null;
  settlementMode?: EnrollmentSettlementMode | null;
  externalSettlementReference?: string | null;
}

export interface FinanceHandoffPayload {
  payerPartyId?: string | null;
  notes?: string | null;
}

export interface ConfirmEnrollmentExternalSettlementPayload {
  externalSettlementReference: string;
  notes?: string | null;
}

export interface ActivateEnrollmentPayload {
  notes?: string | null;
  commercialExceptionReason?: string | null;
  commercialExceptionJustification?: string | null;
}

export interface WithdrawEnrollmentPayload {
  reason?: string | null;
}
