import type {
  Candidate,
  CandidateActivity,
  CandidateConversionResult,
  CandidateDocument,
  CandidateInterview,
  CandidateListParams,
  CandidatePagedResult,
  CancelInterviewInput,
  ConvertCandidateInput,
  EvaluateInterviewInput,
  RescheduleInterviewInput,
  SaveCandidateInput,
  ScheduleInterviewInput,
  UpdateCandidateStatusInput,
  UploadCandidateDocumentInput,
} from "../entities/Candidate";

/**
 * Domain Repository Contract for HRMS Recruitment & Interviews.
 * ViewModels depend ONLY on this interface (never on Services or Data Models).
 */
export interface IRecruitmentRepository {
  getAll(params: CandidateListParams): Promise<CandidatePagedResult>;
  getById(id: string): Promise<Candidate>;
  create(input: SaveCandidateInput): Promise<{ id: string }>;
  update(id: string, input: SaveCandidateInput): Promise<void>;
  delete(id: string): Promise<void>;
  updateStatus(id: string, input: UpdateCandidateStatusInput): Promise<Candidate>;

  scheduleInterview(
    candidateId: string,
    input: ScheduleInterviewInput,
  ): Promise<CandidateInterview>;
  rescheduleInterview(
    candidateId: string,
    interviewId: string,
    input: RescheduleInterviewInput,
  ): Promise<CandidateInterview>;
  cancelInterview(
    candidateId: string,
    interviewId: string,
    input: CancelInterviewInput,
  ): Promise<CandidateInterview>;
  evaluateInterview(
    candidateId: string,
    interviewId: string,
    input: EvaluateInterviewInput,
  ): Promise<CandidateInterview>;

  uploadDocument(
    candidateId: string,
    input: UploadCandidateDocumentInput,
  ): Promise<CandidateDocument>;
  getDocumentDownloadUrl(candidateId: string, documentId: string): Promise<string | null>;
  downloadDocumentBlob(candidateId: string, documentId: string): Promise<Blob>;
  deleteDocument(candidateId: string, documentId: string): Promise<void>;

  convertToEmployee(
    candidateId: string,
    input: ConvertCandidateInput,
  ): Promise<CandidateConversionResult>;
}

export type { CandidateActivity };
