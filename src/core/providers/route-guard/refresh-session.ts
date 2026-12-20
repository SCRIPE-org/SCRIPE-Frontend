import { useAppStore } from "@core/store/useAppStore";
import { secureTokenService } from "@core/common/secure-token-service";
import { getActivePrincipalKey, syncActivePrincipalKey } from "@core/common/active-principal";
import { appLogger } from "@core/common/logger";
import {
  classifyAuthSessionFailure,
  commitSessionPolicyToRestoredStore,
  toTransientAuthRefreshError,
} from "@core/auth/auth-failure-classifier";
import {
  clearAdoptedTokenPendingPolicyVerification,
  getRecordedTokenSessionPolicy,
  getSessionAuthGeneration,
  hasPendingAdoptedPolicyVerification,
  isSupersededAuthFlightError,
  markAdoptedTokenPendingPolicyVerification,
  recordTokenSessionPolicy,
} from "@core/auth/session-refresh-coordinator";
import type { GuardControls, GuardTarget, GuardServices } from "./use-guard-session";
import { forceLogout, buildLoginRedirectUrl } from "./session-exit";
import { emptyRetry, registerSupersededAttempt } from "./session-retry";
export async function refreshGuardSession(
  controls: GuardControls,
  latestTargetRef: React.RefObject<GuardTarget>,
  sessionRecoveryScopeKey: string,
  {
    router: navRouter,
    queryClient: qClient,
    authRepository: authRepo,
    setAuth: commitAuth,
  }: GuardServices,
) {
  const {
    hasRedirectedRef,
    isRefreshingRef,
    isMountedRef,
    supersededRetryRef,
    setTransientSessionFailure,
    setCheckTrigger,
    setFailedAuthPageRefreshKey,
    setPendingPrincipalVerification,
  } = controls;

  if (isRefreshingRef.current) return;
  isRefreshingRef.current = true;
  const initiatedSessionScopeKey = sessionRecoveryScopeKey;
  const initiatedAuthGeneration = getSessionAuthGeneration();
  const hasSessionChanged = (): boolean =>
    latestTargetRef.current.sessionRecoveryScopeKey !== initiatedSessionScopeKey ||
    getSessionAuthGeneration() !== initiatedAuthGeneration;
  appLogger.debug("[RouteGuard] No token, store=authenticated → silent refresh");

  let failureError: unknown = null;
  let ownRefreshSucceeded = false;
  let effectiveFailureScopeKey = initiatedSessionScopeKey;
  let principalRequestToken: string | null = null;
  const hasPrincipalTokenChanged = (): boolean =>
    Boolean(
      principalRequestToken &&
      typeof secureTokenService.getAccessToken === "function" &&
      secureTokenService.getAccessToken() !== principalRequestToken,
    );
  try {
    const result = await authRepo.refreshToken({ skipAdapterCleanupMarker: true });
    if (!isMountedRef.current || hasSessionChanged()) {
      isRefreshingRef.current = false;
      if (isMountedRef.current && hasSessionChanged()) {
        setCheckTrigger((prev) => prev + 1);
      }
      return;
    }
    if (result.kind === "ok") {
      const verifiedAccessToken = result.value?.accessToken;
      if (verifiedAccessToken) {
        clearAdoptedTokenPendingPolicyVerification(verifiedAccessToken);
      }
      const activeTokenAfterRefresh =
        typeof secureTokenService.getAccessToken === "function"
          ? secureTokenService.getAccessToken()
          : undefined;
      if (
        (verifiedAccessToken &&
          activeTokenAfterRefresh &&
          activeTokenAfterRefresh !== verifiedAccessToken) ||
        hasPendingAdoptedPolicyVerification(activeTokenAfterRefresh)
      ) {
        // A newer policy-pending token superseded the one just verified; keep its gate intact
        // and re-run verification before applying older flags or admitting routes.
        isRefreshingRef.current = false;
        setCheckTrigger((prev) => prev + 1);
        return;
      }
      ownRefreshSucceeded = true;
      appLogger.debug("[RouteGuard] Silent refresh succeeded");
      const refreshData = result.value;
      const refreshPolicy = {
        subscriptionStatus: refreshData.subscriptionStatus ?? null,
        gracePhase: refreshData.gracePhase ?? null,
        editionName: refreshData.editionName ?? null,
        mustChangePassword: refreshData.mustChangePassword ?? false,
        requireMfaEnrollment: refreshData.requireMfaEnrollment ?? false,
        defaultRedirectPath: refreshData.defaultRedirectPath,
      };
      if (verifiedAccessToken) {
        recordTokenSessionPolicy(verifiedAccessToken, refreshPolicy);
      }
      // Apply immediately only when store already holds a restored principal (avoids writing user:null
      // over shared app-storage before getCurrentPrincipal settles); otherwise apply atomically with commitAuth.
      const storeBeforePrincipal = useAppStore.getState();
      if (storeBeforePrincipal.isAuthenticated && storeBeforePrincipal.user) {
        const prePrincipalCommit = commitSessionPolicyToRestoredStore(
          () => useAppStore.getState(),
          refreshPolicy,
        );
        if (prePrincipalCommit.storagePersistenceError) {
          appLogger.warn(
            "[RouteGuard] Non-fatal persistence error applying refresh policy",
            prePrincipalCommit.storagePersistenceError,
          );
        }
      }

      principalRequestToken =
        activeTokenAfterRefresh ??
        verifiedAccessToken ??
        (typeof secureTokenService.getAccessToken === "function"
          ? secureTokenService.getAccessToken()
          : null);
      const user = await authRepo.getCurrentPrincipal();
      if (!isMountedRef.current || hasSessionChanged() || hasPrincipalTokenChanged()) {
        isRefreshingRef.current = false;
        if (isMountedRef.current && (hasSessionChanged() || hasPrincipalTokenChanged())) {
          setCheckTrigger((prev) => prev + 1);
        }
        return;
      }
      if (user && user.id) {
        const activeTokenAtPrincipal =
          typeof secureTokenService.getAccessToken === "function"
            ? secureTokenService.getAccessToken()
            : undefined;
        if (hasPendingAdoptedPolicyVerification(activeTokenAtPrincipal)) {
          isRefreshingRef.current = false;
          setCheckTrigger((prev) => prev + 1);
          return;
        }
        if (!getActivePrincipalKey()) {
          syncActivePrincipalKey({
            principalType: "admin",
            tenantId: user.tenantId ?? null,
            principalId: String(user.id),
          });
        }
        const resolvedPermissions = (user.permissions ?? []) as Parameters<
          GuardServices["setAuth"]
        >[1];
        const resolvedRoles = user.roles ?? [];
        const finalPolicy =
          (activeTokenAtPrincipal ? getRecordedTokenSessionPolicy(activeTokenAtPrincipal) : null) ??
          refreshPolicy;
        let authPersistError: unknown = null;
        try {
          commitAuth(user, resolvedPermissions, resolvedRoles);
        } catch (err) {
          authPersistError = err;
          appLogger.warn(
            "[RouteGuard] Non-fatal persistence error committing refreshed principal to storage",
            err,
          );
        }
        const stateAfterAuth = useAppStore.getState();
        const principalCommittedInMemory =
          authPersistError === null ||
          Boolean(
            stateAfterAuth.isAuthenticated &&
            String(stateAfterAuth.user?.id ?? "") === String(user.id),
          );
        if (!principalCommittedInMemory) {
          if (activeTokenAtPrincipal) {
            markAdoptedTokenPendingPolicyVerification(activeTokenAtPrincipal);
          }
          failureError = toTransientAuthRefreshError(
            authPersistError instanceof Error
              ? authPersistError
              : new Error("Failed to commit refreshed principal in memory"),
          );
        } else {
          effectiveFailureScopeKey = `${latestTargetRef.current.activeTenantId ?? user.tenantId ?? "platform"}:${user.username ?? ""}:1`;
          const postAuthCommit = commitSessionPolicyToRestoredStore(
            () => useAppStore.getState(),
            finalPolicy,
          );
          if (postAuthCommit.storagePersistenceError) {
            appLogger.warn(
              "[RouteGuard] Non-fatal persistence error applying post-auth policy",
              postAuthCommit.storagePersistenceError,
            );
          }
          if (!postAuthCommit.skippedUnauthenticated && !postAuthCommit.memoryCommitted) {
            if (activeTokenAtPrincipal) {
              markAdoptedTokenPendingPolicyVerification(activeTokenAtPrincipal);
            }
            failureError = toTransientAuthRefreshError(
              postAuthCommit.storagePersistenceError instanceof Error
                ? postAuthCommit.storagePersistenceError
                : new Error("Failed to commit post-auth session policy in memory"),
            );
          } else {
            isRefreshingRef.current = false;
            supersededRetryRef.current = emptyRetry();
            setPendingPrincipalVerification(false);
            setTransientSessionFailure(null);
            setCheckTrigger((prev) => prev + 1);
            return;
          }
        }
      } else {
        failureError = new Error("Empty principal returned after session refresh");
      }
    } else {
      failureError = "error" in result ? result.error : new Error("Token refresh failed");
    }
  } catch (error) {
    failureError = error;
    appLogger.error("[RouteGuard] Silent refresh failed:", error);
  }

  isRefreshingRef.current = false;
  if (!isMountedRef.current) return;
  if (hasSessionChanged() || hasPrincipalTokenChanged()) {
    setCheckTrigger((prev) => prev + 1);
    return;
  }
  if (isSupersededAuthFlightError(failureError)) {
    const nextCount = registerSupersededAttempt(supersededRetryRef, effectiveFailureScopeKey);
    if (nextCount <= 1) {
      appLogger.debug(
        "[RouteGuard] Refresh flight superseded by sibling token — re-evaluating current session",
      );
      setCheckTrigger((prev) => prev + 1);
      return;
    }
    appLogger.warn(
      "[RouteGuard] Repeated superseded refresh with unchanged session inputs — holding recovery view without clearing sibling session",
    );
    const currentTarget = latestTargetRef.current;
    const supersededRecoveryErr = toTransientAuthRefreshError(
      failureError instanceof Error
        ? failureError
        : new Error("Session is syncing with another tab. Retry or sign out to continue."),
    );
    setTransientSessionFailure({
      sessionScopeKey: effectiveFailureScopeKey,
      classification: classifyAuthSessionFailure(supersededRecoveryErr),
      message: supersededRecoveryErr.message,
      preserveAuthRecovery: currentTarget.isAuthPage,
      enteredFromSuperseded: true,
    });
    return;
  }

  const activeTokenAfterFailure =
    typeof secureTokenService.getAccessToken === "function"
      ? secureTokenService.getAccessToken()
      : undefined;
  if (
    !ownRefreshSucceeded &&
    secureTokenService.hasToken() &&
    useAppStore.getState().isAuthenticated &&
    !hasPendingAdoptedPolicyVerification(activeTokenAfterFailure)
  ) {
    appLogger.debug("[RouteGuard] Own refresh failed but cross-tab refresh succeeded — recovering");
    setPendingPrincipalVerification(true);
    setTransientSessionFailure(null);
    setCheckTrigger((prev) => prev + 1);
    return;
  }

  const currentTarget = latestTargetRef.current;
  const classification = classifyAuthSessionFailure(failureError);
  const activeTokenAtTransient =
    typeof secureTokenService.getAccessToken === "function"
      ? secureTokenService.getAccessToken()
      : undefined;
  const preserveTokenBackedAuthRecovery =
    currentTarget.isAuthPage &&
    (secureTokenService.hasToken() || hasPendingAdoptedPolicyVerification(activeTokenAtTransient));
  if (
    classification.kind === "transient" &&
    (!currentTarget.isAuthPage || preserveTokenBackedAuthRecovery)
  ) {
    appLogger.warn(
      "[RouteGuard] Transient refresh failure (429/5xx/offline) — preserving session for recovery",
    );
    if (ownRefreshSucceeded) {
      setPendingPrincipalVerification(true);
    }
    setTransientSessionFailure({
      sessionScopeKey: effectiveFailureScopeKey,
      classification,
      message: failureError instanceof Error ? failureError.message : "",
      preserveAuthRecovery: preserveTokenBackedAuthRecovery,
    });
    return;
  }
  if (classification.kind === "transient") {
    // Unauthenticated/tokenless auth-page bounce with stale localStorage flag: render the auth
    // view without forced logout so the user can sign in cleanly.
    appLogger.warn(
      "[RouteGuard] Transient refresh failure on tokenless auth route — keeping auth view without forced logout",
    );
    if (ownRefreshSucceeded) {
      setPendingPrincipalVerification(true);
    }
    setFailedAuthPageRefreshKey(currentTarget.targetKey);
    return;
  }

  appLogger.debug("[RouteGuard] Session expired → /login");

  setPendingPrincipalVerification(false);
  forceLogout();
  qClient.clear();

  if (!currentTarget.isAuthPage && !hasRedirectedRef.current) {
    hasRedirectedRef.current = true;
    navRouter.push(buildLoginRedirectUrl(currentTarget.normalizedPath));
  } else if (currentTarget.isAuthPage) {
    setFailedAuthPageRefreshKey(currentTarget.targetKey);
  }
  return;
}
