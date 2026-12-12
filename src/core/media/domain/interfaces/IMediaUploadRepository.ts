/**
 * Contract for shared media upload UI fields to upload images and videos via Core DI.
 */
export interface IMediaUploadRepository {
  uploadImage(file: File): Promise<{ url: string }>;
  uploadVideo(file: File): Promise<{ url: string }>;
}
