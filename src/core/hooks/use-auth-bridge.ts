/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useState, useCallback, useContext, useEffect, useRef } from "react";
import { QueryClientContext, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@core/routing/navigation";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useOptionalServices } from "@core/providers/service-provider";
import { resolveAuthBridgeRepository } from "@core/services/module-bridges";
import { clearNavigationCaches } from "@core/navigation";
import { useAppStore } from "@core/store/useAppStore";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";
import { appLogger } from "@core/common/logger";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { authBroadcast } from "@core/common/broadcast-auth";
import { clearActivePrincipalKey } from "@core/common/active-principal";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  runSessionCleanupCallbacks,
  sweepScopedSessionStorageOnLogout,
  writeAuthStateHintCookie,
} from "@core/common/session-cleanup-registry";
import { getAuthServiceBaseUrl, isPlatformDomain } from "@core/common/origin-routing";
import { isSafeRedirectTarget, getSafeRedirectPath } from "@core/common/redirect-safety";
import type { IAuthRepository } from "@modules/auth/core/domain/interfaces/IAuthRepository";

const AUTH_REPOSITORY_UNAVAILABLE_ERROR = "Authentication repository is unavailable";

/** Logout scope distinguishing local app revocation from central SSO sign-out. */
export type CoreLogoutScope = "app" | "central";

/** Options accepted by {@link useCoreLogout} actions. */
export interface CoreLogoutOptions {
  /** `"app"` (default) revokes current app session while keeping `scr.oidc.session`; `"central"` revokes everywhere. */
  logoutScope?: CoreLogoutScope;
}

function getImpersonationState(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
}

/**
 * Core-level bridge for impersonation state and mutations (`startImpersonation`, `stopImpersonation`).
 *
 * Consumes `IAuthRepository` from `<ServiceProvider>` when mounted and falls back to the lazy
 * `@core/services/module-bridges` resolver so `@core` and consumers stay free of static runtime
 * imports from `@modules/auth` (`FE-039`).
 */
export function useCoreImpersonation() {
  const services = useOptionalServices();
  const { success, error: toastError } = useEnhancedToast();
  const queryClient = useContext(QueryClientContext);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const serverIsImpersonating = useAppStore((s) =>
    typeof s.user?.isImpersonating === "boolean" ? s.user.isImpersonating : null,
  );
  const impersonatorUsername = useAppStore((s) => s.user?.impersonatorUsername ?? null);
  const impersonationExpiresAtUtc = useAppStore((s) => s.user?.impersonationExpiresAtUtc ?? null);
  const [localImpersonating, setLocalImpersonating] = useState(getImpersonationState);
  const [isImpersonationLoading, setIsImpersonationLoading] = useState(false);

  const isImpersonating = !isAuthenticated
    ? false
    : serverIsImpersonating !== null
      ? serverIsImpersonating
      : localImpersonating;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (!isAuthenticated || serverIsImpersonating === false) {
        window.sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
      } else if (serverIsImpersonating === true) {
        window.sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true");
      }
    } catch {
      /* ignore restricted storage errors */
    }
  }, [isAuthenticated, serverIsImpersonating]);

  const setIsImpersonating = useCallback((value: boolean) => {
    setLocalImpersonating(value);
  }, []);

  const resolveRepo = useCallback(async (): Promise<IAuthRepository> => {
    const repo = services?.authRepository ?? (await resolveAuthBridgeRepository());
    if (!repo) {
      throw new Error(AUTH_REPOSITORY_UNAVAILABLE_ERROR);
    }
    return repo;
  }, [services?.authRepository]);

  useEffect(() => {
    const unsubscribe = authBroadcast.onImpersonation((type) => {
      if (type === "start") {
        setIsImpersonating(true);
        queryClient?.invalidateQueries();
      } else {
        setIsImpersonating(false);
        clearNavigationCaches();
        queryClient?.invalidateQueries();
      }
    });
    return unsubscribe;
  }, [queryClient]);

  const startImpersonation = useCallback(
    async (userId: string) => {
      setIsImpersonationLoading(true);
      try {
        const repo = await resolveRepo();
        await repo.impersonate(userId);

        setIsImpersonating(true);
        success({
          title: "Impersonation started",
          description: "You are now viewing as another user.",
        });
        appLogger.auth(`Impersonation started for user: ${userId}`);

        clearNavigationCaches();
        window.location.href = "/";
      } catch (err) {
        appLogger.error("Impersonation failed:", err);
        toastError({
          title: "Impersonation failed",
          description: err instanceof Error ? err.message : "Unknown error",
        });
      } finally {
        setIsImpersonationLoading(false);
      }
    },
    [resolveRepo, success, toastError],
  );

  const stopImpersonation = useCallback(async () => {
    setIsImpersonationLoading(true);
    try {
      const repo = await resolveRepo();
      await repo.stopImpersonation();

      setIsImpersonating(false);
      success({
        title: "Impersonation ended",
        description: "Returned to your user account.",
      });
      appLogger.auth("Impersonation stopped");

      clearNavigationCaches();
      window.location.href = "/";
    } catch (err) {
      appLogger.error("Stop impersonation failed:", err);
      toastError({
        title: "Failed to stop impersonation",
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setIsImpersonationLoading(false);
    }
  }, [resolveRepo, success, toastError]);

  return {
    isImpersonating,
    isImpersonationLoading,
    impersonatorUsername: isImpersonating ? impersonatorUsername : null,
    impersonationExpiresAtUtc: isImpersonating ? impersonationExpiresAtUtc : null,
    startImpersonation,
    stopImpersonation,
  };
}

/**
 * Core-level tenant- and federation-aware logout bridge for shared shell UI (`FE-039` compliant).
 */
export function useCoreLogout() {
  const services = useOptionalServices();
  const logoutStore = useAppStore((state) => state.logout);
  const queryClient = useQueryClient();
  const { operationError } = useEnhancedToast();
  const router = useRouter();

  const tenantCodeRef = useRef<string | null>(null);
  const explicitRedirectRef = useRef<string | null>(null);
  const logoutScopeRef = useRef<CoreLogoutScope>("app");

  const getLogoutRedirectUrl = useCallback((): string => {
    const scope = logoutScopeRef.current;

    if (scope === "central" && typeof window !== "undefined") {
      const authBase = getAuthServiceBaseUrl();
      if (authBase && authBase !== window.location.origin) {
        return `${authBase}/login?logged_out=1`;
      }
      return "/login?logged_out=1";
    }

    if (explicitRedirectRef.current && isSafeRedirectTarget(explicitRedirectRef.current)) {
      return getSafeRedirectPath(explicitRedirectRef.current, "/login?logged_out=1");
    }

    if (typeof window !== "undefined" && !isPlatformDomain(window.location.hostname)) {
      return "/login?logged_out=1";
    }

    const code = tenantCodeRef.current;
    if (code) {
      return `/login?_tenant=${encodeURIComponent(code)}&logged_out=1`;
    }
    return "/login?logged_out=1";
  }, []);

  const navigateAfterLogout = useCallback(
    (redirectUrl: string) => {
      if (redirectUrl.startsWith("http://") || redirectUrl.startsWith("https://")) {
        window.location.href = redirectUrl;
      } else {
        router.push(redirectUrl);
      }
    },
    [router],
  );

  const mutation = useMutation({
    mutationFn: async (options?: CoreLogoutOptions) => {
      const scope: CoreLogoutScope = options?.logoutScope === "central" ? "central" : "app";
      logoutScopeRef.current = scope;
      tenantCodeRef.current = useAppStore.getState().tenantCode;
      useSudoStore.getState().reset();
      usePatOneTimeSecretStore.getState().clearPendingReceipt();

      const repo = services?.authRepository ?? (await resolveAuthBridgeRepository());
      if (!repo) {
        const appState = useAppStore.getState();
        clearActivePrincipalKey();
        secureTokenService.clearTokens();
        clearNavigationCaches();
        runSessionCleanupCallbacks();
        sweepScopedSessionStorageOnLogout();
        writeAuthStateHintCookie(false);
        authBroadcast.broadcastLogout({
          origin: typeof window !== "undefined" ? window.location.origin : undefined,
          tenantId: appState.user?.tenantId ?? null,
          tenantCode: appState.tenantCode ?? null,
          principalId: appState.user?.id ? String(appState.user.id) : null,
          principalType: appState.principalType,
          logoutScope: scope,
        });
        throw new Error(AUTH_REPOSITORY_UNAVAILABLE_ERROR);
      }
      return repo.logout(scope);
    },
    onSuccess: () => {
      const redirectUrl = getLogoutRedirectUrl();
      explicitRedirectRef.current = null;
      logoutScopeRef.current = "app";
      logoutStore();
      queryClient.clear();
      navigateAfterLogout(redirectUrl);
    },
    onError: (error: Error) => {
      const redirectUrl = getLogoutRedirectUrl();
      explicitRedirectRef.current = null;
      logoutScopeRef.current = "app";
      logoutStore();
      queryClient.clear();
      navigateAfterLogout(redirectUrl);
      operationError("Logout", undefined, error.message);
    },
  });

  const logout = useCallback(
    async (options?: CoreLogoutOptions): Promise<void> => {
      explicitRedirectRef.current = null;
      try {
        await mutation.mutateAsync(options);
      } catch {
        // Error notification, local cleanup, and redirect handled in onError
      }
    },
    [mutation],
  );

  const handleLogout = useCallback(
    async (redirectTo?: string, options?: CoreLogoutOptions): Promise<void> => {
      explicitRedirectRef.current = redirectTo ?? null;
      try {
        await mutation.mutateAsync(options);
      } catch {
        // Error notification, local cleanup, and redirect handled in onError
      }
    },
    [mutation],
  );

  return {
    logout,
    handleLogout,
    isLoading: mutation.isPending,
  };
}
