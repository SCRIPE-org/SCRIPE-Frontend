import type {
  CandidateListParams,
  CancelInterviewInput,
  ConvertCandidateInput,
  EvaluateInterviewInput,
  RescheduleInterviewInput,
  SaveCandidateInput,
  ScheduleInterviewInput,
  UpdateCandidateStatusInput,
  UploadCandidateDocumentInput,
} from "../../domain/entities/Candidate";
import type {
  CandidateDownloadSessionDto,
  CandidateDocumentDto,
  CandidateDto,
  CandidateInterviewDto,
  ConvertCandidateResultDto,
  PagedCandidateListResponseDto,
} from "../../data/models/RecruitmentModels";

/**
 * Service Contract for HRMS Recruitment & Interviews API
 */
export interface IRecruitmentService {
  getAll(params: CandidateListParams): Promise<PagedCandidateListResponseDto>;
  getById(id: string): Promise<CandidateDto>;
  create(payload: SaveCandidateInput): Promise<{ id: string }>;
  update(id: string, payload: SaveCandidateInput): Promise<void>;
  delete(id: string): Promise<void>;
  updateStatus(id: string, payload: UpdateCandidateStatusInput): Promise<CandidateDto>;

  scheduleInterview(
    candidateId: string,
    payload: ScheduleInterviewInput,
  ): Promise<CandidateInterviewDto>;
  rescheduleInterview(
    candidateId: string,
    interviewId: string,
    payload: RescheduleInterviewInput,
  ): Promise<CandidateInterviewDto>;
  cancelInterview(
    candidateId: string,
    interviewId: string,
    payload: CancelInterviewInput,
  ): Promise<CandidateInterviewDto>;
  evaluateInterview(
    candidateId: string,
    interviewId: string,
    payload: EvaluateInterviewInput,
  ): Promise<CandidateInterviewDto>;

  uploadDocument(
    candidateId: string,
    payload: UploadCandidateDocumentInput,
  ): Promise<CandidateDocumentDto>;
  createDownloadSession(
    candidateId: string,
    documentId: string,
  ): Promise<CandidateDownloadSessionDto>;
  downloadDocumentBlob(candidateId: string, documentId: string): Promise<Blob>;
  deleteDocument(candidateId: string, documentId: string): Promise<void>;

  convertToEmployee(
    candidateId: string,
    payload: ConvertCandidateInput,
  ): Promise<ConvertCandidateResultDto>;
}
