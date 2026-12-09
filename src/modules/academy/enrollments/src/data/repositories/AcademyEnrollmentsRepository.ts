import type { IAcademyEnrollmentsRepository } from "../../domain/interfaces/IAcademyEnrollmentsRepository";
import type { IAcademyEnrollmentsService } from "../../domain/interfaces/IAcademyEnrollmentsService";
import type {
  AcademyEnrollment,
  ActivateEnrollmentPayload,
  ConfirmEnrollmentExternalSettlementPayload,
  CreateEnrollmentPayload,
  FinanceHandoffPayload,
  WithdrawEnrollmentPayload,
} from "../../domain/entities/AcademyEnrollment";

/**
 * Repository for Academy enrollment operations.
 */
export class AcademyEnrollmentsRepository implements IAcademyEnrollmentsRepository {
  constructor(private readonly service: IAcademyEnrollmentsService) {}

  async getEnrollments(
    offeringId?: string,
    athleteId?: string,
    status?: string,
    billingStatus?: string,
    branchId?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<AcademyEnrollment[]> {
    return await this.service.getEnrollments(
      offeringId,
      athleteId,
      status,
      billingStatus,
      branchId,
      sortBy,
      sortDirection,
    );
  }

  async getEnrollmentById(id: string): Promise<AcademyEnrollment> {
    return await this.service.getEnrollmentById(id);
  }

  async createEnrollment(
    payload: CreateEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    return await this.service.createEnrollment(payload, idempotencyKey);
  }

  async handoffToFinance(
    enrollmentId: string,
    payload?: FinanceHandoffPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    return await this.service.handoffToFinance(enrollmentId, payload, idempotencyKey);
  }

  async confirmExternalSettlement(
    enrollmentId: string,
    payload: ConfirmEnrollmentExternalSettlementPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    return await this.service.confirmExternalSettlement(enrollmentId, payload, idempotencyKey);
  }

  async activateEnrollment(
    enrollmentId: string,
    payload?: ActivateEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    return await this.service.activateEnrollment(enrollmentId, payload, idempotencyKey);
  }

  async withdrawEnrollment(
    enrollmentId: string,
    payload?: WithdrawEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    return await this.service.withdrawEnrollment(enrollmentId, payload, idempotencyKey);
  }
}
