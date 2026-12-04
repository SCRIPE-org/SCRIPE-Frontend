import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Co-located API endpoints for HRMS Recruitment & Interviews.
 */
export const RECRUITMENT_ENDPOINTS = {
  LIST: `${V1}/Candidates`,
  BY_ID: (id: string) => `${V1}/Candidates/${id}`,
  CREATE: `${V1}/Candidates`,
  UPDATE: (id: string) => `${V1}/Candidates/${id}`,
  DELETE: (id: string) => `${V1}/Candidates/${id}`,
  STATUS: (id: string) => `${V1}/Candidates/${id}/status`,
  INTERVIEWS: (id: string) => `${V1}/Candidates/${id}/interviews`,
  INTERVIEW_RESCHEDULE: (id: string, interviewId: string) =>
    `${V1}/Candidates/${id}/interviews/${interviewId}/reschedule`,
  INTERVIEW_CANCEL: (id: string, interviewId: string) =>
    `${V1}/Candidates/${id}/interviews/${interviewId}/cancel`,
  INTERVIEW_EVALUATE: (id: string, interviewId: string) =>
    `${V1}/Candidates/${id}/interviews/${interviewId}/evaluate`,
  DOCUMENT_UPLOAD: (id: string) => `${V1}/Candidates/${id}/documents/upload`,
  DOCUMENT_DOWNLOAD_SESSION: (id: string, documentId: string) =>
    `${V1}/Candidates/${id}/documents/${documentId}/download-session`,
  DOCUMENT_DOWNLOAD: (id: string, documentId: string) =>
    `${V1}/Candidates/${id}/documents/${documentId}/download`,
  DOCUMENT_DELETE: (id: string, documentId: string) =>
    `${V1}/Candidates/${id}/documents/${documentId}`,
  CONVERT: (id: string) => `${V1}/Candidates/${id}/convert`,
} as const;
