import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { appLogger } from "@core/common/logger";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  getActivePrincipalKey,
  hasSiblingPendingTransition,
} from "@core/common/active-principal";
import { useAppStore } from "@core/store/useAppStore";
import {
  classifyAuthSessionFailure,
  isTransientAuthFailure,
  toTransientAuthRefreshError,
} from "@core/auth/auth-failure-classifier";
import { notifyTenantContextRejected } from "@core/services/tenant-context-reset";
import {
  getLastCoordinatedRefreshToken,
  getLastRefreshOutcome,
  getSessionAuthGeneration,
  hasPendingAdoptedPolicyVerification,
  isLastRefreshFailureTransient,
  isSupersededAuthFlightError,
} from "@core/auth/session-refresh-coordinator";
export type TrackedAuthRequestConfig = InternalAxiosRequestConfig & {
  _tenantRevision?: number;
  _retry?: boolean;
  _authSessionGen?: number;
  _authPrincipalKey?: string | null;
};

// A queue belongs to one authenticated client and one login generation.
export class SessionReplay {
  private activeRefresh: {
    authGen: number;
    principalKey: string | null;
    queue: Array<{
      resolve: (token: string | null) => void;
      reject: (error: Error) => void;
    }>;
  } | null = null;
  async retry(
    error: AxiosError,
    originalRequest: TrackedAuthRequestConfig,
    client: AxiosInstance,
    refresh: (() => Promise<string | null>) | null,
    onUnauthorized: () => void,
  ) {
    originalRequest._retry = true;

    const hasPrincipalBeenReplaced = (expectedPrincipal: string | null | undefined): boolean => {
      if (expectedPrincipal == null) return false;
      const currentPrincipal = getActivePrincipalKey();
      return currentPrincipal !== null && currentPrincipal !== expectedPrincipal;
    };

    const hasSessionChanged = (): boolean =>
      hasSiblingPendingTransition() ||
      (originalRequest._authSessionGen !== undefined &&
        getSessionAuthGeneration() !== originalRequest._authSessionGen) ||
      hasPrincipalBeenReplaced(originalRequest._authPrincipalKey);

    const hasSessionEndedBeforeRefresh = (): boolean =>
      hasSessionChanged() ||
      (originalRequest._authPrincipalKey != null &&
        (!useAppStore.getState().isAuthenticated ||
          getActivePrincipalKey() !== originalRequest._authPrincipalKey));

    if (hasSessionEndedBeforeRefresh()) {
      appLogger.auth("Rejecting stale 401 without replay or logout because active session changed");
      return Promise.reject(error);
    }

    // Retry only when the newer token originated from refresh coordination of THIS session.
    const activeToken = secureTokenService.getAccessToken();
    const sentToken =
      originalRequest.headers?.Authorization?.toString().replace(/^Bearer\s+/i, "") ?? "";
    if (
      activeToken &&
      activeToken !== sentToken &&
      activeToken === getLastCoordinatedRefreshToken() &&
      !hasPendingAdoptedPolicyVerification(activeToken)
    ) {
      appLogger.auth(
        "Newer coordinated token present in secureTokenService — retrying request immediately",
      );
      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${activeToken}`;
      }
      return client(originalRequest);
    }

    // Issue #8: DI timing race — if no refresh handler is wired yet,
    // just reject the promise instead of calling handleUnauthorized.
    // The route-guard will handle session restore.
    if (!refresh) {
      appLogger.auth("No refresh handler set yet (DI timing race), rejecting request");
      return Promise.reject(error);
    }

    const active = this.activeRefresh;
    const activeMatchesSession =
      active !== null &&
      active.authGen === getSessionAuthGeneration() &&
      !hasPrincipalBeenReplaced(active.principalKey);
    if (active && activeMatchesSession) {
      // Queue this request onto the current session's active refresh flight
      return new Promise((resolve, reject) => {
        active.queue.push({ resolve, reject });
      }).then((token) => {
        if (hasSessionChanged()) {
          return Promise.reject(error);
        }
        if (token && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${token}`;
        }
        return client(originalRequest);
      });
    }

    const refreshStartGen = getSessionAuthGeneration();
    const refreshStartPrincipal = getActivePrincipalKey();
    const flight = {
      authGen: refreshStartGen,
      principalKey: refreshStartPrincipal,
      queue: [] as Array<{
        resolve: (token: string | null) => void;
        reject: (error: Error) => void;
      }>,
    };
    this.activeRefresh = flight;

    const resolveFlightQueue = (token: string | null) => {
      const waiters = flight.queue.splice(0);
      waiters.forEach(({ resolve }) => resolve(token));
    };
    const rejectFlightQueue = (err: Error) => {
      const waiters = flight.queue.splice(0);
      waiters.forEach(({ reject }) => reject(err));
    };
    const didRefreshSessionChange = (): boolean =>
      hasSessionChanged() ||
      getSessionAuthGeneration() !== refreshStartGen ||
      hasPrincipalBeenReplaced(refreshStartPrincipal);

    try {
      const newToken = await refresh();

      if (didRefreshSessionChange()) {
        appLogger.auth("Session superseded while refresh was in flight — aborting replay");
        rejectFlightQueue(error);
        return Promise.reject(error);
      }

      if (newToken) {
        appLogger.auth("Token refreshed successfully");
        // Retry queued requests
        resolveFlightQueue(newToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return client(originalRequest);
      }

      // A sibling tab may have published a compatible rotated token via BroadcastChannel.
      const siblingToken = secureTokenService.getAccessToken();
      const siblingPolicyPending = hasPendingAdoptedPolicyVerification(siblingToken);
      if (
        siblingToken &&
        siblingToken !== sentToken &&
        siblingToken === getLastCoordinatedRefreshToken() &&
        !siblingPolicyPending
      ) {
        appLogger.auth(
          "Retrying with verified sibling-tab refresh token after handler returned null",
        );
        resolveFlightQueue(siblingToken);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${siblingToken}`;
        }
        return client(originalRequest);
      }

      const lastOutcome = getLastRefreshOutcome();
      if (lastOutcome?.kind === "tenant_context_rejected") {
        const contextErr =
          lastOutcome.error instanceof Error
            ? lastOutcome.error
            : new Error("Tenant context rejected");
        appLogger.warn(
          "Token refresh returned tenant_context_rejected; resetting tenant context and preserving session",
        );
        notifyTenantContextRejected();
        rejectFlightQueue(contextErr);
        return Promise.reject(contextErr);
      }

      if (isLastRefreshFailureTransient() || siblingPolicyPending) {
        const outcome = lastOutcome;
        const transientSource =
          outcome?.kind === "transient" && outcome.error !== undefined
            ? outcome.error
            : siblingPolicyPending
              ? new Error("Session policy verification still pending")
              : error;
        const transientErr = toTransientAuthRefreshError(transientSource);
        appLogger.warn(
          "Token refresh failed transiently (429/5xx/offline); preserving active session",
        );
        rejectFlightQueue(transientErr);
        return Promise.reject(transientErr);
      }

      // Authoritative terminal refresh failure
      rejectFlightQueue(new Error("Token refresh failed"));
      onUnauthorized();
      return Promise.reject(error);
    } catch (refreshError) {
      if (isSupersededAuthFlightError(refreshError) || didRefreshSessionChange()) {
        rejectFlightQueue(refreshError as Error);
        return Promise.reject(refreshError);
      }

      const siblingToken = secureTokenService.getAccessToken();
      const siblingPolicyPending = hasPendingAdoptedPolicyVerification(siblingToken);
      if (
        siblingToken &&
        siblingToken !== sentToken &&
        siblingToken === getLastCoordinatedRefreshToken() &&
        !siblingPolicyPending
      ) {
        appLogger.auth("Retrying with verified sibling-tab refresh token after rejection");
        resolveFlightQueue(siblingToken);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${siblingToken}`;
        }
        return client(originalRequest);
      }

      const lastOutcome = getLastRefreshOutcome();
      if (
        classifyAuthSessionFailure(refreshError).kind === "tenant_context_rejected" ||
        lastOutcome?.kind === "tenant_context_rejected"
      ) {
        const contextErr =
          refreshError instanceof Error
            ? refreshError
            : lastOutcome?.error instanceof Error
              ? lastOutcome.error
              : new Error("Tenant context rejected");
        appLogger.warn(
          "Token refresh threw tenant_context_rejected; resetting tenant context and preserving session",
        );
        notifyTenantContextRejected();
        rejectFlightQueue(contextErr);
        return Promise.reject(contextErr);
      }

      if (
        isTransientAuthFailure(refreshError) ||
        isLastRefreshFailureTransient() ||
        siblingPolicyPending
      ) {
        const outcome = lastOutcome;
        const transientSource = isTransientAuthFailure(refreshError)
          ? refreshError
          : outcome?.kind === "transient" && outcome.error !== undefined
            ? outcome.error
            : refreshError;
        const transientErr = toTransientAuthRefreshError(transientSource);
        appLogger.warn("Token refresh transiently failed; preserving active session");
        rejectFlightQueue(transientErr);
        return Promise.reject(transientErr);
      }

      appLogger.auth("Token refresh failed:", refreshError);
      rejectFlightQueue(refreshError as Error);
      onUnauthorized();
      return Promise.reject(refreshError);
    } finally {
      if (this.activeRefresh === flight) {
        this.activeRefresh = null;
      }
    }
  }
}
