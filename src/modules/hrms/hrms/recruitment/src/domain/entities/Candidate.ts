/**
 * Domain Entities & Types for HRMS Recruitment & Interviews
 */

export interface OptionItem {
  id: string;
  name: string;
  nameEn?: string | null;
  nameAr?: string | null;
  code?: string | null;
  extra?: string | null;
  isActive?: boolean;
}

export type CandidateStatus =
  | "New"
  | "Screening"
  | "InterviewScheduled"
  | "Interviewed"
  | "Accepted"
  | "Rejected"
  | "Withdrawn";

export const CANDIDATE_STATUSES: readonly CandidateStatus[] = [
  "New",
  "Screening",
  "InterviewScheduled",
  "Interviewed",
  "Accepted",
  "Rejected",
  "Withdrawn",
] as const;

export type CandidateSource =
  | "ClubPortal"
  | "LinkedIn"
  | "Referral"
  | "Agency"
  | "WalkIn"
  | "Direct";

export const CANDIDATE_SOURCES: readonly CandidateSource[] = [
  "ClubPortal",
  "LinkedIn",
  "Referral",
  "Agency",
  "WalkIn",
  "Direct",
] as const;

export type InterviewType =
  | "PhoneScreen"
  | "Technical"
  | "HR"
  | "Panel"
  | "PracticalField"
  | "FinalExecutive";

export const INTERVIEW_TYPES: readonly InterviewType[] = [
  "PhoneScreen",
  "Technical",
  "HR",
  "Panel",
  "PracticalField",
  "FinalExecutive",
] as const;

export type InterviewStatus = "Scheduled" | "Rescheduled" | "Completed" | "Cancelled";

export type InterviewRecommendation =
  | "Pending"
  | "StrongHire"
  | "Hire"
  | "Hold"
  | "NoHire";

export const INTERVIEW_RECOMMENDATIONS: readonly InterviewRecommendation[] = [
  "StrongHire",
  "Hire",
  "Hold",
  "NoHire",
] as const;

export type CandidateDocumentType =
  | "CV"
  | "CoverLetter"
  | "Portfolio"
  | "Certificate"
  | "NationalIdCopy"
  | "Other";

export const CANDIDATE_DOCUMENT_TYPES: readonly CandidateDocumentType[] = [
  "CV",
  "CoverLetter",
  "Portfolio",
  "Certificate",
  "NationalIdCopy",
  "Other",
] as const;

export interface CandidateInterviewData {
  id: string;
  candidateId: string;
  roundNumber: number;
  interviewType: string;
  scheduledStartAt: string;
  scheduledEndAt: string | null;
  durationMinutes: number | null;
  interviewerStaffMemberId: string | null;
  interviewerName: string | null;
  locationOrLink: string | null;
  status: string;
  notes: string | null;
  rescheduleReason: string | null;
  cancellationReason: string | null;
  score: number | null;
  recommendation: string | null;
  evaluationSummary: string | null;
  evaluationNotes: string | null;
  evaluatedAt: string | null;
  evaluatedBy: string | null;
  createdAt: string | null;
}

export class CandidateInterview {
  constructor(public readonly data: CandidateInterviewData) {}

  get id(): string {
    return this.data.id;
  }

  get candidateId(): string {
    return this.data.candidateId;
  }

  get roundNumber(): number {
    return this.data.roundNumber;
  }

  get interviewType(): string {
    return this.data.interviewType;
  }

  get scheduledStartAt(): string {
    return this.data.scheduledStartAt;
  }

  get scheduledEndAt(): string | null {
    return this.data.scheduledEndAt;
  }

  get durationMinutes(): number | null {
    if (this.data.durationMinutes != null) return this.data.durationMinutes;
    if (!this.data.scheduledStartAt || !this.data.scheduledEndAt) return null;
    const startMs = Date.parse(this.data.scheduledStartAt);
    const endMs = Date.parse(this.data.scheduledEndAt);
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return null;
    return Math.round((endMs - startMs) / 60000);
  }

  get interviewerStaffMemberId(): string | null {
    return this.data.interviewerStaffMemberId;
  }

  get interviewerName(): string | null {
    return this.data.interviewerName;
  }

  get locationOrLink(): string | null {
    return this.data.locationOrLink;
  }

  get status(): string {
    return this.data.status;
  }

  get notes(): string | null {
    return this.data.notes;
  }

  get rescheduleReason(): string | null {
    return this.data.rescheduleReason;
  }

  get cancellationReason(): string | null {
    return this.data.cancellationReason;
  }

  get score(): number | null {
    return this.data.score;
  }

  get recommendation(): string | null {
    return this.data.recommendation;
  }

  get evaluationSummary(): string | null {
    return this.data.evaluationSummary;
  }

  get evaluationNotes(): string | null {
    return this.data.evaluationNotes;
  }

  get evaluatedAt(): string | null {
    return this.data.evaluatedAt;
  }

  get isEvaluated(): boolean {
    return this.data.score !== null || this.data.status === "Completed";
  }

  get canModify(): boolean {
    const normalized = this.data.status.toLowerCase();
    return normalized !== "cancelled" && normalized !== "completed";
  }
}

export interface CandidateDocumentData {
  id: string;
  candidateId: string;
  documentType: string;
  title: string;
  fileName: string;
  fileSize: number | null;
  mimeType: string | null;
  notes: string | null;
  uploadedAt: string | null;
}

export class CandidateDocument {
  constructor(public readonly data: CandidateDocumentData) {}

  get id(): string {
    return this.data.id;
  }

  get candidateId(): string {
    return this.data.candidateId;
  }

  get documentType(): string {
    return this.data.documentType;
  }

  get title(): string {
    return this.data.title;
  }

  get fileName(): string {
    return this.data.fileName;
  }

  get fileSize(): number | null {
    return this.data.fileSize;
  }

  get formattedFileSize(): string {
    if (!this.data.fileSize || this.data.fileSize <= 0) return "—";
    if (this.data.fileSize < 1024) return `${this.data.fileSize} B`;
    if (this.data.fileSize < 1024 * 1024) return `${(this.data.fileSize / 1024).toFixed(1)} KB`;
    return `${(this.data.fileSize / (1024 * 1024)).toFixed(2)} MB`;
  }

  get mimeType(): string | null {
    return this.data.mimeType;
  }

  get notes(): string | null {
    return this.data.notes;
  }

  get uploadedAt(): string | null {
    return this.data.uploadedAt;
  }
}

export interface CandidateActivityData {
  id: string;
  activityType: string;
  description: string | null;
  previousStatus: string | null;
  newStatus: string | null;
  reason: string | null;
  notes: string | null;
  actorName: string | null;
  createdAt: string;
  metadata?: Record<string, string | null> | null;
}

export class CandidateActivity {
  constructor(public readonly data: CandidateActivityData) {}

  get id(): string {
    return this.data.id;
  }

  get activityType(): string {
    return this.data.activityType;
  }

  get description(): string | null {
    return this.data.description;
  }

  get previousStatus(): string | null {
    return this.data.previousStatus;
  }

  get newStatus(): string | null {
    return this.data.newStatus;
  }

  get reason(): string | null {
    return this.data.reason;
  }

  get notes(): string | null {
    return this.data.notes;
  }

  get actorName(): string | null {
    return this.data.actorName;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get metadata(): Record<string, string | null> | null | undefined {
    return this.data.metadata;
  }
}

export interface CandidateData {
  id: string;
  candidateCode: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  status: CandidateStatus | string;
  source: string | null;
  applicationDate: string | null;
  intendedBranchId: string | null;
  intendedBranchName: string | null;
  intendedDepartmentId: string | null;
  intendedDepartmentName: string | null;
  intendedDepartmentNameEn: string | null;
  intendedDepartmentNameAr: string | null;
  jobDefinitionId: string | null;
  jobDefinitionTitle: string | null;
  appliedJobTitle: string | null;
  jobGradeId: string | null;
  jobGradeLabel: string | null;
  notes: string | null;
  decisionReason: string | null;
  decisionNotes: string | null;
  interviewCount: number;
  convertedStaffMemberId: string | null;
  convertedEmployeeCode: string | null;
  convertedAt: string | null;
  interviews: CandidateInterview[];
  documents: CandidateDocument[];
  activities: CandidateActivity[];
  createdAt: string;
  updatedAt: string | null;
}

export class Candidate {
  constructor(public readonly data: CandidateData) {}

  get id(): string {
    return this.data.id;
  }

  get candidateCode(): string {
    return this.data.candidateCode?.trim() || `CAN-${this.data.id.slice(0, 6).toUpperCase()}`;
  }

  get fullName(): string {
    return this.data.fullName;
  }

  get initials(): string {
    const trimmed = this.data.fullName.trim();
    if (!trimmed) return "CN";
    const parts = trimmed.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }

  get email(): string {
    return this.data.email ?? "";
  }

  get phone(): string {
    return this.data.phone ?? "";
  }

  get status(): CandidateStatus | string {
    return this.data.status;
  }

  get source(): string | null {
    return this.data.source;
  }

  get applicationDate(): string | null {
    return this.data.applicationDate;
  }

  get intendedBranchId(): string | null {
    return this.data.intendedBranchId;
  }

  get intendedBranchName(): string {
    return this.data.intendedBranchName?.trim() || "—";
  }

  get intendedDepartmentId(): string | null {
    return this.data.intendedDepartmentId;
  }

  get intendedDepartmentName(): string {
    return this.data.intendedDepartmentName?.trim() || "—";
  }

  get intendedDepartmentNameEn(): string | null {
    return this.data.intendedDepartmentNameEn;
  }

  get intendedDepartmentNameAr(): string | null {
    return this.data.intendedDepartmentNameAr;
  }

  getLocalizedDepartmentName(language: string, unassignedLabel = "—"): string {
    if (language === "ar") {
      return (
        this.data.intendedDepartmentNameAr?.trim() ||
        this.data.intendedDepartmentName?.trim() ||
        this.data.intendedDepartmentNameEn?.trim() ||
        unassignedLabel
      );
    }
    return (
      this.data.intendedDepartmentNameEn?.trim() ||
      this.data.intendedDepartmentName?.trim() ||
      this.data.intendedDepartmentNameAr?.trim() ||
      unassignedLabel
    );
  }

  get jobDefinitionId(): string | null {
    return this.data.jobDefinitionId;
  }

  get jobDefinitionTitle(): string | null {
    return this.data.jobDefinitionTitle;
  }

  get appliedJobTitle(): string | null {
    return this.data.appliedJobTitle;
  }

  get displayPosition(): string {
    return (
      this.data.appliedJobTitle?.trim() ||
      this.data.jobDefinitionTitle?.trim() ||
      "—"
    );
  }

  get jobGradeId(): string | null {
    return this.data.jobGradeId;
  }

  get jobGradeLabel(): string {
    return this.data.jobGradeLabel?.trim() || "—";
  }

  get notes(): string | null {
    return this.data.notes;
  }

  get decisionReason(): string | null {
    return this.data.decisionReason;
  }

  get decisionNotes(): string | null {
    return this.data.decisionNotes;
  }

  get interviewCount(): number {
    return this.data.interviews.length > 0
      ? this.data.interviews.length
      : this.data.interviewCount;
  }

  get convertedStaffMemberId(): string | null {
    return this.data.convertedStaffMemberId;
  }

  get convertedEmployeeCode(): string | null {
    return this.data.convertedEmployeeCode;
  }

  get convertedAt(): string | null {
    return this.data.convertedAt;
  }

  get isConverted(): boolean {
    return Boolean(this.data.convertedStaffMemberId);
  }

  get canConvert(): boolean {
    return this.data.status === "Accepted" && !this.isConverted;
  }

  get canDelete(): boolean {
    return !this.isConverted;
  }

  get canAdvanceToScreening(): boolean {
    return this.data.status === "New" && !this.isConverted;
  }

  get canScheduleInterview(): boolean {
    return (
      !this.isConverted &&
      this.data.status !== "Rejected" &&
      this.data.status !== "Withdrawn"
    );
  }

  get canMakeDecision(): boolean {
    return !this.isConverted;
  }

  get interviews(): CandidateInterview[] {
    return this.data.interviews;
  }

  get documents(): CandidateDocument[] {
    return this.data.documents;
  }

  get activities(): CandidateActivity[] {
    return this.data.activities;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get updatedAt(): string | null {
    return this.data.updatedAt;
  }

  copyWith(updates: Partial<CandidateData>): Candidate {
    return new Candidate({ ...this.data, ...updates });
  }
}

export interface PipelineSummary {
  total: number;
  active: number;
  interviewing: number;
  accepted: number;
  converted: number;
}

export interface CandidatePagedResult {
  items: Candidate[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  pipelineSummary?: PipelineSummary;
}

export interface CandidateConversionResult {
  candidateId: string;
  staffMemberId: string;
  employeeCode: string;
  hireDate: string;
  lifecycleStatus: string;
}

export interface CandidateListParams {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  intendedBranchId?: string;
  intendedDepartmentId?: string;
  jobDefinitionId?: string;
  source?: string;
}

export interface SaveCandidateInput {
  fullName: string;
  email?: string | null;
  phone?: string | null;
  intendedBranchId?: string | null;
  intendedDepartmentId?: string | null;
  jobDefinitionId?: string | null;
  appliedJobTitle?: string | null;
  jobGradeId?: string | null;
  applicationDate?: string | null;
  source?: string | null;
  notes?: string | null;
}

export interface UpdateCandidateStatusInput {
  status: string;
  reason?: string | null;
  notes?: string | null;
}

export interface ScheduleInterviewInput {
  interviewType: string;
  scheduledStartAt: string;
  scheduledEndAt?: string | null;
  interviewerStaffMemberId?: string | null;
  interviewerName?: string | null;
  locationOrLink?: string | null;
  notes?: string | null;
}

export interface RescheduleInterviewInput {
  scheduledStartAt: string;
  scheduledEndAt?: string | null;
  locationOrLink?: string | null;
  reason?: string | null;
  notes?: string | null;
}

export interface CancelInterviewInput {
  reason?: string | null;
  notes?: string | null;
}

export interface EvaluateInterviewInput {
  score: number;
  recommendation: string;
  evaluationSummary?: string | null;
  notes?: string | null;
}

export interface UploadCandidateDocumentInput {
  file: File;
  documentType: string;
  title: string;
  notes?: string | null;
}

export interface ConvertCandidateInput {
  fullName: string;
  email?: string | null;
  phone?: string | null;
  hireDate: string;
  homeBranchId: string;
  primaryDepartmentId?: string | null;
  additionalDepartmentIds?: string[];
  jobDefinitionId?: string | null;
  jobGradeId?: string | null;
  directManagerId?: string | null;
  jobTitle?: string | null;
}

export function computePipelineSummary(
  candidates: Candidate[],
  totalCount?: number
): PipelineSummary {
  const summary: PipelineSummary = {
    total: totalCount ?? candidates.length,
    active: 0,
    interviewing: 0,
    accepted: 0,
    converted: 0,
  };

  for (const candidate of candidates) {
    if (candidate.isConverted) {
      summary.converted += 1;
    } else if (candidate.status === "New" || candidate.status === "Screening") {
      summary.active += 1;
    } else if (
      candidate.status === "InterviewScheduled" ||
      candidate.status === "Interviewed"
    ) {
      summary.interviewing += 1;
    } else if (candidate.status === "Accepted") {
      summary.accepted += 1;
    }
  }

  return summary;
}
