import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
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
import type { IRecruitmentService } from "../../domain/interfaces/IRecruitmentService";
import type {
  CandidateDocumentDto,
  CandidateDownloadSessionDto,
  CandidateDto,
  CandidateInterviewDto,
  ConvertCandidateResultDto,
  PagedCandidateListResponseDto,
} from "../models/RecruitmentModels";
import { RECRUITMENT_ENDPOINTS } from "./recruitment.endpoints";

/**
 * HTTP Service for HRMS Recruitment & Interviews.
 * Handles transport only — no domain logic or mapping.
 */
export class RecruitmentService implements IRecruitmentService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: CandidateListParams): Promise<PagedCandidateListResponseDto> {
    const url = buildUrl(RECRUITMENT_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      status: params.status,
      intendedBranchId: params.intendedBranchId,
      intendedDepartmentId: params.intendedDepartmentId,
      jobDefinitionId: params.jobDefinitionId,
      source: params.source,
    });
    return this.api.get<PagedCandidateListResponseDto>(url);
  }

  async getById(id: string): Promise<CandidateDto> {
    return this.api.get<CandidateDto>(RECRUITMENT_ENDPOINTS.BY_ID(id));
  }

  async create(payload: SaveCandidateInput): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(RECRUITMENT_ENDPOINTS.CREATE, payload);
  }

  async update(id: string, payload: SaveCandidateInput): Promise<void> {
    await this.api.put<void>(RECRUITMENT_ENDPOINTS.UPDATE(id), payload);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete<void>(RECRUITMENT_ENDPOINTS.DELETE(id));
  }

  async updateStatus(
    id: string,
    payload: UpdateCandidateStatusInput
  ): Promise<CandidateDto> {
    return this.api.patch<CandidateDto>(RECRUITMENT_ENDPOINTS.STATUS(id), {
      status: payload.status,
      decisionReason: payload.reason ?? null,
      notes: payload.notes ?? null,
    });
  }

  async scheduleInterview(
    candidateId: string,
    payload: ScheduleInterviewInput
  ): Promise<CandidateInterviewDto> {
    const startMs = new Date(payload.scheduledStartAt).getTime();
    const fallbackEndIso = Number.isNaN(startMs)
      ? payload.scheduledStartAt
      : new Date(startMs + 45 * 60000).toISOString();

    return this.api.post<CandidateInterviewDto>(
      RECRUITMENT_ENDPOINTS.INTERVIEWS(candidateId),
      {
        interviewType: payload.interviewType,
        scheduledStartUtc: payload.scheduledStartAt,
        scheduledEndUtc: payload.scheduledEndAt || fallbackEndIso,
        interviewerStaffMemberId: payload.interviewerStaffMemberId ?? null,
        interviewerName: payload.interviewerName ?? null,
        locationOrLink: payload.locationOrLink ?? null,
        notes: payload.notes ?? null,
      }
    );
  }

  async rescheduleInterview(
    candidateId: string,
    interviewId: string,
    payload: RescheduleInterviewInput
  ): Promise<CandidateInterviewDto> {
    const startMs = new Date(payload.scheduledStartAt).getTime();
    const fallbackEndIso = Number.isNaN(startMs)
      ? payload.scheduledStartAt
      : new Date(startMs + 45 * 60000).toISOString();

    return this.api.patch<CandidateInterviewDto>(
      RECRUITMENT_ENDPOINTS.INTERVIEW_RESCHEDULE(candidateId, interviewId),
      {
        scheduledStartUtc: payload.scheduledStartAt,
        scheduledEndUtc: payload.scheduledEndAt || fallbackEndIso,
        locationOrLink: payload.locationOrLink ?? null,
        notes: payload.notes ?? payload.reason ?? null,
      }
    );
  }

  async cancelInterview(
    candidateId: string,
    interviewId: string,
    payload: CancelInterviewInput
  ): Promise<CandidateInterviewDto> {
    return this.api.patch<CandidateInterviewDto>(
      RECRUITMENT_ENDPOINTS.INTERVIEW_CANCEL(candidateId, interviewId),
      payload
    );
  }

  async evaluateInterview(
    candidateId: string,
    interviewId: string,
    payload: EvaluateInterviewInput
  ): Promise<CandidateInterviewDto> {
    return this.api.patch<CandidateInterviewDto>(
      RECRUITMENT_ENDPOINTS.INTERVIEW_EVALUATE(candidateId, interviewId),
      payload
    );
  }

  async uploadDocument(
    candidateId: string,
    payload: UploadCandidateDocumentInput
  ): Promise<CandidateDocumentDto> {
    const formData = new FormData();
    formData.append("file", payload.file);
    formData.append("documentType", payload.documentType);
    formData.append("title", payload.title);
    if (payload.notes?.trim()) {
      formData.append("notes", payload.notes.trim());
    }
    return this.api.post<CandidateDocumentDto>(
      RECRUITMENT_ENDPOINTS.DOCUMENT_UPLOAD(candidateId),
      formData
    );
  }

  async createDownloadSession(
    candidateId: string,
    documentId: string
  ): Promise<CandidateDownloadSessionDto> {
    return this.api.post<CandidateDownloadSessionDto>(
      RECRUITMENT_ENDPOINTS.DOCUMENT_DOWNLOAD_SESSION(candidateId, documentId)
    );
  }

  async downloadDocumentBlob(candidateId: string, documentId: string): Promise<Blob> {
    return this.api.getBlob(
      RECRUITMENT_ENDPOINTS.DOCUMENT_DOWNLOAD(candidateId, documentId)
    );
  }

  async deleteDocument(candidateId: string, documentId: string): Promise<void> {
    await this.api.delete<void>(
      RECRUITMENT_ENDPOINTS.DOCUMENT_DELETE(candidateId, documentId)
    );
  }

  async convertToEmployee(
    candidateId: string,
    payload: ConvertCandidateInput
  ): Promise<ConvertCandidateResultDto> {
    return this.api.post<ConvertCandidateResultDto>(
      RECRUITMENT_ENDPOINTS.CONVERT(candidateId),
      payload
    );
  }
}
