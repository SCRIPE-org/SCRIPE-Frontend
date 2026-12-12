"use client";

import { useCallback } from "react";
import { getCoreContainer } from "@core/di";

/**
 * Hook providing image and video upload actions backed by Core DI's {@link IMediaUploadRepository}.
 */
export function useMediaUpload() {
  const uploadImage = useCallback(async (file: File) => {
    return getCoreContainer().mediaUploadRepository.uploadImage(file);
  }, []);

  const uploadVideo = useCallback(async (file: File) => {
    return getCoreContainer().mediaUploadRepository.uploadVideo(file);
  }, []);

  return { uploadImage, uploadVideo };
}
