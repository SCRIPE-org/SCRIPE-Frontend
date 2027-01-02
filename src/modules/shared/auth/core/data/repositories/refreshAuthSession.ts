import { secureTokenService } from "@core/common/secure-token-service";
import { authBroadcast } from "@core/common/broadcast-auth";
import { useAppStore } from "@core/store/useAppStore";
import { LoginResponse } from "../../domain/entities/Auth";
import { AuthMapper } from "../mappers/AuthMapper";
import { appLogger } from "@core/common/logger";
import { type UserProfileJson } from "../models/AuthModel";
import type { IAuthService } from "../../domain/interfaces/IAuthService";
import { Result } from "@core/common/types/result";
import { notifyTenantContextRejected } from "@core/services/tenant-context-reset";
import { clearAllLocalStorage } from "../utils/auth-storage-cleanup";
import {
  classifyAuthSessionFailure,
  commitSessionPolicyToRestoredStore,
  toTransientAuthRefreshError,
} from "@core/auth/auth-failure-classifier";
import {
  clearAdoptedTokenPendingPolicyVerification,
  coordinateSessionRefresh,
  createSessionSupersededError,
  getSessionAuthGeneration,
  isSupersededAuthFlightError,
  markAdoptedTokenPendingPolicyVerification,
  recordRefreshFailure,
  recordTokenSessionPolicy,
} from "@core/auth/session-refresh-coordinator";
import type { RefreshCleanupMarkers } from "./RefreshCleanupMarkers";
import {
  readAdoptedJwtBooleanClaim,
  parseAuthoritativePrincipalProfile,
  PRINCIPAL_POLICY_TIMEOUT_MS,
} from "./refreshPolicyParsing";
/**
 * Refresh the access token via the backend.
 * The refresh token is sent automatically as an httpOnly cookie
 * (via withCredentials) — the backend CookieAuthMiddleware reads it.
 *
 * Single-flight & cross-tab deduplication (`REC-011`): coordinates concurrent
 * callers across tabs via Web Locks (`navigator.locks`) + `localStorage` lease
 * fallback + same-origin `BroadcastChannel` token adoption so rotating refresh
 * cookies are never replayed. Transient errors (`429`/`5xx`/offline) preserve
 * session storage so users are not falsely logged out.
 */
export async function refreshAuthSession(
  service: IAuthService,
  markers: RefreshCleanupMarkers,
  options?: { skipAdapterCleanupMarker?: boolean },
): Promise<Result<LoginResponse, Error>> {
  let adoptedTokenUnderVerification: string | null = null;
  try {
    authBroadcast.syncInstanceIdFromOriginIfCompatible?.();
    const appState = useAppStore.getState();
    const coordinated = await coordinateSessionRefresh({
      scope: {
        origin: typeof window !== "undefined" ? window.location.origin : undefined,
        tenantId: appState.user?.tenantId ?? null,
        tenantCode: appState.tenantCode ?? null,
        principalId: appState.user?.id ? String(appState.user.id) : null,
        principalUsername: appState.user?.username ?? null,
        principalType: appState.principalType,
        sessionInstanceId: authBroadcast.getSessionInstanceId?.() ?? null,
      },
      executeRefresh: async (signal) => {
        const responseModel =
          appState.principalType === "customer_account"
            ? await service.refreshToken(signal, "customer_account")
            : await service.refreshToken(signal);
        if (!responseModel.isSuccessful || !responseModel.accessToken) {
          const rejected = new Error("Refresh failed") as Error & {
            isTerminalAuthFailure?: boolean;
          };
          rejected.isTerminalAuthFailure = true;
          throw rejected;
        }
        return {
          accessToken: responseModel.accessToken,
          value: responseModel,
          sessionPolicy: {
            mustChangePassword: responseModel.mustChangePassword ?? false,
            requireMfaEnrollment: responseModel.requireMfaEnrollment ?? false,
            subscriptionStatus: responseModel.subscriptionStatus ?? null,
            gracePhase: responseModel.gracePhase ?? null,
            editionName: responseModel.editionName ?? null,
            defaultRedirectPath: responseModel.defaultRedirectPath ?? "/",
          },
        };
      },
    });

    if (coordinated.source === "adopted_cross_tab") {
      markers.clearTransient();
      const genAtAdoption = getSessionAuthGeneration();
      const isAdoptedTokenStillCurrent = (): boolean => {
        if (getSessionAuthGeneration() !== genAtAdoption) return false;
        const activeNow =
          typeof secureTokenService.getAccessToken === "function"
            ? secureTokenService.getAccessToken()
            : null;
        return activeNow === coordinated.accessToken;
      };

      const policy = coordinated.sessionPolicy;
      let mustChangePassword = policy?.mustChangePassword ?? appState.mustChangePassword;
      let requireMfaEnrollment = policy?.requireMfaEnrollment ?? appState.requireMfaEnrollment;

      if (policy !== undefined) {
        if (!isAdoptedTokenStillCurrent()) {
          throw createSessionSupersededError();
        }
        const resolvedPolicySnapshot = {
          mustChangePassword: policy.mustChangePassword,
          requireMfaEnrollment: policy.requireMfaEnrollment,
          subscriptionStatus: policy.subscriptionStatus ?? null,
          gracePhase: policy.gracePhase ?? null,
          editionName: policy.editionName ?? null,
          defaultRedirectPath: policy.defaultRedirectPath,
        };
        recordTokenSessionPolicy(coordinated.accessToken, resolvedPolicySnapshot);
        const commitRes = commitSessionPolicyToRestoredStore(
          () => useAppStore.getState(),
          resolvedPolicySnapshot,
        );
        if (commitRes.storagePersistenceError) {
          appLogger.warn(
            "[AuthRepository] Non-fatal persistence error applying adopted session policy",
            commitRes.storagePersistenceError,
          );
        }
        if (!commitRes.skippedUnauthenticated && !commitRes.memoryCommitted) {
          markAdoptedTokenPendingPolicyVerification(coordinated.accessToken);
          throw toTransientAuthRefreshError(
            commitRes.storagePersistenceError instanceof Error
              ? commitRes.storagePersistenceError
              : new Error("Failed to commit adopted session policy in memory"),
          );
        }
        if (!isAdoptedTokenStillCurrent()) {
          throw createSessionSupersededError();
        }
        clearAdoptedTokenPendingPolicyVerification(coordinated.accessToken);
      } else {
        // Hold the adopted token behind RouteGuard's policy-readiness gate until authoritative
        // policy verification completes (never bypassed by token presence or principal-only restore).
        markAdoptedTokenPendingPolicyVerification(coordinated.accessToken);
        const jwtMustChange = readAdoptedJwtBooleanClaim(coordinated.accessToken, [
          "mustChangePassword",
          "must_change_password",
          "pwd_change",
        ]);
        const jwtRequireMfa = readAdoptedJwtBooleanClaim(coordinated.accessToken, [
          "requireMfaEnrollment",
          "require_mfa_enrollment",
          "mfa_enroll",
        ]);
        let hasKnownMustChangePassword = false;
        if (typeof jwtMustChange === "boolean") {
          mustChangePassword = jwtMustChange;
          hasKnownMustChangePassword = true;
        }
        let hasAuthoritativeMfaPolicy = false;
        if (typeof jwtRequireMfa === "boolean") {
          requireMfaEnrollment = jwtRequireMfa;
          hasAuthoritativeMfaPolicy = true;
        }
        // Customer self profiles carry no MFA policy. A policy-less customer broadcast
        // must rely on explicit token claims or remain behind the recovery gate.
        if (
          appState.principalType !== "customer_account" &&
          typeof service.getCurrentPrincipal === "function"
        ) {
          if (!isAdoptedTokenStillCurrent()) {
            throw createSessionSupersededError();
          }
          adoptedTokenUnderVerification = coordinated.accessToken;
          const policyController =
            typeof AbortController !== "undefined" ? new AbortController() : null;
          let policyTimer: ReturnType<typeof setTimeout> | null = null;
          let rawAuthoritativeProfile: UserProfileJson | string | undefined;
          try {
            const policyFetchPromise = service.getCurrentPrincipal<UserProfileJson | string>({
              skipAuthRefresh: true,
              accessToken: coordinated.accessToken,
              signal: policyController?.signal,
            });
            void policyFetchPromise.catch(() => undefined);
            const policyTimeoutPromise = new Promise<never>((_, reject) => {
              policyTimer = setTimeout(() => {
                const timeoutErr = toTransientAuthRefreshError(
                  new Error("Principal policy check timed out"),
                );
                policyController?.abort(timeoutErr);
                reject(timeoutErr);
              }, PRINCIPAL_POLICY_TIMEOUT_MS);
            });
            rawAuthoritativeProfile = await Promise.race([
              policyFetchPromise,
              policyTimeoutPromise,
            ]);
          } catch (policyError) {
            if (!isAdoptedTokenStillCurrent()) {
              adoptedTokenUnderVerification = null;
              throw createSessionSupersededError();
            }
            throw policyError;
          } finally {
            if (policyTimer !== null) {
              clearTimeout(policyTimer);
            }
          }
          if (!isAdoptedTokenStillCurrent()) {
            adoptedTokenUnderVerification = null;
            throw createSessionSupersededError();
          }
          adoptedTokenUnderVerification = null;
          const authoritativeProfile = parseAuthoritativePrincipalProfile(rawAuthoritativeProfile);
          if (typeof authoritativeProfile?.mustChangePassword === "boolean") {
            mustChangePassword = authoritativeProfile.mustChangePassword;
            hasKnownMustChangePassword = true;
          }
          if (typeof authoritativeProfile?.requireMfaEnrollment === "boolean") {
            requireMfaEnrollment = authoritativeProfile.requireMfaEnrollment;
            hasAuthoritativeMfaPolicy = true;
          } else if (
            typeof jwtRequireMfa !== "boolean" &&
            authoritativeProfile?.isTwoFactorEnabled === true
          ) {
            requireMfaEnrollment = false;
            hasAuthoritativeMfaPolicy = true;
          }
        }
        if (!isAdoptedTokenStillCurrent()) {
          throw createSessionSupersededError();
        }
        if (hasKnownMustChangePassword) {
          recordTokenSessionPolicy(
            coordinated.accessToken,
            { mustChangePassword },
            { merge: true },
          );
          const mcpCommitRes = commitSessionPolicyToRestoredStore(() => useAppStore.getState(), {
            mustChangePassword,
          });
          if (mcpCommitRes.storagePersistenceError) {
            appLogger.warn(
              "[AuthRepository] Non-fatal persistence error applying mustChangePassword",
              mcpCommitRes.storagePersistenceError,
            );
          }
        }
        if (!hasAuthoritativeMfaPolicy) {
          // Fail closed when neither sessionPolicy, JWT claims, nor /me establish requireMfaEnrollment;
          // pendingPolicyVerificationToken stays armed so RouteGuard holds recovery instead of admitting /hub.
          throw toTransientAuthRefreshError(
            new Error("Adopted cross-tab session lacks authoritative MFA enrollment policy"),
          );
        }
        const verifiedSnapshot = {
          ...(hasKnownMustChangePassword ? { mustChangePassword } : {}),
          requireMfaEnrollment,
        };
        recordTokenSessionPolicy(coordinated.accessToken, verifiedSnapshot, { merge: true });
        const mfaCommitRes = commitSessionPolicyToRestoredStore(
          () => useAppStore.getState(),
          verifiedSnapshot,
        );
        if (mfaCommitRes.storagePersistenceError) {
          appLogger.warn(
            "[AuthRepository] Non-fatal persistence error applying MFA enrollment policy",
            mfaCommitRes.storagePersistenceError,
          );
        }
        if (!mfaCommitRes.skippedUnauthenticated && !mfaCommitRes.memoryCommitted) {
          throw toTransientAuthRefreshError(
            mfaCommitRes.storagePersistenceError instanceof Error
              ? mfaCommitRes.storagePersistenceError
              : new Error("Failed to commit MFA enrollment policy in memory"),
          );
        }
        if (!isAdoptedTokenStillCurrent()) {
          throw createSessionSupersededError();
        }
        clearAdoptedTokenPendingPolicyVerification(coordinated.accessToken);
      }

      const adoptedLogin = new LoginResponse({
        success: true,
        accessToken: coordinated.accessToken,
        mustChangePassword,
        requireMfaEnrollment,
        subscriptionStatus:
          policy !== undefined ? (policy.subscriptionStatus ?? null) : appState.subscriptionStatus,
        gracePhase: policy !== undefined ? (policy.gracePhase ?? null) : appState.gracePhase,
        editionName: policy !== undefined ? (policy.editionName ?? null) : appState.editionName,
        defaultRedirectPath: policy?.defaultRedirectPath ?? appState.defaultRedirectPath ?? "/",
      });
      return Result.ok(adoptedLogin);
    }

    markers.clearTransient();
    const genAtNetworkCommit = getSessionAuthGeneration();
    const isNetworkTokenStillCurrent = (): boolean => {
      if (getSessionAuthGeneration() !== genAtNetworkCommit) return false;
      const activeNow =
        typeof secureTokenService.getAccessToken === "function"
          ? secureTokenService.getAccessToken()
          : null;
      return activeNow === coordinated.accessToken;
    };
    if (!isNetworkTokenStillCurrent()) {
      throw createSessionSupersededError();
    }
    const loginResponse = AuthMapper.loginResponseFromModel(
      coordinated.value,
      appState.principalType ?? "user",
    );
    const networkPolicySnapshot = {
      subscriptionStatus: loginResponse.subscriptionStatus ?? null,
      gracePhase: loginResponse.gracePhase ?? null,
      editionName: loginResponse.editionName ?? null,
      mustChangePassword: loginResponse.mustChangePassword ?? false,
      requireMfaEnrollment: loginResponse.requireMfaEnrollment ?? false,
      defaultRedirectPath: loginResponse.defaultRedirectPath,
    };
    recordTokenSessionPolicy(coordinated.accessToken, networkPolicySnapshot);
    const networkCommitRes = commitSessionPolicyToRestoredStore(
      () => useAppStore.getState(),
      networkPolicySnapshot,
    );
    if (networkCommitRes.storagePersistenceError) {
      appLogger.warn(
        "[AuthRepository] Non-fatal persistence error applying network refresh policy",
        networkCommitRes.storagePersistenceError,
      );
    }
    if (!networkCommitRes.skippedUnauthenticated && !networkCommitRes.memoryCommitted) {
      markAdoptedTokenPendingPolicyVerification(coordinated.accessToken);
      throw toTransientAuthRefreshError(
        networkCommitRes.storagePersistenceError instanceof Error
          ? networkCommitRes.storagePersistenceError
          : new Error("Failed to commit session policy in memory"),
      );
    }
    if (!isNetworkTokenStillCurrent()) {
      throw createSessionSupersededError();
    }
    clearAdoptedTokenPendingPolicyVerification(coordinated.accessToken);
    return Result.ok(loginResponse);
  } catch (error) {
    if (isSupersededAuthFlightError(error)) {
      markers.enqueue("superseded", options?.skipAdapterCleanupMarker);
      return Result.err(error instanceof Error ? error : new Error("Session refresh superseded"));
    }

    const classification = classifyAuthSessionFailure(error);
    recordRefreshFailure(classification, error);

    if (classification.kind === "transient") {
      markers.enqueue("transient", options?.skipAdapterCleanupMarker);
      return Result.err(toTransientAuthRefreshError(error));
    }

    if (classification.kind === "tenant_context_rejected") {
      markers.clear();
      notifyTenantContextRejected();
      return Result.err(error instanceof Error ? error : new Error("Tenant context rejected"));
    }

    markers.clear();
    if (
      adoptedTokenUnderVerification !== null &&
      secureTokenService.getAccessToken() === adoptedTokenUnderVerification
    ) {
      secureTokenService.clearTokens();
    }
    if (!secureTokenService.hasToken()) {
      clearAllLocalStorage();
    }
    return Result.err(error instanceof Error ? error : new Error("Unknown error"));
  }
}
