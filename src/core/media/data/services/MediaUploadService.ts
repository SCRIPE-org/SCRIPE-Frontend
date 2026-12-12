import { SYSTEM_ENDPOINTS } from "@core/config/api-endpoints";
import type { IApiService } from "@core/interfaces/api.interface";

/**
 * HTTP service wrapping image and video multipart uploads via {@link IApiService}.
 */
export class MediaUploadService {
  constructor(private readonly apiService: IApiService) {}

  uploadImage(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append("file", file);
    return this.apiService.post<{ url: string }>(SYSTEM_ENDPOINTS.UPLOADS.IMAGE, formData);
  }

  uploadVideo(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append("file", file);
    return this.apiService.post<{ url: string }>(SYSTEM_ENDPOINTS.UPLOADS.VIDEO, formData);
  }
}
