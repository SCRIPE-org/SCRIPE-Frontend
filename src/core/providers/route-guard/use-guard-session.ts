import { useMemo, useEffect, useState, useRef, useCallback } from "react";
import type { useRouter } from "@core/routing/navigation";
import type { useQueryClient } from "@tanstack/react-query";
import type { useAppStore } from "@core/store/useAppStore";
import type { useServices } from "@core/providers/service-provider";
import { authBroadcast } from "@core/common/broadcast-auth";
import { type AuthFailureClassification } from "@core/auth/auth-failure-classifier";
import { emptyRetry } from "./session-retry";

interface TransientFailure {
  sessionScopeKey: string;
  classification: AuthFailureClassification;
  message: string;
  preserveAuthRecovery?: boolean;
  enteredSessionInstanceId?: string | null;
  enteredOriginInstanceId?: string | null;
  enteredFromSuperseded?: boolean;
}
export interface GuardTarget {
  targetKey: string;
  sessionRecoveryScopeKey: string;
  normalizedPath: string;
  activeTenantId: string | null;
  isAuthPage: boolean;
}
export interface GuardServices {
  router: ReturnType<typeof useRouter>;
  queryClient: ReturnType<typeof useQueryClient>;
  authRepository: ReturnType<typeof useServices>["authRepository"];
  setAuth: ReturnType<typeof useAppStore.getState>["setAuth"];
}
export function useGuardSession() {
  const [checkTrigger, setCheckTrigger] = useState(0);
  const [failedAuthPageRefreshKey, setFailedAuthPageRefreshKey] = useState<string | null>(null);
  const [supersededLoginReleasedPath, setSupersededLoginReleasedPath] = useState<string | null>(
    null,
  );
  const [pendingPrincipalVerification, setPendingPrincipalVerification] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const activeTransientFailureRef = useRef<TransientFailure | null>(null);
  const [transientSessionFailure, setTransientSessionFailureState] =
    useState<TransientFailure | null>(null);
  const setTransientSessionFailure = useCallback((next: TransientFailure | null) => {
    if (next === null) {
      activeTransientFailureRef.current = null;
      setTransientSessionFailureState(null);
      return;
    }
    const enriched = {
      ...next,
      enteredSessionInstanceId:
        next.enteredSessionInstanceId !== undefined
          ? next.enteredSessionInstanceId
          : (authBroadcast.getSessionInstanceId?.() ?? null),
      enteredOriginInstanceId:
        next.enteredOriginInstanceId !== undefined
          ? next.enteredOriginInstanceId
          : (authBroadcast.readOriginSessionInstanceId?.() ?? null),
    };
    activeTransientFailureRef.current = enriched;
    setTransientSessionFailureState(enriched);
  }, []);

  const hasRedirectedRef = useRef(false);
  const clearedBySiblingRef = useRef(false);
  const isRefreshingRef = useRef(false);
  const isRestoringPrincipalRef = useRef(false);
  const isMountedRef = useRef(true);

  const supersededRetryRef = useRef(emptyRetry());
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Keep session writes stable across store updates and provider re-renders.
  const controls = useMemo(
    () => ({
      hasRedirectedRef,
      clearedBySiblingRef,
      isRefreshingRef,
      isRestoringPrincipalRef,
      isMountedRef,
      supersededRetryRef,
      activeTransientFailureRef,
      setTransientSessionFailure,
      setCheckTrigger,
      setFailedAuthPageRefreshKey,
      setSupersededLoginReleasedPath,
      setPendingPrincipalVerification,
      setIsSigningOut,
    }),
    [setTransientSessionFailure],
  );
  return {
    controls,
    checkTrigger,
    failedAuthPageRefreshKey,
    supersededLoginReleasedPath,
    pendingPrincipalVerification,
    isSigningOut,
    transientSessionFailure,
  };
}
export type GuardControls = ReturnType<typeof useGuardSession>["controls"];
