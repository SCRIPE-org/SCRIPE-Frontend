import type { IApiService } from "@core/interfaces/api.interface";
import type { IAcademyTrialsService } from "../../domain/interfaces/IAcademyTrialsService";
import type {
  AcademyTrial,
  TrialRubric,
  RequestTrialPayload,
  SubmitEvaluationPayload,
  DecideTrialPayload,
} from "../../domain/entities/AcademyTrial";
import { ACADEMY_TRIALS_ENDPOINTS } from "./academy-trials.endpoints";

function nextIdempotencyKey(explicit?: string): string {
  return explicit?.trim() || crypto.randomUUID();
}

/**
 * HTTP service for Academy skill trials and dynamic sport evaluation rubrics.
 */
export class AcademyTrialsService implements IAcademyTrialsService {
  constructor(private readonly api: IApiService) {}

  async getActiveRubric(sportId?: string, sportCode?: string): Promise<TrialRubric> {
    const url = ACADEMY_TRIALS_ENDPOINTS.GET_RUBRIC(sportId, sportCode);
    return await this.api.get<TrialRubric>(url);
  }

  async getTrials(
    offeringId?: string,
    athleteId?: string,
    status?: string,
    branchId?: string,
  ): Promise<AcademyTrial[]> {
    const url = ACADEMY_TRIALS_ENDPOINTS.LIST(offeringId, athleteId, status, branchId);
    return await this.api.get<AcademyTrial[]>(url);
  }

  async getTrialById(id: string): Promise<AcademyTrial> {
    const url = ACADEMY_TRIALS_ENDPOINTS.GET_BY_ID(id);
    return await this.api.get<AcademyTrial>(url);
  }

  async requestTrial(payload: RequestTrialPayload, idempotencyKey?: string): Promise<AcademyTrial> {
    const url = ACADEMY_TRIALS_ENDPOINTS.CREATE();
    return await this.api.post<AcademyTrial>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async submitEvaluation(
    trialId: string,
    payload: SubmitEvaluationPayload,
    idempotencyKey?: string,
  ): Promise<AcademyTrial> {
    const url = ACADEMY_TRIALS_ENDPOINTS.EVALUATE(trialId);
    return await this.api.post<AcademyTrial>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async decideTrial(
    trialId: string,
    payload: DecideTrialPayload,
    idempotencyKey?: string,
  ): Promise<AcademyTrial> {
    const url = ACADEMY_TRIALS_ENDPOINTS.DECIDE(trialId);
    return await this.api.post<AcademyTrial>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }
}
