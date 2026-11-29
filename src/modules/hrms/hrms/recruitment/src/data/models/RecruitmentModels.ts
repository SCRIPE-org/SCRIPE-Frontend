/**
 * Data Transfer Objects (DTOs) for HRMS Recruitment & Interviews
 */

export interface CandidateInterviewDto {
  id: string;
  candidateId?: string | null;
  roundNumber?: number | null;
  interviewType: string;
  scheduledStartUtc?: string | null;
  scheduledEndUtc?: string | null;
  scheduledStartAt?: string | null;
  scheduledEndAt?: string | null;
  rescheduledFromUtc?: string | null;
  durationMinutes?: number | null;
  interviewerStaffMemberId?: string | null;
  interviewerName?: string | null;
  locationOrLink?: string | null;
  location?: string | null;
  meetingLink?: string | null;
  status: string;
  notes?: string | null;
  rescheduleReason?: string | null;
  cancellationReason?: string | null;
  score?: number | null;
  recommendation?: string | null;
  evaluationSummary?: string | null;
  evaluationNotes?: string | null;
  evaluatedAt?: string | null;
  evaluatedBy?: string | null;
  createdAt?: string | null;
}

export interface CandidateDocumentDto {
  id: string;
  candidateId?: string | null;
  documentType: string;
  title: string;
  fileName: string;
  fileSize?: number | null;
  mimeType?: string | null;
  notes?: string | null;
  uploadedAt?: string | null;
  createdAt?: string | null;
}

export interface CandidateActivityDto {
  id: string;
  activityType: string;
  summary?: string | null;
  details?: string | null;
  description?: string | null;
  previousStatus?: string | null;
  newStatus?: string | null;
  reason?: string | null;
  notes?: string | null;
  performedByName?: string | null;
  actorName?: string | null;
  createdBy?: string | null;
  occurredAtUtc?: string | null;
  createdAt?: string | null;
  metadata?: Record<string, string | null> | null;
}

export interface CandidateListItemDto {
  id: string;
  candidateCode?: string | null;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  status: string;
  source?: string | null;
  applicationDate?: string | null;
  intendedBranchId?: string | null;
  intendedBranchName?: string | null;
  intendedDepartmentId?: string | null;
  intendedDepartmentName?: string | null;
  intendedDepartmentNameEn?: string | null;
  intendedDepartmentNameAr?: string | null;
  jobDefinitionId?: string | null;
  jobDefinitionTitle?: string | null;
  appliedJobTitle?: string | null;
  jobTitle?: string | null;
  jobGradeId?: string | null;
  jobGradeLabel?: string | null;
  interviewCount?: number | null;
  convertedStaffMemberId?: string | null;
  convertedEmployeeCode?: string | null;
  convertedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  notes?: string | null;
}

export interface CandidateDto extends CandidateListItemDto {
  notes?: string | null;
  decisionReason?: string | null;
  decisionNotes?: string | null;
  interviews?: CandidateInterviewDto[] | null;
  documents?: CandidateDocumentDto[] | null;
  history?: CandidateActivityDto[] | null;
  activities?: CandidateActivityDto[] | null;
}

export interface PagedCandidateListResponseDto {
  items: CandidateListItemDto[];
  totalCount: number;
  pageNumber?: number;
  page?: number;
  pageSize: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  pipelineSummary?: {
    total?: number;
    active?: number;
    interviewing?: number;
    accepted?: number;
    converted?: number;
  } | null;
}

export interface CandidateDownloadSessionDto {
  sessionId: string;
  downloadUrl: string;
  expiresAt: string;
}

export interface ConvertCandidateResultDto {
  candidateId: string;
  staffMemberId: string;
  employeeCode: string;
  hireDate: string;
  lifecycleStatus: string;
}
