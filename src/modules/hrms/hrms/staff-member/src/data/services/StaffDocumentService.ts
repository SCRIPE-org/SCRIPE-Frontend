import type { IApiService } from "@core/interfaces/api.interface";
import type { IStaffDocumentService } from "../../domain/interfaces/IStaffDocumentService";
import type {
  StaffDocumentResponseDto,
  CreateStaffDocumentModel,
  StaffDocumentDownloadSessionDto,
} from "../models/StaffDocumentModel";
import { STAFF_DOCUMENT_ENDPOINTS } from "./staff-document.endpoints";

export class StaffDocumentService implements IStaffDocumentService {
  constructor(private readonly api: IApiService) {}

  async getByStaffMemberId(staffMemberId: string): Promise<StaffDocumentResponseDto[]> {
    return this.api.get<StaffDocumentResponseDto[]>(
      STAFF_DOCUMENT_ENDPOINTS.BY_STAFF_ID(staffMemberId)
    );
  }

  async create(data: CreateStaffDocumentModel): Promise<StaffDocumentResponseDto> {
    return this.api.post<StaffDocumentResponseDto>(
      STAFF_DOCUMENT_ENDPOINTS.CREATE,
      data
    );
  }

  async delete(id: string): Promise<void> {
    return this.api.delete<void>(STAFF_DOCUMENT_ENDPOINTS.DELETE(id));
  }

  async createDownloadSession(id: string): Promise<StaffDocumentDownloadSessionDto> {
    return this.api.post<StaffDocumentDownloadSessionDto>(
      STAFF_DOCUMENT_ENDPOINTS.DOWNLOAD_SESSION(id)
    );
  }

  async downloadBlob(downloadUrl: string): Promise<Blob> {
    return this.api.getBlob(downloadUrl);
  }
}
