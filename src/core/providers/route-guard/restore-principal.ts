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
  getRecordedTokenSessionPolicy,
  getSessionAuthGeneration,
  hasPendingAdoptedPolicyVerification,
  isSupersededAuthFlightError,
  markAdoptedTokenPendingPolicyVerification,
} from "@core/auth/session-refresh-coordinator";
import type { GuardControls, GuardTarget, GuardServices } from "./use-guard-session";
import { forceLogout, buildLoginRedirectUrl } from "./session-exit";
import { emptyRetry, registerSupersededAttempt } from "./session-retry";
export async function restoreGuardPrincipal(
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
    isRestoringPrincipalRef,
    isMountedRef,
    supersededRetryRef,
    setTransientSessionFailure,
    setCheckTrigger,
    setPendingPrincipalVerification,
  } = controls;

  if (isRestoringPrincipalRef.current || isRefreshingRef.current) return;
  isRestoringPrincipalRef.current = true;
  const initiatedSessionScopeKey = sessionRecoveryScopeKey;
  const initiatedAuthGeneration = getSessionAuthGeneration();
  const initiatedRestoreToken =
    typeof secureTokenService.getAccessToken === "function"
      ? secureTokenService.getAccessToken()
      : null;
  const hasSessionChanged = (): boolean =>
    latestTargetRef.current.sessionRecoveryScopeKey !== initiatedSessionScopeKey ||
    getSessionAuthGeneration() !== initiatedAuthGeneration;
  const hasRestoreTokenChanged = (): boolean =>
    Boolean(
      initiatedRestoreToken &&
      typeof secureTokenService.getAccessToken === "function" &&
      secureTokenService.getAccessToken() !== initiatedRestoreToken,
    );
  appLogger.debug("[RouteGuard] Token exists → restoring/verifying principal");
  let restoreError: unknown = null;
  let effectiveRestoreScopeKey = initiatedSessionScopeKey;
  try {
    const user = await authRepo.getCurrentPrincipal();
    if (!isMountedRef.current || hasSessionChanged() || hasRestoreTokenChanged()) {
      isRestoringPrincipalRef.current = false;
      if (isMountedRef.current && (hasSessionChanged() || hasRestoreTokenChanged())) {
        setCheckTrigger((prev) => prev + 1);
      }
      return;
    }
    if (user && user.id) {
      const activeTokenAtRestore =
        typeof secureTokenService.getAccessToken === "function"
          ? secureTokenService.getAccessToken()
          : undefined;
      if (hasPendingAdoptedPolicyVerification(activeTokenAtRestore)) {
        isRestoringPrincipalRef.current = false;
        setCheckTrigger((prev) => prev + 1);
        return;
      }
      appLogger.debug("[RouteGuard] Session restored");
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
      const recordedPolicyAtRestore = activeTokenAtRestore
        ? getRecordedTokenSessionPolicy(activeTokenAtRestore)
        : null;
      let restoreAuthPersistError: unknown = null;
      try {
        commitAuth(user, resolvedPermissions, resolvedRoles);
      } catch (err) {
        restoreAuthPersistError = err;
        appLogger.warn(
          "[RouteGuard] Non-fatal persistence error committing restored principal to storage",
          err,
        );
      }
      const stateAfterRestoreAuth = useAppStore.getState();
      const restorePrincipalCommittedInMemory =
        restoreAuthPersistError === null ||
        Boolean(
          stateAfterRestoreAuth.isAuthenticated &&
          String(stateAfterRestoreAuth.user?.id ?? "") === String(user.id),
        );
      if (!restorePrincipalCommittedInMemory) {
        if (activeTokenAtRestore) {
          markAdoptedTokenPendingPolicyVerification(activeTokenAtRestore);
        }
        restoreError = toTransientAuthRefreshError(
          restoreAuthPersistError instanceof Error
            ? restoreAuthPersistError
            : new Error("Failed to commit restored principal in memory"),
        );
      } else {
        effectiveRestoreScopeKey = `${latestTargetRef.current.activeTenantId ?? user.tenantId ?? "platform"}:${user.username ?? ""}:1`;
        if (recordedPolicyAtRestore) {
          const restorePolicyCommit = commitSessionPolicyToRestoredStore(
            () => useAppStore.getState(),
            recordedPolicyAtRestore,
          );
          if (restorePolicyCommit.storagePersistenceError) {
            appLogger.warn(
              "[RouteGuard] Non-fatal persistence error applying adopted sibling policy",
              restorePolicyCommit.storagePersistenceError,
            );
          }
          if (!restorePolicyCommit.skippedUnauthenticated && !restorePolicyCommit.memoryCommitted) {
            if (activeTokenAtRestore) {
              markAdoptedTokenPendingPolicyVerification(activeTokenAtRestore);
            }
            restoreError = toTransientAuthRefreshError(
              restorePolicyCommit.storagePersistenceError instanceof Error
                ? restorePolicyCommit.storagePersistenceError
                : new Error("Failed to commit adopted sibling session policy in memory"),
            );
          } else {
            isRestoringPrincipalRef.current = false;
            supersededRetryRef.current = emptyRetry();
            setPendingPrincipalVerification(false);
            setTransientSessionFailure(null);
            setCheckTrigger((prev) => prev + 1);
            return;
          }
        } else {
          isRestoringPrincipalRef.current = false;
          supersededRetryRef.current = emptyRetry();
          setPendingPrincipalVerification(false);
          setTransientSessionFailure(null);
          setCheckTrigger((prev) => prev + 1);
          return;
        }
      }
    } else {
      restoreError = new Error("Empty principal returned during session restore");
    }
  } catch (error) {
    restoreError = error;
    appLogger.error("[RouteGuard] Session restore failed:", error);
  }

  isRestoringPrincipalRef.current = false;
  if (!isMountedRef.current) return;
  if (hasSessionChanged() || hasRestoreTokenChanged()) {
    setCheckTrigger((prev) => prev + 1);
    return;
  }
  if (isSupersededAuthFlightError(restoreError)) {
    const nextCount = registerSupersededAttempt(supersededRetryRef, effectiveRestoreScopeKey);
    if (nextCount <= 1) {
      appLogger.debug(
        "[RouteGuard] Principal restore superseded by sibling token — re-evaluating current session",
      );
      setCheckTrigger((prev) => prev + 1);
      return;
    }
    appLogger.warn(
      "[RouteGuard] Repeated superseded principal restore with unchanged inputs — holding recovery view without clearing sibling session",
    );
    const currentTarget = latestTargetRef.current;
    const supersededRecoveryErr = toTransientAuthRefreshError(
      restoreError instanceof Error
        ? restoreError
        : new Error("Session is syncing with another tab. Retry or sign out to continue."),
    );
    setTransientSessionFailure({
      sessionScopeKey: effectiveRestoreScopeKey,
      classification: classifyAuthSessionFailure(supersededRecoveryErr),
      message: supersededRecoveryErr.message,
      preserveAuthRecovery: currentTarget.isAuthPage,
      enteredFromSuperseded: true,
    });
    return;
  }
  const currentTarget = latestTargetRef.current;
  const classification = restoreError ? classifyAuthSessionFailure(restoreError) : null;
  if (classification?.kind === "transient") {
    appLogger.warn(
      "[RouteGuard] Transient principal restore failure — holding recovery gate without logout",
    );
    setPendingPrincipalVerification(true);
    setTransientSessionFailure({
      sessionScopeKey: effectiveRestoreScopeKey,
      classification,
      message: restoreError instanceof Error ? restoreError.message : "",
      preserveAuthRecovery: currentTarget.isAuthPage && secureTokenService.hasToken(),
    });
    return;
  }

  setPendingPrincipalVerification(false);
  if (!hasRedirectedRef.current) {
    hasRedirectedRef.current = true;
    forceLogout();
    qClient.clear();
    navRouter.push(buildLoginRedirectUrl(currentTarget.normalizedPath));
  }
}
