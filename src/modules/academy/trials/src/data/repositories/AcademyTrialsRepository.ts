import type { IAcademyTrialsRepository } from "../../domain/interfaces/IAcademyTrialsRepository";
import type { IAcademyTrialsService } from "../../domain/interfaces/IAcademyTrialsService";
import type {
  AcademyTrial,
  TrialRubric,
  RequestTrialPayload,
  SubmitEvaluationPayload,
  DecideTrialPayload,
} from "../../domain/entities/AcademyTrial";

/**
 * Repository for Academy skill trials and sport rubrics.
 */
export class AcademyTrialsRepository implements IAcademyTrialsRepository {
  constructor(private readonly service: IAcademyTrialsService) {}

  async getActiveRubric(sportId?: string, sportCode?: string): Promise<TrialRubric> {
    return await this.service.getActiveRubric(sportId, sportCode);
  }

  async getTrials(
    offeringId?: string,
    athleteId?: string,
    status?: string,
    branchId?: string,
  ): Promise<AcademyTrial[]> {
    return await this.service.getTrials(offeringId, athleteId, status, branchId);
  }

  async getTrialById(id: string): Promise<AcademyTrial> {
    return await this.service.getTrialById(id);
  }

  async requestTrial(payload: RequestTrialPayload, idempotencyKey?: string): Promise<AcademyTrial> {
    return await this.service.requestTrial(payload, idempotencyKey);
  }

  async submitEvaluation(
    trialId: string,
    payload: SubmitEvaluationPayload,
    idempotencyKey?: string,
  ): Promise<AcademyTrial> {
    return await this.service.submitEvaluation(trialId, payload, idempotencyKey);
  }

  async decideTrial(
    trialId: string,
    payload: DecideTrialPayload,
    idempotencyKey?: string,
  ): Promise<AcademyTrial> {
    return await this.service.decideTrial(trialId, payload, idempotencyKey);
  }
}
