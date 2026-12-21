import { useEffect, useCallback } from "react";
import { useAppStore } from "@core/store/useAppStore";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  detectPrincipalDivergence,
  formatActivePrincipalKey,
  getActivePrincipalKey,
  readPersistedAppPrincipalKey,
} from "@core/common/active-principal";
import { authBroadcast, type AuthBroadcastScope } from "@core/common/broadcast-auth";
import {
  getSessionLoginGeneration,
  markLoginMountPreserveSiblingSession,
} from "@core/auth/session-refresh-coordinator";
import type { GuardControls, GuardTarget, GuardServices } from "./use-guard-session";
import type { useGuardBroadcast } from "./use-guard-broadcast";
import { forceLogout, buildLoginRedirectUrl } from "./session-exit";
import { emptyRetry } from "./session-retry";
export function useGuardRecovery(
  controls: GuardControls,
  latestTargetRef: React.RefObject<GuardTarget>,
  synchronizeDivergedSession: ReturnType<typeof useGuardBroadcast>,
  hasTransientFailure: boolean,
  {
    authRepository,
    queryClient,
    router,
  }: Pick<GuardServices, "authRepository" | "queryClient" | "router">,
) {
  const {
    hasRedirectedRef,
    supersededRetryRef,
    activeTransientFailureRef,
    setTransientSessionFailure,
    setCheckTrigger,
    setFailedAuthPageRefreshKey,
    setSupersededLoginReleasedPath,
    setPendingPrincipalVerification,
    setIsSigningOut,
  } = controls;
  const handleRetrySession = useCallback(() => {
    supersededRetryRef.current = emptyRetry();
    setTransientSessionFailure(null);
    setCheckTrigger((prev) => prev + 1);
  }, [setTransientSessionFailure, setCheckTrigger, supersededRetryRef]);

  const handleRecoverySignOut = useCallback(async () => {
    if (hasRedirectedRef.current) return;
    hasRedirectedRef.current = true;
    // Keep protected routes gated behind the loading shell until local logout cleanup finishes.
    setIsSigningOut(true);

    // Capture pre-hydration tab instance and recovery-entry ownership snapshot BEFORE adopting any
    // origin instance so focus-reconciled or tokenless tabs recovering from an older session cannot
    // revoke a newer sibling session's server cookie or overwrite its shared storage.
    const recoverySnapshot = activeTransientFailureRef.current;
    const preHydrationSessionInstanceId = authBroadcast.getSessionInstanceId?.() ?? null;
    const preHydrationOriginInstanceId = authBroadcast.readOriginSessionInstanceId?.() ?? null;
    const recoveryEnteredFromSuperseded = Boolean(
      recoverySnapshot?.enteredFromSuperseded || supersededRetryRef.current.count > 1,
    );
    const recoveryOwnedInstanceId =
      recoverySnapshot?.enteredSessionInstanceId !== undefined
        ? recoverySnapshot.enteredSessionInstanceId
        : preHydrationSessionInstanceId;
    const recoveryOriginMoved = Boolean(
      recoverySnapshot?.enteredOriginInstanceId !== undefined &&
      recoverySnapshot.enteredOriginInstanceId !== null &&
      preHydrationOriginInstanceId !== null &&
      recoverySnapshot.enteredOriginInstanceId !== preHydrationOriginInstanceId,
    );
    const recoveryOwnerMismatch = Boolean(
      preHydrationOriginInstanceId !== null &&
      ((recoveryOwnedInstanceId !== null &&
        recoveryOwnedInstanceId !== preHydrationOriginInstanceId) ||
        (recoveryEnteredFromSuperseded &&
          recoveryOwnedInstanceId !== preHydrationOriginInstanceId)),
    );
    const supersededRecoveryWithSiblingInstance = Boolean(
      recoveryOriginMoved ||
      recoveryOwnerMismatch ||
      (recoveryEnteredFromSuperseded && preHydrationOriginInstanceId !== null),
    );

    // Only perform initial null -> originId hydration when NOT already recovering from a sibling-instance takeover.
    if (!supersededRecoveryWithSiblingInstance) {
      authBroadcast.syncInstanceIdFromOriginIfCompatible?.();
    }
    const appState = useAppStore.getState();
    const capturedScopeKey = latestTargetRef.current.sessionRecoveryScopeKey;
    const capturedLoginGeneration = getSessionLoginGeneration();
    const capturedPersistedPrincipal = readPersistedAppPrincipalKey();
    const capturedSessionInstanceId = authBroadcast.getSessionInstanceId?.() ?? null;
    const capturedOriginInstanceId = authBroadcast.readOriginSessionInstanceId?.() ?? null;

    // Fence BEFORE dispatching upstream /logout if a sibling tab currently holds a live session cookie.
    const { diverged: preSignOutDiverged, persistedKey: preSignOutPersistedKey } =
      detectPrincipalDivergence({
        storeUser: appState.user,
        storePrincipalType: appState.principalType,
      });
    const tabOwnerKey =
      getActivePrincipalKey() ??
      (appState.user?.id
        ? formatActivePrincipalKey({
            principalType: useAppStore.getState().principalType,
            tenantId: appState.user.tenantId ?? null,
            principalId: String(appState.user.id),
          })
        : null);
    const foreignPersistedPrincipal = Boolean(
      capturedPersistedPrincipal && tabOwnerKey && capturedPersistedPrincipal !== tabOwnerKey,
    );
    const siblingActivePrincipal =
      (preSignOutDiverged && preSignOutPersistedKey !== null) || foreignPersistedPrincipal;
    const preSignOutInstanceSuperseded = Boolean(
      supersededRecoveryWithSiblingInstance ||
      (capturedOriginInstanceId !== null &&
        capturedSessionInstanceId !== null &&
        capturedOriginInstanceId !== capturedSessionInstanceId),
    );

    if (siblingActivePrincipal) {
      setIsSigningOut(false);
      hasRedirectedRef.current = false;
      synchronizeDivergedSession(
        preSignOutPersistedKey ?? capturedPersistedPrincipal,
        capturedOriginInstanceId ? { sessionInstanceId: capturedOriginInstanceId } : undefined,
      );
      return;
    }

    if (preSignOutInstanceSuperseded) {
      supersededRetryRef.current = emptyRetry();
      setTransientSessionFailure(null);
      setIsSigningOut(false);
      hasRedirectedRef.current = false;
      if (latestTargetRef.current.isAuthPage && !secureTokenService.hasToken()) {
        // Release /login WITHOUT adopting the sibling's origin instance and arm both the stable
        // tab-local login release state (independent of checkTrigger) and preserve-sibling guard so
        // LoginView stays open and never deletes scr_auth_session_instance or overwrites app-storage.
        markLoginMountPreserveSiblingSession();
        setSupersededLoginReleasedPath(latestTargetRef.current.normalizedPath);
        setFailedAuthPageRefreshKey(latestTargetRef.current.targetKey);
      } else {
        if (capturedOriginInstanceId) {
          authBroadcast.reconcileSessionInstanceId?.(capturedOriginInstanceId, {
            invalidateActiveFlights: true,
          });
        }
        setPendingPrincipalVerification(true);
        setCheckTrigger((prev) => prev + 1);
      }
      return;
    }

    const scopedLogoutScope: AuthBroadcastScope = {
      origin: typeof window !== "undefined" ? window.location.origin : undefined,
      tenantId: appState.user?.tenantId ?? null,
      tenantCode: appState.tenantCode ?? null,
      principalId: appState.user?.id ? String(appState.user.id) : null,
      principalType: useAppStore.getState().principalType,
      sessionInstanceId: capturedSessionInstanceId,
      logoutScope: "app",
    };

    let loggedOutViaRepository = false;
    try {
      if (typeof authRepository?.logout === "function") {
        await Promise.race([
          authRepository.logout("app").then(() => {
            loggedOutViaRepository = true;
          }),
          new Promise<void>((resolve) => setTimeout(resolve, 1_500)),
        ]);
      }
    } catch {
      // Fall through to guaranteed local cleanup & scoped sibling-tab broadcast.
    } finally {
      const persistedPrincipalNow = readPersistedAppPrincipalKey();
      const originInstanceNow = authBroadcast.readOriginSessionInstanceId?.() ?? null;
      const hasSuccessorSession =
        getSessionLoginGeneration() !== capturedLoginGeneration ||
        latestTargetRef.current.sessionRecoveryScopeKey !== capturedScopeKey ||
        (persistedPrincipalNow !== null && persistedPrincipalNow !== capturedPersistedPrincipal) ||
        (originInstanceNow !== null && originInstanceNow !== capturedOriginInstanceId);

      setTransientSessionFailure(null);
      setPendingPrincipalVerification(false);
      setIsSigningOut(false);

      if (hasSuccessorSession) {
        hasRedirectedRef.current = false;
      } else {
        forceLogout();
        if (!loggedOutViaRepository) {
          authBroadcast.broadcastLogout?.(scopedLogoutScope);
        }
        authBroadcast.setSessionInstanceId?.(null);
        queryClient.clear();
        router.push(buildLoginRedirectUrl(latestTargetRef.current.normalizedPath));
      }
    }
  }, [
    authRepository,
    queryClient,
    router,
    synchronizeDivergedSession,
    setTransientSessionFailure,
    hasRedirectedRef,
    setIsSigningOut,
    activeTransientFailureRef,
    supersededRetryRef,
    latestTargetRef,
    setSupersededLoginReleasedPath,
    setFailedAuthPageRefreshKey,
    setPendingPrincipalVerification,
    setCheckTrigger,
  ]);

  useEffect(() => {
    if (!hasTransientFailure || typeof window === "undefined") {
      return;
    }
    window.addEventListener("online", handleRetrySession);
    return () => {
      window.removeEventListener("online", handleRetrySession);
    };
  }, [hasTransientFailure, handleRetrySession]);

  return { handleRetrySession, handleRecoverySignOut };
}
