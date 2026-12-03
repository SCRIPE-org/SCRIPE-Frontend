import type {
  StaffDocumentResponseDto,
  CreateStaffDocumentModel,
  StaffDocumentDownloadSessionDto,
} from "../../data/models/StaffDocumentModel";

export interface IStaffDocumentService {
  getByStaffMemberId(staffMemberId: string): Promise<StaffDocumentResponseDto[]>;
  create(data: CreateStaffDocumentModel): Promise<StaffDocumentResponseDto>;
  delete(id: string): Promise<void>;
  createDownloadSession(id: string): Promise<StaffDocumentDownloadSessionDto>;
  downloadBlob(downloadUrl: string): Promise<Blob>;
}
