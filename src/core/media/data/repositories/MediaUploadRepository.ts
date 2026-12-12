import type { IMediaUploadRepository } from "../../domain/interfaces/IMediaUploadRepository";
import type { MediaUploadService } from "../services/MediaUploadService";

/**
 * Default {@link IMediaUploadRepository} delegating uploads to {@link MediaUploadService}.
 */
export class MediaUploadRepository implements IMediaUploadRepository {
  constructor(private readonly service: MediaUploadService) {}

  uploadImage(file: File): Promise<{ url: string }> {
    return this.service.uploadImage(file);
  }

  uploadVideo(file: File): Promise<{ url: string }> {
    return this.service.uploadVideo(file);
  }
}
