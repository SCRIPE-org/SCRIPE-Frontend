import type { AxiosError } from "axios";
import { translateCore } from "@core/common/i18n-outside-react";
import { parseRetryAfterMs } from "@core/auth/auth-failure-classifier";
/**
 * Decodes JSON or text error payloads returned as Blob when responseType is "blob".
 */
export async function decodeBlobErrorResponse(error: AxiosError): Promise<void> {
  const data = error.response?.data as unknown;
  if (!data || typeof Blob === "undefined" || !(data instanceof Blob)) {
    return;
  }
  if (typeof data.text !== "function") {
    return;
  }
  const headers = error.response?.headers as Record<string, unknown> | undefined;
  const contentType = String(headers?.["content-type"] ?? data.type ?? "").toLowerCase();
  if (
    contentType &&
    !contentType.includes("json") &&
    !contentType.includes("text") &&
    !contentType.includes("problem")
  ) {
    return;
  }
  try {
    const text = await data.text();
    if (!text || text.trim().length === 0) {
      return;
    }
    try {
      error.response!.data = JSON.parse(text);
    } catch {
      error.response!.data = text;
    }
  } catch {
    // Keep original Blob if text reading fails
  }
}

export async function normalizeBlobRejection(error: unknown): Promise<unknown> {
  if (typeof Blob === "undefined" || !error || typeof error !== "object") {
    return error;
  }
  const err = error as Error & {
    details?: unknown;
    response?: { status?: number; data?: unknown };
  };
  const candidate = err.details instanceof Blob ? err.details : err.response?.data;
  if (
    typeof Blob !== "undefined" &&
    candidate instanceof Blob &&
    typeof candidate.text === "function"
  ) {
    try {
      const text = await candidate.text();
      if (text && text.trim().length > 0) {
        let parsed: unknown = text;
        try {
          parsed = JSON.parse(text);
        } catch {
          // Preserve plain text body
        }
        if (err.details instanceof Blob) err.details = parsed;
        if (err.response && err.response.data instanceof Blob) err.response.data = parsed;
        const extracted = extractMessageFromPayload(parsed);
        if (extracted && (!err.message || /^HTTP \d+$/.test(err.message))) {
          err.message = extracted;
        }
      }
    } catch {
      // Ignore blob decoding error
    }
  }
  return error;
}

function extractMessageFromPayload(data: unknown): string | null {
  if (typeof data === "string" && data.trim() !== "") {
    return data;
  }
  if (
    typeof data === "object" &&
    data !== null &&
    (typeof Blob === "undefined" || !(data instanceof Blob))
  ) {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim() !== "") {
      return obj.message;
    }
    if (typeof obj.detail === "string" && obj.detail.trim() !== "") {
      return obj.detail;
    }
    if (typeof obj.error === "string" && obj.error.trim() !== "") {
      return obj.error;
    }
    if (Array.isArray(obj.errors)) {
      for (const item of obj.errors) {
        if (typeof item === "string" && item.trim() !== "") {
          return item;
        }
        if (typeof item === "object" && item !== null) {
          const rec = item as Record<string, unknown>;
          const msg = rec.message ?? rec.errorMessage ?? rec.description;
          if (typeof msg === "string" && msg.trim() !== "") {
            return msg;
          }
        }
      }
    } else if (obj.errors && typeof obj.errors === "object") {
      for (const val of Object.values(obj.errors as Record<string, unknown>)) {
        if (Array.isArray(val)) {
          const first = val.find((m) => typeof m === "string" && m.trim() !== "");
          if (first) return first;
        } else if (typeof val === "string" && val.trim() !== "") {
          return val;
        }
      }
    }
    if (typeof obj.title === "string" && obj.title.trim() !== "") {
      return obj.title;
    }
  }
  return null;
}

/**
 * Extract error message from Axios error
 */
export function extractErrorMessage(error: AxiosError): string {
  if (error.response?.data) {
    const extracted = extractMessageFromPayload(error.response.data);
    if (extracted) {
      return extracted;
    }
    return `HTTP ${error.response.status}`;
  }
  if (error.code === "ECONNABORTED") {
    return translateCore("errors.network.timeout");
  }
  if (error.code === "ERR_NETWORK") {
    return translateCore("errors.network.offline");
  }
  return error.message || translateCore("errors.network.unknown");
}
export function apiResponseError(error: AxiosError, message: string) {
  const retryAfterMs = parseRetryAfterMs(error);
  return Object.assign(new Error(message), {
    details: error.response?.data,
    status: error.response?.status,
    code: error.code,
    ...(retryAfterMs === null ? {} : { retryAfterMs }),
  });
}
