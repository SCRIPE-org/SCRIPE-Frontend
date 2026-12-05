import { StaffDocument } from "../../domain/entities/StaffDocument";
import type { StaffDocumentResponseDto } from "../models/StaffDocumentModel";

export class StaffDocumentMapper {
  static toDomain(dto: StaffDocumentResponseDto): StaffDocument {
    return new StaffDocument({
      id: dto.id,
      staffMemberId: dto.staffMemberId,
      documentType: dto.documentType ?? "Other",
      title: dto.title ?? "",
      documentMediaId: dto.documentMediaId ?? "",
      fileName: dto.fileName ?? "",
      fileSize: dto.fileSize ?? null,
      mimeType: dto.mimeType ?? null,
      issueDate: dto.issueDate ?? null,
      expiryDate: dto.expiryDate ?? null,
      isConfidential: Boolean(dto.isConfidential),
      notes: dto.notes ?? null,
      isExpired: Boolean(dto.isExpired),
      expiringSoon: Boolean(dto.expiringSoon),
      createdAt: dto.createdAt,
    });
  }

  static toEntity(dto: StaffDocumentResponseDto): StaffDocument {
    return StaffDocumentMapper.toDomain(dto);
  }
}
