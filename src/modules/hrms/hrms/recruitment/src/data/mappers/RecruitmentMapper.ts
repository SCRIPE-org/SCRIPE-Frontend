import {
  Candidate,
  CandidateActivity,
  CandidateDocument,
  CandidateInterview,
  type CandidateConversionResult,
} from "../../domain/entities/Candidate";
import type {
  CandidateActivityDto,
  CandidateDocumentDto,
  CandidateDto,
  CandidateInterviewDto,
  CandidateListItemDto,
  ConvertCandidateResultDto,
} from "../models/RecruitmentModels";

/**
 * Mapper converting Recruitment DTOs into pure Domain Entities.
 */
export class RecruitmentMapper {
  static toInterviewEntity(dto: CandidateInterviewDto): CandidateInterview {
    return new CandidateInterview({
      id: dto.id,
      candidateId: dto.candidateId ?? "",
      roundNumber: dto.roundNumber ?? 1,
      interviewType: dto.interviewType ?? "PhoneScreen",
      scheduledStartAt: dto.scheduledStartUtc ?? dto.scheduledStartAt ?? "",
      scheduledEndAt: dto.scheduledEndUtc ?? dto.scheduledEndAt ?? null,
      durationMinutes: dto.durationMinutes ?? null,
      interviewerStaffMemberId: dto.interviewerStaffMemberId ?? null,
      interviewerName: dto.interviewerName ?? null,
      locationOrLink: dto.locationOrLink ?? dto.location ?? dto.meetingLink ?? null,
      status: dto.status ?? "Scheduled",
      notes: dto.notes ?? null,
      rescheduleReason: dto.rescheduleReason ?? null,
      cancellationReason: dto.cancellationReason ?? null,
      score: dto.score ?? null,
      recommendation: dto.recommendation ?? null,
      evaluationSummary: dto.evaluationSummary ?? null,
      evaluationNotes: dto.evaluationNotes ?? null,
      evaluatedAt: dto.evaluatedAt ?? null,
      evaluatedBy: dto.evaluatedBy ?? null,
      createdAt: dto.createdAt ?? null,
    });
  }

  static toDocumentEntity(dto: CandidateDocumentDto): CandidateDocument {
    return new CandidateDocument({
      id: dto.id,
      candidateId: dto.candidateId ?? "",
      documentType: dto.documentType ?? "CV",
      title: dto.title ?? dto.fileName ?? "",
      fileName: dto.fileName ?? "",
      fileSize: dto.fileSize ?? null,
      mimeType: dto.mimeType ?? null,
      notes: dto.notes ?? null,
      uploadedAt: dto.uploadedAt ?? dto.createdAt ?? null,
    });
  }

  static toActivityEntity(dto: CandidateActivityDto): CandidateActivity {
    return new CandidateActivity({
      id: dto.id,
      activityType: dto.activityType ?? "Updated",
      description: dto.summary ?? dto.description ?? null,
      previousStatus: dto.previousStatus ?? null,
      newStatus: dto.newStatus ?? null,
      reason: dto.reason ?? null,
      notes: dto.details ?? dto.notes ?? null,
      actorName: dto.performedByName ?? dto.actorName ?? dto.createdBy ?? null,
      createdAt: dto.occurredAtUtc ?? dto.createdAt ?? "",
      metadata: dto.metadata ?? null,
    });
  }

  static toListEntity(dto: CandidateListItemDto): Candidate {
    return new Candidate({
      id: dto.id,
      candidateCode: dto.candidateCode ?? null,
      fullName: dto.fullName ?? "",
      email: dto.email ?? null,
      phone: dto.phone ?? null,
      status: dto.status ?? "New",
      source: dto.source ?? null,
      applicationDate: dto.applicationDate ?? null,
      intendedBranchId: dto.intendedBranchId ?? null,
      intendedBranchName: dto.intendedBranchName ?? null,
      intendedDepartmentId: dto.intendedDepartmentId ?? null,
      intendedDepartmentName: dto.intendedDepartmentName ?? null,
      intendedDepartmentNameEn: dto.intendedDepartmentNameEn ?? null,
      intendedDepartmentNameAr: dto.intendedDepartmentNameAr ?? null,
      jobDefinitionId: dto.jobDefinitionId ?? null,
      jobDefinitionTitle: dto.jobDefinitionTitle ?? null,
      appliedJobTitle: dto.appliedJobTitle ?? dto.jobTitle ?? null,
      jobGradeId: dto.jobGradeId ?? null,
      jobGradeLabel: dto.jobGradeLabel ?? null,
      notes: dto.notes ?? null,
      decisionReason: null,
      decisionNotes: null,
      interviewCount: dto.interviewCount ?? 0,
      convertedStaffMemberId: dto.convertedStaffMemberId ?? null,
      convertedEmployeeCode: dto.convertedEmployeeCode ?? null,
      convertedAt: dto.convertedAt ?? null,
      interviews: [],
      documents: [],
      activities: [],
      createdAt: dto.createdAt ?? "",
      updatedAt: dto.updatedAt ?? null,
    });
  }

  static toEntity(dto: CandidateDto): Candidate {
    const base = RecruitmentMapper.toListEntity(dto);
    const interviews = (dto.interviews ?? []).map(RecruitmentMapper.toInterviewEntity);
    const documents = (dto.documents ?? []).map(RecruitmentMapper.toDocumentEntity);
    const activities = (dto.history ?? dto.activities ?? []).map(
      RecruitmentMapper.toActivityEntity,
    );

    return base.copyWith({
      notes: dto.notes ?? null,
      decisionReason: dto.decisionReason ?? null,
      decisionNotes: dto.decisionNotes ?? null,
      interviewCount: dto.interviewCount ?? interviews.length,
      interviews,
      documents,
      activities,
    });
  }

  static toConversionResult(dto: ConvertCandidateResultDto): CandidateConversionResult {
    return {
      candidateId: dto.candidateId,
      staffMemberId: dto.staffMemberId,
      employeeCode: dto.employeeCode,
      hireDate: dto.hireDate,
      lifecycleStatus: dto.lifecycleStatus,
    };
  }
}
