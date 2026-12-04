import {
  computePipelineSummary,
  type Candidate,
  type CandidateConversionResult,
  type CandidateDocument,
  type CandidateInterview,
  type CandidateListParams,
  type CandidatePagedResult,
  type CancelInterviewInput,
  type ConvertCandidateInput,
  type EvaluateInterviewInput,
  type RescheduleInterviewInput,
  type SaveCandidateInput,
  type ScheduleInterviewInput,
  type UpdateCandidateStatusInput,
  type UploadCandidateDocumentInput,
} from "../../domain/entities/Candidate";
import type { IRecruitmentRepository } from "../../domain/interfaces/IRecruitmentRepository";
import type { IRecruitmentService } from "../../domain/interfaces/IRecruitmentService";
import { RecruitmentMapper } from "../mappers/RecruitmentMapper";

function resolveApiDownloadUrl(downloadUrl: string): string {
  if (/^https?:\/\//i.test(downloadUrl)) {
    return downloadUrl;
  }

  const rawBase = (
    process.env.NEXT_PUBLIC_HRMS_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  const normalizedPath = downloadUrl.startsWith("/") ? downloadUrl : `/${downloadUrl}`;
  if (rawBase.endsWith("/api") && normalizedPath.startsWith("/api/")) {
    return `${rawBase.slice(0, -4)}${normalizedPath}`;
  }

  return `${rawBase}${normalizedPath}`;
}

/**
 * Repository implementation for HRMS Recruitment & Interviews.
 */
export class RecruitmentRepository implements IRecruitmentRepository {
  constructor(private readonly service: IRecruitmentService) {}

  async getAll(params: CandidateListParams): Promise<CandidatePagedResult> {
    const res = await this.service.getAll(params);
    const items = (res.items ?? []).map(RecruitmentMapper.toListEntity);
    const page = res.pageNumber ?? res.page ?? params.page;
    const pageSize = res.pageSize || params.pageSize || 20;
    const totalCount = res.totalCount ?? items.length;
    const totalPages = res.totalPages ?? Math.max(1, Math.ceil(totalCount / pageSize));

    return {
      items,
      totalCount,
      page,
      pageSize,
      totalPages,
      hasNextPage: res.hasNextPage ?? page < totalPages,
      hasPreviousPage: res.hasPreviousPage ?? page > 1,
      pipelineSummary: res.pipelineSummary
        ? {
            total: res.pipelineSummary.total ?? totalCount,
            active: res.pipelineSummary.active ?? 0,
            interviewing: res.pipelineSummary.interviewing ?? 0,
            accepted: res.pipelineSummary.accepted ?? 0,
            converted: res.pipelineSummary.converted ?? 0,
          }
        : computePipelineSummary(items, totalCount),
    };
  }

  async getById(id: string): Promise<Candidate> {
    const dto = await this.service.getById(id);
    return RecruitmentMapper.toEntity(dto);
  }

  async create(input: SaveCandidateInput): Promise<{ id: string }> {
    return this.service.create(input);
  }

  async update(id: string, input: SaveCandidateInput): Promise<void> {
    await this.service.update(id, input);
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }

  async updateStatus(id: string, input: UpdateCandidateStatusInput): Promise<Candidate> {
    const dto = await this.service.updateStatus(id, input);
    return RecruitmentMapper.toEntity(dto);
  }

  async scheduleInterview(
    candidateId: string,
    input: ScheduleInterviewInput
  ): Promise<CandidateInterview> {
    const dto = await this.service.scheduleInterview(candidateId, input);
    return RecruitmentMapper.toInterviewEntity(dto);
  }

  async rescheduleInterview(
    candidateId: string,
    interviewId: string,
    input: RescheduleInterviewInput
  ): Promise<CandidateInterview> {
    const dto = await this.service.rescheduleInterview(candidateId, interviewId, input);
    return RecruitmentMapper.toInterviewEntity(dto);
  }

  async cancelInterview(
    candidateId: string,
    interviewId: string,
    input: CancelInterviewInput
  ): Promise<CandidateInterview> {
    const dto = await this.service.cancelInterview(candidateId, interviewId, input);
    return RecruitmentMapper.toInterviewEntity(dto);
  }

  async evaluateInterview(
    candidateId: string,
    interviewId: string,
    input: EvaluateInterviewInput
  ): Promise<CandidateInterview> {
    const dto = await this.service.evaluateInterview(candidateId, interviewId, input);
    return RecruitmentMapper.toInterviewEntity(dto);
  }

  async uploadDocument(
    candidateId: string,
    input: UploadCandidateDocumentInput
  ): Promise<CandidateDocument> {
    const dto = await this.service.uploadDocument(candidateId, input);
    return RecruitmentMapper.toDocumentEntity(dto);
  }

  async getDocumentDownloadUrl(
    candidateId: string,
    documentId: string
  ): Promise<string | null> {
    const session = await this.service.createDownloadSession(candidateId, documentId);
    if (!session?.downloadUrl) return null;
    return resolveApiDownloadUrl(session.downloadUrl);
  }

  async downloadDocumentBlob(candidateId: string, documentId: string): Promise<Blob> {
    return this.service.downloadDocumentBlob(candidateId, documentId);
  }

  async deleteDocument(candidateId: string, documentId: string): Promise<void> {
    await this.service.deleteDocument(candidateId, documentId);
  }

  async convertToEmployee(
    candidateId: string,
    input: ConvertCandidateInput
  ): Promise<CandidateConversionResult> {
    const dto = await this.service.convertToEmployee(candidateId, input);
    return RecruitmentMapper.toConversionResult(dto);
  }
}
