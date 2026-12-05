/**
 * Employment Lifecycle Models (DTOs)
 *
 * DTO contracts for employee lifecycle transitions and history events.
 */

export interface EmploymentLifecycleChangeJson {
  id: string;
  staffMemberId: string;
  changeType: string;
  effectiveDate: string;
  reason?: string | null;
  notes?: string | null;
  previousSummary?: string | null;
  newSummary?: string | null;
  previousHomeBranchId?: string | null;
  newHomeBranchId?: string | null;
  previousPrimaryDepartmentId?: string | null;
  newPrimaryDepartmentId?: string | null;
  previousJobDefinitionId?: string | null;
  newJobDefinitionId?: string | null;
  previousJobGradeId?: string | null;
  newJobGradeId?: string | null;
  previousDirectManagerId?: string | null;
  newDirectManagerId?: string | null;
  previousEndDate?: string | null;
  newEndDate?: string | null;
  metadata?: Record<string, string | null> | null;
  createdAt: string;
  createdBy?: string | null;
}

export interface TransferEmployeeRequestJson {
  newHomeBranchId: string;
  newPrimaryDepartmentId?: string | null;
  newAdditionalDepartmentIds?: string[];
  effectiveDate: string;
  reason?: string | null;
  notes?: string | null;
}

export interface ChangeEmployeeJobRequestJson {
  newJobDefinitionId?: string | null;
  newJobGradeId?: string | null;
  newJobTitle?: string | null;
  effectiveDate: string;
  isPromotion?: boolean;
  reason?: string | null;
  notes?: string | null;
}

export interface ChangeEmployeeManagerRequestJson {
  newDirectManagerId?: string | null;
  effectiveDate: string;
  reason?: string | null;
  notes?: string | null;
}

export interface EvaluateProbationRequestJson {
  outcome: "Passed" | "Extended" | "Failed";
  newProbationEndDate?: string | null;
  notes?: string | null;
}

export interface TerminateEmploymentRequestJson {
  endDate: string;
  terminationReason: string;
  terminationNotes?: string | null;
}
