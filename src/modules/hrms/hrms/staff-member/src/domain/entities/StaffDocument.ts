export interface StaffDocumentData {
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

export class StaffDocument {
  constructor(private readonly data: StaffDocumentData) {}

  get id(): string {
    return this.data.id;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get documentType(): string {
    return this.data.documentType;
  }
  get title(): string {
    return this.data.title;
  }
  get documentMediaId(): string {
    return this.data.documentMediaId;
  }
  get fileName(): string {
    return this.data.fileName;
  }
  get fileSize(): number | null {
    return this.data.fileSize ?? null;
  }
  get mimeType(): string | null {
    return this.data.mimeType ?? null;
  }
  get issueDate(): string | null {
    return this.data.issueDate ?? null;
  }
  get expiryDate(): string | null {
    return this.data.expiryDate ?? null;
  }
  get isConfidential(): boolean {
    return this.data.isConfidential ?? true;
  }
  get notes(): string | null {
    return this.data.notes ?? null;
  }
  get isExpired(): boolean {
    return this.data.isExpired ?? false;
  }
  get expiringSoon(): boolean {
    return this.data.expiringSoon ?? false;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }

  copyWith(updates: Partial<StaffDocumentData>): StaffDocument {
    return new StaffDocument({ ...this.data, ...updates });
  }
}
