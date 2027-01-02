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
import {
  clearActivePrincipalKey,
  detectPrincipalDivergence,
  hasSiblingPendingTransition,
  isSiblingWorkspaceRecoveryPending,
} from "@core/common/active-principal";
import { broadcastTenantContext } from "@core/services/api-factory";
import { mapPasswordPolicyDto, type PasswordPolicyModel } from "@core/common/password-policy";
import { authBroadcast } from "@core/common/broadcast-auth";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { LoginRequest, LoginResponse } from "../../domain/entities/Auth";
import { SessionPrincipal } from "../../domain/entities/SessionPrincipal";
import type {
  PasskeyAuthBeginOptions,
  PasskeyAuthVerifyResult,
  VerifyPasskeyAuthRequestData,
} from "../../domain/types/AuthTypes";
import { AuthMapper } from "../mappers/AuthMapper";
import { appLogger } from "@core/common/logger";
import {
  LoginRequestModel,
  type CustomerAccountProfileJson,
  type UserProfileJson,
} from "../models/AuthModel";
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
  createSessionSupersededError,
  getSessionAuthGeneration,
  getSignInGeneration,
  isLoginMountPreservingSiblingSession,
  markLoginMountPreserveSiblingSession,
  recordRefreshSuccess,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";
import {
  TwoFactorRequiredError,
  WorkspaceSelectionRequiredError,
} from "../../domain/errors/AuthErrors";
import { RefreshCleanupMarkers } from "./RefreshCleanupMarkers";
import { refreshAuthSession } from "./refreshAuthSession";
export { TwoFactorRequiredError, WorkspaceSelectionRequiredError };

export class AuthRepository implements IAuthRepository {
  private readonly impersonation: ImpersonationRepository;
  private readonly refreshMarkers = new RefreshCleanupMarkers();
  constructor(private readonly service: IAuthService) {
    this.impersonation = new ImpersonationRepository(service);
  }

  private async verifyIssuedSession(
    accessToken: string,
    principalType: "user" | "customer_account",
    inlineProfile: unknown,
    generation: number,
  ): Promise<SessionPrincipal> {
    const inline = principalType === "user" ? AuthMapper.userFromUnknown(inlineProfile) : null;
    const principal = inline ?? (await this.getCurrentPrincipal(principalType, accessToken));
    if (generation !== getSignInGeneration()) throw createSessionSupersededError();
    if (!secureTokenService.setAccessToken(accessToken)) throw new Error("invalid_principal_token");
    this.refreshMarkers.clear();
    authBroadcast.rotateSessionInstanceId?.();
    recordRefreshSuccess();
    return principal;
  }

  async login(credentials: LoginRequest): Promise<LoginResult> {
    const requestModel = new LoginRequestModel(
      credentials.identifier,
      credentials.password,
      credentials.tenantId,
      credentials.deviceInfo ?? getBrowserDeviceInfo(),
      credentials.isPlatformUser,
      credentials.staySignedIn,
      credentials.breakGlass,
    );

    const generation = getSignInGeneration();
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
          isPlatformUser: w.isPlatformUser,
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
      const user = await this.verifyIssuedSession(
        responseModel.accessToken,
        "user",
        responseModel.userProfile,
        generation,
      );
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
      options?.principalType ?? "user",
    );
    const generation = getSignInGeneration();
    const responseModel = await this.service.verify2FA(requestModel);
    const isCustomer = requestModel.principalType === "customer_account";

    appLogger.auth("2FA verification successful");

    if (responseModel.handoffCode && responseModel.handoffState && responseModel.returnOrigin) {
      return {
        user:
          (isCustomer ? null : AuthMapper.userFromUnknown(responseModel.userProfile)) ??
          (null as unknown as SessionPrincipal),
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
      const user = await this.verifyIssuedSession(
        responseModel.accessToken,
        requestModel.principalType,
        responseModel.userProfile,
        generation,
      );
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
        this.refreshMarkers.clear();
        resetSessionRefreshCoordinator();
        clearActivePrincipalKey();
        clearAllLocalStorage();
        authBroadcast.broadcastLogout(scope);
        authBroadcast.setSessionInstanceId?.(null);
      }
    }
  }

  async getCurrentPrincipal(
    principalType: "user" | "customer_account" = useAppStore.getState().principalType ?? "user",
    accessToken?: string,
  ): Promise<SessionPrincipal> {
    try {
      if (principalType === "customer_account") {
        const profile = await this.service.getCurrentPrincipal<CustomerAccountProfileJson | string>(
          {
            principalType,
            ...(accessToken !== undefined ? { skipAuthRefresh: true, accessToken } : {}),
          },
        );
        return AuthMapper.customerAccountFromJson(profile);
      }
      if (principalType !== "user") throw new Error("invalid_principal_type");
      const response =
        accessToken === undefined
          ? await this.service.getCurrentPrincipal<UserProfileJson | string>()
          : await this.service.getCurrentPrincipal<UserProfileJson | string>({
              principalType,
              skipAuthRefresh: true,
              accessToken,
            });
      return AuthMapper.userFromJson(response);
    } catch (error) {
      appLogger.error("Failed to get current user:", error);
      throw error;
    }
  }

  hasToken(): boolean {
    return secureTokenService.hasToken();
  }

  refreshToken(options?: {
    skipAdapterCleanupMarker?: boolean;
  }): Promise<Result<LoginResponse, Error>> {
    return refreshAuthSession(this.service, this.refreshMarkers, options);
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
            isPlatformUser: workspace.isPlatformUser,
            isActivated: workspace.isActivated,
            loginUrl: workspace.isPlatformUser
              ? "/login"
              : `/login?_tenant=${encodeURIComponent(workspace.tenantCode)}`,
          }),
      ),
    };
  }

  clearTokens(options?: { force?: boolean }): void {
    if (this.refreshMarkers.consume(options?.force)) return;
    clearAllLocalStorage();
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
    }
  }

  // ── Impersonation (delegated) ──────────────────────────────────────────
  async impersonate(userId: string): Promise<void> {
    return this.impersonation.impersonate(userId);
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
    isPlatformUser: boolean = false,
  ): Promise<import("../../domain/types/AuthTypes").LoginResponseModel> {
    const raw = await this.service.verifyPhoneOtp(
      identifier,
      code,
      tenantId,
      staySignedIn,
      isPlatformUser,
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
    principalType?: "user" | "customer_account";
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
    isPlatformUser: boolean = false,
  ) {
    const generation = getSignInGeneration();
    const responseModel = await this.service.verifyMagicLink(
      token,
      tenantId,
      getBrowserDeviceInfo(),
      staySignedIn,
      isPlatformUser,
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
      const user = await this.verifyIssuedSession(
        responseModel.accessToken,
        "user",
        responseModel.userProfile,
        generation,
      );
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

    this.refreshMarkers.clear();
    resetSessionRefreshCoordinator();

    if (
      preserveFromGuard ||
      siblingOwnsOriginInstance ||
      siblingOwnsPersistedStore ||
      isSiblingWorkspaceRecoveryPending() ||
      hasSiblingPendingTransition()
    ) {
      // Re-arm the guard if RouteGuard set it so React StrictMode double-mounts stay non-destructive
      // until a fresh authentication (recordRefreshSuccess) or route change clears it.
      if (preserveFromGuard) {
        markLoginMountPreserveSiblingSession();
      }
      // A sibling tab owns the origin session or persisted principal: clear ONLY tab-local
      // memory/session artifacts and preserve shared localStorage["scr_auth_session_instance"] and ["app-storage"].
      secureTokenService.clearTokens();
      clearNavigationCaches();
      broadcastTenantContext(null);
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
        sessionStorage.removeItem(STORAGE_KEYS.user_backup_token);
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
