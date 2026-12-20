/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Auth Repository Implementation
 *
 * Implements IAuthRepository using AuthService.
 * Uses AuthMapper to convert Models → Entities.
 *
 * Clean Architecture:
 * View → ViewModel → Repository → Service → IApiService
 *                       ↓
 *                   Mapper (Model ↔ Entity)
 *
 * Refresh tokens are managed exclusively by httpOnly cookies —
 * the repository never reads, stores, or sends them.
 *
 * Impersonation, external login linking, and OIDC consent form
 * building are delegated to ImpersonationRepository.
 *
 * @module auth/data
 */
import { secureTokenService } from "@core/common/secure-token-service";
import { clearActivePrincipalKey, detectPrincipalDivergence } from "@core/common/active-principal";
import { mapPasswordPolicyDto, type PasswordPolicyModel } from "@core/common/password-policy";
import { authBroadcast } from "@core/common/broadcast-auth";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { LoginRequest, LoginResponse } from "../../domain/entities/Auth";
import { User } from "../../domain/entities/User";
import type {
  PasskeyAuthBeginOptions,
  PasskeyAuthVerifyResult,
  VerifyPasskeyAuthRequestData,
} from "../../domain/types/AuthTypes";
import { AuthMapper } from "../mappers/AuthMapper";
import { appLogger } from "@core/common/logger";
import { LoginRequestModel, type UserProfileJson } from "../models/AuthModel";
import { getBrowserDeviceInfo } from "../utils/browser-device-info";
import { Verify2FARequestModel } from "../models/TwoFactorModels";
import type { IAuthService } from "../../domain/interfaces/IAuthService";
import type {
  IAuthRepository,
  LoginResult,
  Verify2FAOptions,
} from "../../domain/interfaces/IAuthRepository";
import { WorkspaceInfo } from "../../domain/entities/WorkspaceInfo";
import { Result } from "@core/common/types/result";
import {
  clearAllLocalStorage,
  clearSessionOnLoginMount,
  clearNavigationCaches,
} from "../utils/auth-storage-cleanup";
import { ImpersonationRepository } from "./ImpersonationRepository";
import {
  classifyAuthSessionFailure,
  commitSessionPolicyToRestoredStore,
  toTransientAuthRefreshError,
} from "@core/auth/auth-failure-classifier";
import {
  clearAdoptedTokenPendingPolicyVerification,
  coordinateSessionRefresh,
  createSessionSupersededError,
  getLastRefreshOutcome,
  getSessionAuthGeneration,
  isLoginMountPreservingSiblingSession,
  isSupersededAuthFlightError,
  markAdoptedTokenPendingPolicyVerification,
  markLoginMountPreserveSiblingSession,
  recordRefreshFailure,
  recordRefreshSuccess,
  recordTokenSessionPolicy,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";

/**
 * Import from domain layer + re-export for backward compatibility.
 */
import {
  TwoFactorRequiredError,
  WorkspaceSelectionRequiredError,
} from "../../domain/errors/AuthErrors";
export { TwoFactorRequiredError, WorkspaceSelectionRequiredError };

/**
 * Auth Repository
 *
 * Uses AuthService for API calls (SOLID compliant).
 * Delegates impersonation operations to ImpersonationRepository.
 */
function readAdoptedJwtBooleanClaim(token: string, keys: readonly string[]): boolean | undefined {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return undefined;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const json =
      typeof atob === "function" ? atob(padded) : Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(json) as Record<string, unknown>;
    for (const key of keys) {
      const value = parsed?.[key];
      if (typeof value === "boolean") return value;
      if (value === "true") return true;
      if (value === "false") return false;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

const PRINCIPAL_POLICY_TIMEOUT_MS = 15_000;

function parseAuthoritativePrincipalProfile(
  raw: unknown,
): (UserProfileJson & { requireMfaEnrollment?: boolean }) | null {
  let candidate: unknown = raw;
  if (typeof candidate === "string") {
    try {
      candidate = JSON.parse(candidate) as unknown;
    } catch {
      return null;
    }
  }
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return null;
  }
  return candidate as UserProfileJson & { requireMfaEnrollment?: boolean };
}

export class AuthRepository implements IAuthRepository {
  private readonly impersonation: ImpersonationRepository;
  private nonDestructiveRefreshCleanupQueue: Array<{
    authGen: number;
    kind: "superseded" | "transient";
    expiryTimer?: ReturnType<typeof setTimeout>;
  }> = [];

  private clearQueuedCleanupEntries(
    predicate: (entry: {
      authGen: number;
      kind: "superseded" | "transient";
      expiryTimer?: ReturnType<typeof setTimeout>;
    }) => boolean,
  ): void {
    const kept: Array<{
      authGen: number;
      kind: "superseded" | "transient";
      expiryTimer?: ReturnType<typeof setTimeout>;
    }> = [];
    for (const entry of this.nonDestructiveRefreshCleanupQueue) {
      if (predicate(entry)) {
        kept.push(entry);
      } else if (entry.expiryTimer !== undefined) {
        clearTimeout(entry.expiryTimer);
      }
    }
    this.nonDestructiveRefreshCleanupQueue = kept;
  }

  private clearAllCleanupMarkers(): void {
    this.clearQueuedCleanupEntries(() => false);
  }

  private enqueueNonDestructiveCleanup(
    kind: "superseded" | "transient",
    skipAdapterCleanupMarker?: boolean,
  ): void {
    if (skipAdapterCleanupMarker) return;
    const authGen = getSessionAuthGeneration();
    this.clearQueuedCleanupEntries((entry) => entry.authGen === authGen);
    const entry: {
      authGen: number;
      kind: "superseded" | "transient";
      expiryTimer?: ReturnType<typeof setTimeout>;
    } = { authGen, kind };
    // Expire unconsumed adapter markers at the next macrotask turn so direct callers inspecting
    // Result.err without calling clearTokens() never strand a suppression marker.
    const timer = setTimeout(() => {
      const idx = this.nonDestructiveRefreshCleanupQueue.indexOf(entry);
      if (idx !== -1) {
        this.nonDestructiveRefreshCleanupQueue.splice(idx, 1);
      }
    }, 0);
    (timer as { unref?: () => void }).unref?.();
    entry.expiryTimer = timer;
    this.nonDestructiveRefreshCleanupQueue.push(entry);
  }

  private clearTransientCleanupMarkers(): void {
    const authGen = getSessionAuthGeneration();
    this.clearQueuedCleanupEntries(
      (entry) => entry.authGen === authGen && entry.kind === "superseded",
    );
  }

  constructor(private readonly service: IAuthService) {
    this.impersonation = new ImpersonationRepository(service);
  }

  async login(credentials: LoginRequest): Promise<LoginResult> {
    const requestModel = new LoginRequestModel(
      credentials.identifier,
      credentials.password,
      credentials.tenantId,
      credentials.deviceInfo ?? getBrowserDeviceInfo(),
      credentials.isPlatformAdmin,
      credentials.staySignedIn,
      credentials.breakGlass,
    );

    const responseModel = await this.service.login(requestModel);

    appLogger.auth("Login response received");

    if (responseModel.requires2FA) {
      appLogger.auth("2FA verification required");
      throw new TwoFactorRequiredError(
        responseModel.twoFactorPendingToken ?? null,
        Boolean(responseModel.staySignedIn ?? credentials.staySignedIn),
      );
    }

    if (responseModel.requiresWorkspaceSelection && responseModel.availableWorkspaces) {
      appLogger.auth(
        `Workspace selection required — ${responseModel.availableWorkspaces.length} workspaces`,
      );
      throw new WorkspaceSelectionRequiredError(
        responseModel.availableWorkspaces.map((w) => ({
          tenantId: w.tenantId,
          tenantCode: w.tenantCode,
          tenantName: w.tenantName,
          logoUrl: w.logoUrl,
          isPlatformAdmin: w.isPlatformAdmin,
          isActivated: w.isActivated,
          isDisabled: w.isDisabled ?? false,
          disabledReason: w.disabledReason ?? null,
          isPasswordVerified: w.isPasswordVerified,
          isLocked: w.isLocked ?? false,
          lockedUntil: w.lockedUntil ?? null,
        })),
      );
    }

    if (responseModel.accessToken) {
      this.clearAllCleanupMarkers();
      authBroadcast.rotateSessionInstanceId?.();
      recordRefreshSuccess();
      secureTokenService.setAccessToken(responseModel.accessToken);

      let user: User;
      const mappedUser = AuthMapper.userFromUnknown(responseModel.userProfile);
      if (mappedUser) {
        user = mappedUser;
      } else {
        user = await this.getCurrentPrincipal();
      }

      return {
        user,
        mustChangePassword: responseModel.mustChangePassword ?? false,
        requireMfaEnrollment: responseModel.requireMfaEnrollment ?? false,
        subscriptionStatus: responseModel.subscriptionStatus ?? null,
        gracePhase: responseModel.gracePhase ?? null,
        editionName: responseModel.editionName ?? null,
        defaultRedirectPath: responseModel.defaultRedirectPath ?? "/",
      };
    }
    throw new Error("Login failed: No access token received.");
  }

  /**
   * Verify 2FA code during login (supports both password-based and passwordless pending-token flows,
   * including post-MFA cross-origin handoff bridging back to verified custom domains).
   */
  async verify2FA(
    identifier: string,
    password: string | null,
    code: string,
    tenantId?: string,
    twoFactorPendingToken?: string | null,
    staySignedIn: boolean = false,
    options?: Verify2FAOptions,
  ): Promise<LoginResult> {
    const requestModel = new Verify2FARequestModel(
      identifier,
      twoFactorPendingToken ? null : password,
      code,
      tenantId,
      twoFactorPendingToken ?? null,
      staySignedIn,
      options?.returnOrigin ?? null,
      options?.returnPath ?? null,
      options?.principalType ?? "admin",
    );
    const responseModel = await this.service.verify2FA(requestModel);

    appLogger.auth("2FA verification successful");

    if (responseModel.handoffCode && responseModel.handoffState && responseModel.returnOrigin) {
      return {
        user: AuthMapper.userFromUnknown(responseModel.userProfile) ?? (null as unknown as User),
        mustChangePassword: responseModel.mustChangePassword ?? false,
        requireMfaEnrollment: responseModel.requireMfaEnrollment ?? false,
        subscriptionStatus: responseModel.subscriptionStatus ?? null,
        gracePhase: responseModel.gracePhase ?? null,
        editionName: responseModel.editionName ?? null,
        defaultRedirectPath: responseModel.returnPath ?? responseModel.defaultRedirectPath ?? "/",
        handoff: {
          code: responseModel.handoffCode,
          state: responseModel.handoffState,
          returnOrigin: responseModel.returnOrigin,
          returnPath: responseModel.returnPath ?? null,
        },
      };
    }

    if (responseModel.accessToken) {
      this.clearAllCleanupMarkers();
      authBroadcast.rotateSessionInstanceId?.();
      recordRefreshSuccess();
      secureTokenService.setAccessToken(responseModel.accessToken);

      let user: User;
      const mappedUser = AuthMapper.userFromUnknown(responseModel.userProfile);
      if (mappedUser) {
        user = mappedUser;
      } else {
        user = await this.getCurrentPrincipal();
      }

      return {
        user,
        mustChangePassword: responseModel.mustChangePassword ?? false,
        requireMfaEnrollment: responseModel.requireMfaEnrollment ?? false,
        subscriptionStatus: responseModel.subscriptionStatus ?? null,
        gracePhase: responseModel.gracePhase ?? null,
        editionName: responseModel.editionName ?? null,
        defaultRedirectPath: responseModel.defaultRedirectPath ?? "/",
      };
    }
    throw new Error("2FA verification failed: No access token received.");
  }

  async logout(logoutScope: "app" | "central" = "app"): Promise<void> {
    authBroadcast.syncInstanceIdFromOriginIfCompatible?.();
    const logoutStartGeneration = getSessionAuthGeneration();
    const originInstanceAtStart = authBroadcast.readOriginSessionInstanceId?.() ?? null;
    const activeSessionInstanceId = authBroadcast.getSessionInstanceId?.() ?? null;
    if (
      logoutScope === "app" &&
      originInstanceAtStart !== null &&
      activeSessionInstanceId !== null &&
      originInstanceAtStart !== activeSessionInstanceId
    ) {
      // Another same-origin tab already replaced the browser's shared cookie slot; do not revoke it upstream.
      return;
    }
    const appState = useAppStore.getState();
    const scope = {
      origin: typeof window !== "undefined" ? window.location.origin : undefined,
      tenantId: appState.user?.tenantId ?? null,
      tenantCode: appState.tenantCode ?? null,
      principalId: appState.user?.id ? String(appState.user.id) : null,
      principalType: appState.principalType,
      sessionInstanceId: authBroadcast.getSessionInstanceId?.() ?? null,
      logoutScope,
    };
    try {
      if (appState.principalType === "customer_account")
        await this.service.logout(logoutScope, "customer_account");
      else await this.service.logout(logoutScope);
    } catch (error) {
      appLogger.warn("Logout API call failed, clearing tokens locally:", error);
    } finally {
      const originInstanceNow = authBroadcast.readOriginSessionInstanceId?.() ?? null;
      const supersededByOriginInstance =
        originInstanceNow !== null &&
        originInstanceNow !== scope.sessionInstanceId &&
        originInstanceNow !== originInstanceAtStart;
      // Do not clear tokens/storage or broadcast logout if timeout recovery or a successor login already moved on.
      if (getSessionAuthGeneration() === logoutStartGeneration && !supersededByOriginInstance) {
        this.clearAllCleanupMarkers();
        resetSessionRefreshCoordinator();
        clearActivePrincipalKey();
        clearAllLocalStorage();
        authBroadcast.broadcastLogout(scope);
        authBroadcast.setSessionInstanceId?.(null);
      }
    }
  }

  async getCurrentPrincipal(): Promise<User> {
    try {
      const response = await this.service.getCurrentPrincipal<UserProfileJson | string>();
      return AuthMapper.userFromJson(response);
    } catch (error) {
      appLogger.error("Failed to get current user:", error);
      throw error;
    }
  }

  hasToken(): boolean {
    return secureTokenService.hasToken();
  }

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
  async refreshToken(options?: {
    skipAdapterCleanupMarker?: boolean;
  }): Promise<Result<LoginResponse, Error>> {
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
              ? await this.service.refreshToken(signal, "customer_account")
              : await this.service.refreshToken(signal);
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
        this.clearTransientCleanupMarkers();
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
          if (typeof this.service.getCurrentPrincipal === "function") {
            if (!isAdoptedTokenStillCurrent()) {
              throw createSessionSupersededError();
            }
            adoptedTokenUnderVerification = coordinated.accessToken;
            const policyController =
              typeof AbortController !== "undefined" ? new AbortController() : null;
            let policyTimer: ReturnType<typeof setTimeout> | null = null;
            let rawAuthoritativeProfile: UserProfileJson | string | undefined;
            try {
              const policyFetchPromise = this.service.getCurrentPrincipal<UserProfileJson | string>(
                {
                  skipAuthRefresh: true,
                  accessToken: coordinated.accessToken,
                  signal: policyController?.signal,
                },
              );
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
            const authoritativeProfile =
              parseAuthoritativePrincipalProfile(rawAuthoritativeProfile);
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
            policy !== undefined
              ? (policy.subscriptionStatus ?? null)
              : appState.subscriptionStatus,
          gracePhase: policy !== undefined ? (policy.gracePhase ?? null) : appState.gracePhase,
          editionName: policy !== undefined ? (policy.editionName ?? null) : appState.editionName,
          defaultRedirectPath: policy?.defaultRedirectPath ?? appState.defaultRedirectPath ?? "/",
        });
        return Result.ok(adoptedLogin);
      }

      this.clearTransientCleanupMarkers();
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
      const loginResponse = AuthMapper.loginResponseFromModel(coordinated.value);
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
        this.enqueueNonDestructiveCleanup("superseded", options?.skipAdapterCleanupMarker);
        return Result.err(error instanceof Error ? error : new Error("Session refresh superseded"));
      }

      const classification = classifyAuthSessionFailure(error);
      recordRefreshFailure(classification, error);

      if (classification.kind === "transient") {
        this.enqueueNonDestructiveCleanup("transient", options?.skipAdapterCleanupMarker);
        return Result.err(toTransientAuthRefreshError(error));
      }

      this.clearAllCleanupMarkers();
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

  isAuthenticated(): boolean {
    return secureTokenService.hasToken();
  }

  async discoverWorkspaces(email: string): Promise<{
    workspaces: WorkspaceInfo[];
    hasPlatformAccess: boolean;
  }> {
    const data = await this.service.discoverWorkspaces(email);
    return {
      hasPlatformAccess: data.hasPlatformAccess ?? false,
      workspaces: (data.workspaces ?? []).map(
        (workspace) =>
          new WorkspaceInfo({
            tenantCode: workspace.tenantCode,
            tenantName: workspace.tenantName,
            logoUrl: workspace.logoUrl,
            isPlatformAdmin: workspace.isPlatformAdmin,
            isActivated: workspace.isActivated,
            loginUrl: workspace.isPlatformAdmin
              ? "/login"
              : `/login?_tenant=${encodeURIComponent(workspace.tenantCode)}`,
          }),
      ),
    };
  }

  clearTokens(options?: { force?: boolean }): void {
    const currentAuthGen = getSessionAuthGeneration();
    this.clearQueuedCleanupEntries((entry) => entry.authGen === currentAuthGen);
    if (
      !options?.force &&
      this.nonDestructiveRefreshCleanupQueue.length > 0 &&
      (this.nonDestructiveRefreshCleanupQueue[0]?.kind === "superseded" ||
        getLastRefreshOutcome()?.kind !== "terminal_revoked")
    ) {
      // Adapter fallback runs per failed refreshToken() call; suppress only matched superseded/transient calls
      // within the immediate microtask turn without blocking explicit clearTokens({ force: true }) or later turns.
      const consumed = this.nonDestructiveRefreshCleanupQueue.shift();
      if (consumed?.expiryTimer !== undefined) {
        clearTimeout(consumed.expiryTimer);
      }
      return;
    }
    this.clearAllCleanupMarkers();
    clearAllLocalStorage();
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
    }
  }

  // ── Impersonation (delegated) ──────────────────────────────────────────
  async impersonate(adminId: string): Promise<void> {
    return this.impersonation.impersonate(adminId);
  }

  async stopImpersonation(): Promise<void> {
    return this.impersonation.stopImpersonation();
  }

  buildOidcConsentForm(
    searchParams: URLSearchParams,
    decision: "approve" | "deny" = "approve",
  ): { action: string; params: Record<string, string> } {
    return this.impersonation.buildOidcConsentForm(searchParams, decision);
  }

  buildOidcAuthorizeUrl(searchParams: URLSearchParams): string {
    return this.impersonation.buildOidcAuthorizeUrl(searchParams);
  }

  buildOidcLogoutUrl(searchParams: URLSearchParams): string {
    return this.impersonation.buildOidcLogoutUrl(searchParams);
  }

  // ── Passkey / WebAuthn authentication (delegated) ─────────────────────────
  async beginPasskeyAuth(
    identifier?: string,
    tenantId?: string | null,
  ): Promise<PasskeyAuthBeginOptions> {
    return this.service.beginPasskeyAuth(identifier, tenantId);
  }

  /**
   * Verify WebAuthn assertion — delegates assertion payload to AuthService to get JWT tokens.
   *
   * @param data Assertion payload containing raw/credential IDs, clientDataJSON, authenticatorData, signature, userHandle, challengeToken, clientExtensionResults, and optional tenantId.
   * @returns A promise resolving to the access/refresh tokens and auth flags.
   * @security
   * - Communicates via secure public endpoint, with CORS whitelisting on API gateway.
   * - Bound session parameters are protected by backend replay checks and CSRF double-submit cookies.
   */
  async verifyPasskeyAuth(data: VerifyPasskeyAuthRequestData): Promise<PasskeyAuthVerifyResult> {
    return this.service.verifyPasskeyAuth(data);
  }

  // ── Phone OTP (delegated) ─────────────────────────────────────────────────
  async requestPhoneOtp(
    identifier: string,
    tenantId?: string | null,
  ): Promise<{ sent: boolean; retryAfterSeconds: number }> {
    return this.service.requestPhoneOtp(identifier, tenantId);
  }

  async verifyPhoneOtp(
    identifier: string,
    code: string,
    tenantId?: string | null,
    staySignedIn: boolean = false,
    isPlatformAdmin: boolean = false,
  ): Promise<import("../../domain/types/AuthTypes").LoginResponseModel> {
    const raw = await this.service.verifyPhoneOtp(
      identifier,
      code,
      tenantId,
      staySignedIn,
      isPlatformAdmin,
    );
    return {
      accessToken: raw.accessToken ?? "",
      refreshToken: raw.refreshToken ?? "",
      expiresAt: raw.expiresAt ?? "",
      success: !raw.requiresWorkspaceSelection && !raw.requires2FA,
      requires2FA: Boolean(raw.requires2FA),
      twoFactorPendingToken: raw.twoFactorPendingToken ?? null,
      staySignedIn: Boolean(raw.staySignedIn),
      requiresWorkspaceSelection: raw.requiresWorkspaceSelection ?? false,
      availableWorkspaces:
        (raw.availableWorkspaces as import("../../domain/types/AuthTypes").LoginResponseModel["availableWorkspaces"]) ??
        null,
      mustChangePassword: raw.mustChangePassword ?? false,
      requireMfaEnrollment: raw.requireMfaEnrollment ?? false,
      subscriptionStatus: raw.subscriptionStatus ?? null,
      gracePhase: raw.gracePhase ?? null,
      editionName: raw.editionName ?? null,
      userProfile: null,
      isSuccessful: !raw.requiresWorkspaceSelection && !raw.requires2FA && Boolean(raw.accessToken),
      defaultRedirectPath: raw.defaultRedirectPath ?? "/",
      toJson: () => raw as import("../../domain/types/AuthTypes").LoginResponseJson,
    };
  }

  // ── QR Cross-Device Sign-In (delegated) ───────────────────────────────────
  async beginQrSignIn(tenantId?: string | null): Promise<{
    sessionId: string;
    sessionToken?: string;
    qrData: string;
    expiresAt: string;
  }> {
    return this.service.beginQrSignIn(tenantId);
  }

  async checkQrSignIn(sessionId: string): Promise<{
    status: "pending" | "scanned" | "approved" | "rejected" | "expired" | "consumed";
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: string;
    approverName?: string | null;
    defaultRedirectPath?: string | null;
    subscriptionStatus?: string | null;
    gracePhase?: string | null;
    editionName?: string | null;
    mustChangePassword?: boolean;
  }> {
    return this.service.checkQrSignIn(sessionId);
  }

  async approveQrSignIn(sessionToken: string, deviceInfo?: string): Promise<void> {
    return this.service.approveQrSignIn(sessionToken, deviceInfo);
  }

  async rejectQrSignIn(sessionToken: string): Promise<void> {
    return this.service.rejectQrSignIn(sessionToken);
  }

  // ── Magic Link ───────────────────────────────────────────────────────────
  async getPasswordPolicy(params?: {
    tenantId?: string | null;
    tenantCode?: string | null;
    isPublic?: boolean;
  }): Promise<PasswordPolicyModel> {
    const dto = await this.service.getPasswordPolicy(params);
    return mapPasswordPolicyDto(dto);
  }

  async requestMagicLink(email: string, tenantId?: string): Promise<{ sent: boolean }> {
    return this.service.requestMagicLink(email, tenantId);
  }

  async verifyMagicLink(
    token: string,
    tenantId?: string,
    staySignedIn: boolean = false,
    isPlatformAdmin: boolean = false,
  ) {
    const responseModel = await this.service.verifyMagicLink(
      token,
      tenantId,
      getBrowserDeviceInfo(),
      staySignedIn,
      isPlatformAdmin,
    );

    // Hybrid MFA challenge: passwordless 2FA pending token — no access token issued yet
    if (responseModel.requires2FA && responseModel.twoFactorPendingToken) {
      return {
        requires2FA: true,
        twoFactorPendingToken: responseModel.twoFactorPendingToken,
        staySignedIn: responseModel.staySignedIn ?? staySignedIn,
        requiresWorkspaceSelection: false,
        availableWorkspaces: null,
        mustChangePassword: false,
        subscriptionStatus: null as string | null,
        gracePhase: null as string | null,
        editionName: null as string | null,
        defaultRedirectPath: "/",
      };
    }

    // Multi-workspace: no token issued yet — return workspace list for picker
    if (responseModel.requiresWorkspaceSelection && responseModel.availableWorkspaces) {
      return {
        requires2FA: false,
        twoFactorPendingToken: null as string | null,
        staySignedIn: false,
        requiresWorkspaceSelection: true,
        availableWorkspaces: responseModel.availableWorkspaces ?? null,
        mustChangePassword: false,
        subscriptionStatus: null as string | null,
        gracePhase: null as string | null,
        editionName: null as string | null,
        defaultRedirectPath: "/hub",
      };
    }

    if (responseModel.accessToken) {
      this.clearAllCleanupMarkers();
      authBroadcast.rotateSessionInstanceId?.();
      recordRefreshSuccess();
      secureTokenService.setAccessToken(responseModel.accessToken);

      let user: User;
      const mappedUser = AuthMapper.userFromUnknown(responseModel.userProfile);
      if (mappedUser) {
        user = mappedUser;
      } else {
        user = await this.getCurrentPrincipal();
      }

      return {
        user,
        requires2FA: false,
        twoFactorPendingToken: null as string | null,
        staySignedIn: false,
        requiresWorkspaceSelection: false,
        availableWorkspaces: null,
        mustChangePassword: responseModel.mustChangePassword ?? false,
        requireMfaEnrollment: responseModel.requireMfaEnrollment ?? false,
        subscriptionStatus: responseModel.subscriptionStatus ?? null,
        gracePhase: responseModel.gracePhase ?? null,
        editionName: responseModel.editionName ?? null,
        defaultRedirectPath: responseModel.defaultRedirectPath ?? "/",
      };
    }

    throw new Error("Magic link verification failed: no access token in response.");
  }

  clearSessionOnLoginMount(): void {
    const preserveFromGuard = isLoginMountPreservingSiblingSession();
    const originInstanceId = authBroadcast.readOriginSessionInstanceId?.() ?? null;
    const activeInstanceId = authBroadcast.getSessionInstanceId?.() ?? null;
    const siblingOwnsOriginInstance = Boolean(
      activeInstanceId !== null &&
      originInstanceId !== null &&
      activeInstanceId !== originInstanceId,
    );
    const { diverged, persistedKey } = detectPrincipalDivergence({
      storeUser: useAppStore.getState().user,
      storePrincipalType: useAppStore.getState().principalType,
    });
    const siblingOwnsPersistedStore = Boolean(diverged && persistedKey !== null);

    this.clearAllCleanupMarkers();
    resetSessionRefreshCoordinator();

    if (preserveFromGuard || siblingOwnsOriginInstance || siblingOwnsPersistedStore) {
      // Re-arm the guard if RouteGuard set it so React StrictMode double-mounts stay non-destructive
      // until a fresh authentication (recordRefreshSuccess) or route change clears it.
      if (preserveFromGuard) {
        markLoginMountPreserveSiblingSession();
      }
      // A sibling tab owns the origin session or persisted principal: clear ONLY tab-local
      // memory/session artifacts and preserve shared localStorage["scr_auth_session_instance"] and ["app-storage"].
      secureTokenService.clearTokens();
      clearNavigationCaches();
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
        sessionStorage.removeItem(STORAGE_KEYS.admin_backup_token);
        sessionStorage.removeItem(STORAGE_KEYS.tenant_context);
        sessionStorage.removeItem("scr_tenant_breadcrumbs");
      }
      return;
    }

    authBroadcast.setSessionInstanceId?.(null);
    clearSessionOnLoginMount();
  }

  clearNavigationCaches(): void {
    clearNavigationCaches();
  }
}
