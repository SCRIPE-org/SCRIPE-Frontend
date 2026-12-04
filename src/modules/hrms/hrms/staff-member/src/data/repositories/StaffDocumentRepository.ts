import type { IStaffDocumentRepository } from "../../domain/interfaces/IStaffDocumentRepository";
import type { IStaffDocumentService } from "../../domain/interfaces/IStaffDocumentService";
import type { StaffDocument } from "../../domain/entities/StaffDocument";
import type { CreateStaffDocumentModel } from "../models/StaffDocumentModel";
import { StaffDocumentMapper } from "../mappers/StaffDocumentMapper";
import { sanitizeHttpUrl } from "@core/common/sanitize";

function resolveValidatedDownloadUrl(rawUrl: string | null | undefined): string {
  const sanitized = sanitizeHttpUrl(rawUrl, { allowRelative: true });
  if (!sanitized) {
    throw new Error("Rejected unsafe or malformed download URL.");
  }

  // Relative paths (/api/...) inherit the active origin cleanly.
  if (sanitized.startsWith("/")) {
    const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
    return baseUrl ? `${baseUrl}${sanitized}` : sanitized;
  }

  // Absolute URLs must match the active window origin or configured API origin.
  const targetOrigin = new URL(sanitized).origin;
  const allowedOrigins = new Set<string>();
  if (typeof window !== "undefined" && window.location?.origin) {
    allowedOrigins.add(window.location.origin);
  }
  const configuredApi = (process.env.NEXT_PUBLIC_API_URL || "").trim();
  if (configuredApi && /^https?:\/\//i.test(configuredApi)) {
    try {
      allowedOrigins.add(new URL(configuredApi).origin);
    } catch {
      // Ignore malformed env fallback
    }
  }

  if (allowedOrigins.size > 0 && !allowedOrigins.has(targetOrigin)) {
    throw new Error("Rejected cross-origin download URL.");
  }

  return sanitized;
}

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

  /**
   * Resolves a fail-closed, sanitized short-lived download session URL.
   * Never swallows 401/403/404 errors to fall back to generic media download routes.
   */
  async getDownloadUrl(documentId: string): Promise<string> {
    const session = await this.service.createDownloadSession(documentId);
    return resolveValidatedDownloadUrl(session?.downloadUrl);
  }

  /**
   * Downloads document bytes through the authenticated core API blob client
   * after resolving and validating the short-lived download session URL.
   */
  async downloadBlob(documentId: string): Promise<Blob> {
    const safeUrl = await this.getDownloadUrl(documentId);
    return this.service.downloadBlob(safeUrl);
  }
}
