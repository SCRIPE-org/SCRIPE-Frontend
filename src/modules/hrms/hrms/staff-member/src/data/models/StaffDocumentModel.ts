export interface StaffDocumentResponseDto {
  id: string;
  staffMemberId: string;
  documentType: string;
  title: string;
  documentMediaId: string;
  fileName: string;
  fileSize?: number | null;
  mimeType?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  isConfidential: boolean;
  notes?: string | null;
  isExpired: boolean;
  expiringSoon: boolean;
  createdAt: string;
}

export interface CreateStaffDocumentModel {
  staffMemberId: string;
  documentType: string;
  title: string;
  documentMediaId: string;
  fileName: string;
  fileSize?: number | null;
  mimeType?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  isConfidential: boolean;
  notes?: string | null;
}

export interface StaffDocumentDownloadSessionDto {
  sessionId: string;
  downloadUrl: string;
  expiresAt: string;
}
