import type { StaffDocument } from "../entities/StaffDocument";
import type { CreateStaffDocumentModel } from "../../data/models/StaffDocumentModel";

export interface IStaffDocumentRepository {
  getByStaffMemberId(staffMemberId: string): Promise<StaffDocument[]>;
  create(data: CreateStaffDocumentModel): Promise<StaffDocument>;
  delete(id: string): Promise<void>;
  getDownloadUrl(documentId: string): Promise<string>;
  downloadBlob(documentId: string): Promise<Blob>;
}
