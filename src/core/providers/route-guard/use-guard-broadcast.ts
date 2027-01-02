import { useEffect, useCallback } from "react";
import { useAppStore } from "@core/store/useAppStore";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  detectPrincipalDivergence,
  getActivePrincipalKey,
  hasSiblingPendingTransition,
  isSiblingWorkspaceRecoveryPending,
  clearActivePrincipalKey,
} from "@core/common/active-principal";
import { appLogger } from "@core/common/logger";
import { authBroadcast, type AuthBroadcastScope } from "@core/common/broadcast-auth";
import {
  classifyAuthSessionFailure,
  toTransientAuthRefreshError,
} from "@core/auth/auth-failure-classifier";
import {
  clearAdoptedTokenPendingPolicyVerification,
  markAdoptedTokenPendingPolicyVerification,
  markLoginMountPreserveSiblingSession,
  recordRefreshSuccess,
  recordTokenSessionPolicy,
} from "@core/auth/session-refresh-coordinator";
import type { GuardControls, GuardTarget, GuardServices } from "./use-guard-session";
import { forceLogout } from "./session-exit";
import { emptyRetry } from "./session-retry";
export function useGuardBroadcast(
  controls: GuardControls,
  latestTargetRef: React.RefObject<GuardTarget>,
  latestDepsRef: React.RefObject<GuardServices>,
) {
  const {
    hasRedirectedRef,
    clearedBySiblingRef,
    isRefreshingRef,
    supersededRetryRef,
    activeTransientFailureRef,
    setTransientSessionFailure,
    setCheckTrigger,
    setPendingPrincipalVerification,
  } = controls;
  const synchronizeDivergedSession = useCallback(
    (persistedKey: string | null, incomingScope?: AuthBroadcastScope) => {
      appLogger.warn("[RouteGuard] Cross-tab principal divergence detected — re-synchronizing tab");
      setPendingPrincipalVerification(false);
      setTransientSessionFailure(null);
      secureTokenService.clearTokens();
      useNavigationStore.getState().reset();
      useSudoStore.getState().reset();
      usePatOneTimeSecretStore.getState().clearPendingReceipt();
      latestDepsRef.current.queryClient.clear();

      if (persistedKey) {
        recordRefreshSuccess();
        // A shared record can signal a switch, but only a verified profile can
        // bind a new identity. Keep cached grants unavailable during refresh.
        const marker = getActivePrincipalKey();
        if (marker && marker !== persistedKey) clearActivePrincipalKey();
        authBroadcast.setSessionInstanceId?.(
          incomingScope?.sessionInstanceId ?? authBroadcast.readOriginSessionInstanceId?.() ?? null,
        );
        const persistApi = (useAppStore as unknown as { persist?: { rehydrate?: () => unknown } })
          .persist;
        if (typeof persistApi?.rehydrate === "function") {
          void persistApi.rehydrate();
        }
      } else {
        const siblingTransitionPending =
          isSiblingWorkspaceRecoveryPending() || hasSiblingPendingTransition();
        if (!siblingTransitionPending) {
          authBroadcast.setSessionInstanceId?.(null);
        }
        forceLogout();
        if (siblingTransitionPending) {
          markLoginMountPreserveSiblingSession();
        }
        clearedBySiblingRef.current = true;
      }
      setCheckTrigger((prev) => prev + 1);
    },
    [
      setPendingPrincipalVerification,
      setTransientSessionFailure,
      setCheckTrigger,
      latestDepsRef,
      clearedBySiblingRef,
    ],
  );

  // Cross-tab token refresh, login isolation, and in-memory token store coordination
  useEffect(() => {
    authBroadcast.syncInstanceIdFromOriginIfCompatible?.();

    const handlePrincipalDivergence = (
      incomingScope?: AuthBroadcastScope,
      storageChanged = false,
    ) => {
      const { diverged, persistedKey } = detectPrincipalDivergence({
        storeUser: useAppStore.getState().user,
        storePrincipalType: useAppStore.getState().principalType,
        incoming: incomingScope,
        storageChanged,
      });
      if (!diverged) {
        const latestInstanceId =
          incomingScope?.sessionInstanceId ?? authBroadcast.readOriginSessionInstanceId?.() ?? null;
        if (latestInstanceId) {
          authBroadcast.reconcileSessionInstanceId?.(latestInstanceId, {
            invalidateActiveFlights: Boolean(incomingScope?.sessionInstanceId),
          });
        }
        supersededRetryRef.current = emptyRetry();
        if (incomingScope?.sessionInstanceId && activeTransientFailureRef.current) {
          setTransientSessionFailure(null);
          setCheckTrigger((prev) => prev + 1);
        }
        return;
      }

      synchronizeDivergedSession(persistedKey, incomingScope);
    };

    const unsubTokenRefresh =
      typeof authBroadcast.onTokenRefreshed === "function"
        ? authBroadcast.onTokenRefreshed((token, sessionPolicy, _scope, meta) => {
            supersededRetryRef.current = emptyRetry();
            appLogger.debug("[RouteGuard] Observed cross-tab token refresh — re-checking access");
            const storeNow = useAppStore.getState();
            const hasRestoredStorePrincipal = Boolean(storeNow.isAuthenticated && storeNow.user);
            if (typeof token === "string" && token.length > 0) {
              if (meta?.policyCommitFailed) {
                // Incomplete in-memory policy commit on sibling broadcast: hold policy gate armed
                // and enter transient recovery instead of admitting protected routes with stale policy.
                markAdoptedTokenPendingPolicyVerification(token);
                const commitError = toTransientAuthRefreshError(
                  new Error("Failed to commit sibling session policy in memory"),
                );
                setPendingPrincipalVerification(true);
                setTransientSessionFailure({
                  sessionScopeKey: latestTargetRef.current.sessionRecoveryScopeKey,
                  classification: classifyAuthSessionFailure(commitError),
                  message: commitError.message,
                  preserveAuthRecovery:
                    latestTargetRef.current.isAuthPage && secureTokenService.hasToken(),
                });
                setCheckTrigger((prev) => prev + 1);
                return;
              }
              if (sessionPolicy !== undefined) {
                recordTokenSessionPolicy(token, sessionPolicy);
                if (!hasRestoredStorePrincipal) {
                  // Authoritative policy was supplied while unauthenticated; clear any pending gate
                  // and apply the cached snapshot synchronously alongside commitAuth on restore.
                  clearAdoptedTokenPendingPolicyVerification(token);
                }
              } else if (
                isRefreshingRef.current ||
                activeTransientFailureRef.current ||
                !hasRestoredStorePrincipal
              ) {
                // Legacy sibling broadcast lacks sessionPolicy: keep newly installed token behind the
                // policy-readiness gate while refresh/policy fetch is in flight, during recovery, or unauthenticated.
                markAdoptedTokenPendingPolicyVerification(token);
              }
            }
            if (activeTransientFailureRef.current) {
              setTransientSessionFailure(null);
              setPendingPrincipalVerification(true);
            }
            setCheckTrigger((prev) => prev + 1);
          })
        : undefined;
    const unsubLoginSuccess =
      typeof authBroadcast.onLoginSuccess === "function"
        ? authBroadcast.onLoginSuccess((scope) => {
            handlePrincipalDivergence(scope);
          })
        : undefined;
    const unsubLogout =
      typeof authBroadcast.onLogout === "function"
        ? authBroadcast.onLogout(() => {
            appLogger.warn(
              "[RouteGuard] Observed broadcast logout — evicting session and clearing query cache",
            );
            setPendingPrincipalVerification(false);
            setTransientSessionFailure(null);
            hasRedirectedRef.current = true;
            forceLogout();
            latestDepsRef.current.queryClient.clear();
            latestDepsRef.current.router.push("/login?reason=session_expired");
          })
        : undefined;
    const handleVisibilityOrFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      handlePrincipalDivergence();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.APP_STORE || event.key === null) {
        handlePrincipalDivergence(undefined, true);
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("focus", handleVisibilityOrFocus);
      window.addEventListener("storage", handleStorage);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    }

    const unsubTokenStore =
      typeof secureTokenService.subscribe === "function"
        ? secureTokenService.subscribe(() => {
            setCheckTrigger((prev) => prev + 1);
          })
        : undefined;

    return () => {
      if (typeof unsubTokenRefresh === "function") unsubTokenRefresh();
      if (typeof unsubLoginSuccess === "function") unsubLoginSuccess();
      if (typeof unsubLogout === "function") unsubLogout();
      if (typeof unsubTokenStore === "function") unsubTokenStore();
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", handleVisibilityOrFocus);
        window.removeEventListener("storage", handleStorage);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      }
    };
  }, [
    synchronizeDivergedSession,
    setTransientSessionFailure,
    latestDepsRef,
    latestTargetRef,
    supersededRetryRef,
    activeTransientFailureRef,
    hasRedirectedRef,
    isRefreshingRef,
    setPendingPrincipalVerification,
    setCheckTrigger,
  ]);

  return synchronizeDivergedSession;
}
