import {
  getSessionAuthGeneration,
  createSessionSupersededError,
} from "@core/auth/session-refresh-coordinator";
import { getActivePrincipalKey } from "@core/common/active-principal";
import { parseRetryAfterMs } from "@core/auth/auth-failure-classifier";
import { appLogger } from "@core/common/logger";
const maxRetries = 3,
  retryDelayMs = 1000,
  retryableStatusCodes = [500, 502, 503, 504];
/**
 * Calculate delay for exponential backoff
 * @param attempt - Current retry attempt (0-indexed)
 * @returns Delay in milliseconds with jitter
 */
function getRetryDelay(attempt: number): number {
  // Exponential backoff: 1s, 2s, 4s... with random jitter
  const exponentialDelay = retryDelayMs * Math.pow(2, attempt);
  const jitter = Math.random() * 500; // Add 0-500ms jitter
  return exponentialDelay + jitter;
}

/**
 * Check if error is retryable
 */
function isRetryableError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const requestError = error as {
    code?: unknown;
    status?: unknown;
    response?: { status?: unknown };
  };

  if (requestError.code === "ERR_NETWORK" || requestError.code === "ECONNABORTED") {
    return true; // Network errors are retryable
  }

  const status = requestError.response?.status ?? requestError.status;
  if (typeof status === "number" && retryableStatusCodes.includes(status)) {
    return true; // 5xx errors are retryable
  }
  return false;
}

/**
 * Sleep helper for retry delay
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Execute request with automatic retry on 5xx errors
 * Uses exponential backoff with jitter
 */
export async function withRetry<T>(
  requestFn: () => Promise<T>,
  getTenantRevision: () => number,
  enabled = true,
): Promise<T> {
  const retries = enabled ? maxRetries : 0;
  const revision = getTenantRevision();
  const capturedGeneration = getSessionAuthGeneration();
  const capturedPrincipalKey = getActivePrincipalKey();
  const ensureInitiatingSessionActive = () => {
    if (
      getTenantRevision() !== revision ||
      getSessionAuthGeneration() !== capturedGeneration ||
      getActivePrincipalKey() !== capturedPrincipalKey
    ) {
      throw createSessionSupersededError();
    }
  };
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      ensureInitiatingSessionActive();
    }
    try {
      return await requestFn();
    } catch (error) {
      lastError = error as Error;

      if (isRetryableError(error) && attempt < retries) {
        ensureInitiatingSessionActive();
        const delay = Math.max(getRetryDelay(attempt), parseRetryAfterMs(error) ?? 0);
        appLogger.warn(
          `Request failed, retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/${retries})`,
        );
        await sleep(delay);
        ensureInitiatingSessionActive();
        continue;
      }

      // Non-retryable error or max retries reached
      throw error;
    }
  }

  throw lastError || new Error("Request failed after retries");
}
