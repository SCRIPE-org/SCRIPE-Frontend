import type {
  AcademyTrial,
  TrialRubric,
  RequestTrialPayload,
  SubmitEvaluationPayload,
  DecideTrialPayload,
} from "../entities/AcademyTrial";

/**
 * Service contract for Academy trials, dynamic sport rubrics, evaluations, and decisions.
 */
export interface IAcademyTrialsService {
  getActiveRubric(sportId?: string, sportCode?: string): Promise<TrialRubric>;
  getTrials(
    offeringId?: string,
    athleteId?: string,
    status?: string,
    branchId?: string,
  ): Promise<AcademyTrial[]>;
  getTrialById(id: string): Promise<AcademyTrial>;
  requestTrial(payload: RequestTrialPayload, idempotencyKey?: string): Promise<AcademyTrial>;
  submitEvaluation(
    trialId: string,
    payload: SubmitEvaluationPayload,
    idempotencyKey?: string,
  ): Promise<AcademyTrial>;
  decideTrial(
    trialId: string,
    payload: DecideTrialPayload,
    idempotencyKey?: string,
  ): Promise<AcademyTrial>;
}
