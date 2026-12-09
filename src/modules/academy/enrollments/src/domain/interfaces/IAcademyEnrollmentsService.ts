import type {
  AcademyEnrollment,
  ActivateEnrollmentPayload,
  ConfirmEnrollmentExternalSettlementPayload,
  CreateEnrollmentPayload,
  FinanceHandoffPayload,
  WithdrawEnrollmentPayload,
} from "../entities/AcademyEnrollment";

/**
 * Service contract for Academy enrollment CRUD and lifecycle transitions.
 */
export interface IAcademyEnrollmentsService {
  getEnrollments(
    offeringId?: string,
    athleteId?: string,
    status?: string,
    billingStatus?: string,
    branchId?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<AcademyEnrollment[]>;
  getEnrollmentById(id: string): Promise<AcademyEnrollment>;
  createEnrollment(
    payload: CreateEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment>;
  handoffToFinance(
    enrollmentId: string,
    payload?: FinanceHandoffPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment>;
  confirmExternalSettlement(
    enrollmentId: string,
    payload: ConfirmEnrollmentExternalSettlementPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment>;
  activateEnrollment(
    enrollmentId: string,
    payload?: ActivateEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment>;
  withdrawEnrollment(
    enrollmentId: string,
    payload?: WithdrawEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment>;
}
