import type { AxiosResponse } from "axios";
import { parseContentDispositionFilename } from "@core/common/file-download";
import type { BlobDownloadResult } from "../../interfaces/api.interface";
import { DownloadInterceptedError, isExternalAbort } from "../../errors/download-intercepted";
import { normalizeBlobRejection } from "./response-errors";
function extractHeaderValue(headers: unknown, name: string): string | undefined {
  if (!headers || typeof headers !== "object") return undefined;
  const record = headers as Record<string, unknown> & { get?: (key: string) => unknown };
  if (typeof record.get === "function") {
    const viaGetter = record.get(name);
    if (typeof viaGetter === "string" && viaGetter.trim()) {
      return viaGetter;
    }
  }
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(record)) {
    if (key.toLowerCase() === target && typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return undefined;
}

function buildBlobDownloadResult(blob: Blob, headers: unknown): BlobDownloadResult {
  const disposition = extractHeaderValue(headers, "content-disposition");
  const parsedFilename = disposition ? parseContentDispositionFilename(disposition, "") : "";
  const contentType =
    extractHeaderValue(headers, "content-type")?.trim() || blob?.type || undefined;

  return {
    blob,
    filename: parsedFilename || undefined,
    contentType,
  };
}

export async function download(request: () => Promise<AxiosResponse<Blob>>, signal?: AbortSignal) {
  try {
    const response = await request();
    return buildBlobDownloadResult(response.data, response.headers);
  } catch (error) {
    if (!signal?.aborted && isExternalAbort(error)) throw new DownloadInterceptedError();
    throw await normalizeBlobRejection(error);
  }
}
