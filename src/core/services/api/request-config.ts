import type { AxiosRequestConfig } from "axios";
import type { MutationRequestOptions } from "../../interfaces/api.interface";
function getRequestHeaders(options?: MutationRequestOptions): Record<string, string> | undefined {
  if (!options) return undefined;

  const headers = { ...options.headers };
  const key = options.idempotencyKey?.trim();
  if (key) headers["Idempotency-Key"] = key;
  return Object.keys(headers).length > 0 ? headers : undefined;
}

export function hasExplicitIdempotencyKey(options?: MutationRequestOptions): boolean {
  if (!options) return false;

  if (options.idempotencyKey?.trim()) return true;

  return Object.entries(getRequestHeaders(options) ?? {}).some(
    ([name, value]) => name.toLowerCase() === "idempotency-key" && value.trim().length > 0,
  );
}

/**
 * Build config with AbortSignal
 */
export function buildConfig(
  signal?: AbortSignal,
  params?: Record<string, unknown>,
  options?: MutationRequestOptions,
): AxiosRequestConfig {
  const config: AxiosRequestConfig = {};
  if (signal) {
    config.signal = signal;
  }
  if (params) {
    config.params = params;
  }
  const headers = getRequestHeaders(options);
  if (headers) {
    config.headers = headers;
  }
  return config;
}
