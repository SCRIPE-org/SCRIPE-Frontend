import type { IApiService } from "@core/interfaces/api.interface";
import type { IAcademyEnrollmentsService } from "../../domain/interfaces/IAcademyEnrollmentsService";
import type {
  AcademyEnrollment,
  ActivateEnrollmentPayload,
  ConfirmEnrollmentExternalSettlementPayload,
  CreateEnrollmentPayload,
  FinanceHandoffPayload,
  WithdrawEnrollmentPayload,
} from "../../domain/entities/AcademyEnrollment";
import { ACADEMY_ENROLLMENTS_ENDPOINTS } from "./academy-enrollments.endpoints";

function nextIdempotencyKey(explicit?: string): string {
  return explicit?.trim() || crypto.randomUUID();
}

/**
 * HTTP service for Academy enrollments with header-based Idempotency-Key support.
 */
export class AcademyEnrollmentsService implements IAcademyEnrollmentsService {
  constructor(private readonly api: IApiService) {}

  async getEnrollments(
    offeringId?: string,
    athleteId?: string,
    status?: string,
    billingStatus?: string,
    branchId?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<AcademyEnrollment[]> {
    const url = ACADEMY_ENROLLMENTS_ENDPOINTS.LIST(
      offeringId,
      athleteId,
      status,
      billingStatus,
      branchId,
      sortBy,
      sortDirection,
    );
    return await this.api.get<AcademyEnrollment[]>(url);
  }

  async getEnrollmentById(id: string): Promise<AcademyEnrollment> {
    const url = ACADEMY_ENROLLMENTS_ENDPOINTS.GET_BY_ID(id);
    return await this.api.get<AcademyEnrollment>(url);
  }

  async createEnrollment(
    payload: CreateEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    const url = ACADEMY_ENROLLMENTS_ENDPOINTS.CREATE();
    return await this.api.post<AcademyEnrollment>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async handoffToFinance(
    enrollmentId: string,
    payload?: FinanceHandoffPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    const url = ACADEMY_ENROLLMENTS_ENDPOINTS.FINANCE_HANDOFF(enrollmentId);
    return await this.api.post<AcademyEnrollment>(url, payload || {}, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async confirmExternalSettlement(
    enrollmentId: string,
    payload: ConfirmEnrollmentExternalSettlementPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    const url = ACADEMY_ENROLLMENTS_ENDPOINTS.CONFIRM_EXTERNAL_SETTLEMENT(enrollmentId);
    return await this.api.post<AcademyEnrollment>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async activateEnrollment(
    enrollmentId: string,
    payload?: ActivateEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    const url = ACADEMY_ENROLLMENTS_ENDPOINTS.ACTIVATE(enrollmentId);
    return await this.api.post<AcademyEnrollment>(url, payload || {}, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async withdrawEnrollment(
    enrollmentId: string,
    payload?: WithdrawEnrollmentPayload,
    idempotencyKey?: string,
  ): Promise<AcademyEnrollment> {
    const url = ACADEMY_ENROLLMENTS_ENDPOINTS.WITHDRAW(enrollmentId);
    return await this.api.post<AcademyEnrollment>(url, payload || {}, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }
}
