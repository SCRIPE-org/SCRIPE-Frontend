import type { IStaffDocumentRepository } from "../../domain/interfaces/IStaffDocumentRepository";
import type { IStaffDocumentService } from "../../domain/interfaces/IStaffDocumentService";
import type { StaffDocument } from "../../domain/entities/StaffDocument";
import type { CreateStaffDocumentModel } from "../models/StaffDocumentModel";
import { StaffDocumentMapper } from "../mappers/StaffDocumentMapper";
import { getSessionDownloadUrl } from "@core/services/media-session.service";

export class StaffDocumentRepository implements IStaffDocumentRepository {
  constructor(private readonly service: IStaffDocumentService) {}

  async getByStaffMemberId(staffMemberId: string): Promise<StaffDocument[]> {
    const dtos = await this.service.getByStaffMemberId(staffMemberId);
    return dtos.map(StaffDocumentMapper.toDomain);
  }

  async create(data: CreateStaffDocumentModel): Promise<StaffDocument> {
    const dto = await this.service.create(data);
    return StaffDocumentMapper.toDomain(dto);
  }

  async delete(id: string): Promise<void> {
    return this.service.delete(id);
  }

  async getDownloadUrl(documentId: string, documentMediaId?: string): Promise<string | null> {
    try {
      const session = await this.service.createDownloadSession(documentId);
      if (session?.downloadUrl) {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
        return session.downloadUrl.startsWith("http")
          ? session.downloadUrl
          : `${baseUrl}${session.downloadUrl}`;
      }
    } catch {
      // If direct document download session fails and fallback media ID is present
      if (documentMediaId && documentMediaId !== "[Protected]") {
        const sessionUrl = await getSessionDownloadUrl(documentMediaId);
        if (sessionUrl) return sessionUrl;
        return `${process.env.NEXT_PUBLIC_API_URL || ""}/api/v1/downloads/${encodeURIComponent(documentMediaId)}`;
      }
    }
    return null;
  }
}
