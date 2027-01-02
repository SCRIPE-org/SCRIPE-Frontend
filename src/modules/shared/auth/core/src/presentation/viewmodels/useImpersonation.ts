/* eslint-disable react-hooks/exhaustive-deps */
"use client";

/**
 * Cookie-Based Impersonation Hook
 *
 * Clean Architecture:
 * View → ViewModel → useImpersonation → AuthRepository → AuthService → API
 *
 * Impersonation state is persisted in sessionStorage ("scr_impersonating")
 * so the header banner survives page reloads within the same tab.
 *
 * Flow:
 * 1. startImpersonation(userId) → repo.impersonate(userId)
 *    → AuthService.impersonate() → POST /v1/auth/user/impersonate/{id}
 *    → CookieAuthMiddleware sets httpOnly cookie for refresh token
 *    → AuthRepository stores access token + sets sessionStorage flag
 *    → Page reload → refresh works via httpOnly cookie → banner shows
 *
 * 2. stopImpersonation() → repo.stopImpersonation()
 *    → AuthService.stopImpersonation() → POST /v1/auth/user/stop-impersonation
 *    → Backend reads ImpersonatorUserId from current refresh token
 *    → Generates new tokens for original user
 *    → CookieAuthMiddleware replaces httpOnly cookie
 *    → AuthRepository restores original user session + clears sessionStorage flag
 */

import { useState, useCallback, useEffect } from "react";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useQueryClient } from "@tanstack/react-query";
import { appLogger } from "@core/common/logger";
import { getAuthContainer } from "@modules/auth/di";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { authBroadcast } from "@core/common/broadcast-auth";
import { performUnifiedContextPurge } from "@core/cache/context-cache-orchestrator";

/**
 * Check if we're currently impersonating (read from sessionStorage).
 * This survives page reloads within the same tab but not new tabs.
 */
function getImpersonationState(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
}

/**
 * React hook/ViewModel orchestrating state and data flows for impersonation.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useImpersonation() {
  const { success, error: toastError } = useEnhancedToast();
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const serverIsImpersonating = useAppStore((s) =>
    typeof s.user?.isImpersonating === "boolean" ? s.user.isImpersonating : null,
  );
  // Initialize from sessionStorage so impersonation state survives page reloads,
  // and hydrate from authoritative server principal metadata for new tabs.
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

  // Subscribe to cross-tab impersonation events so all open tabs update instantly
  useEffect(() => {
    const unsubscribe = authBroadcast.onImpersonation((type) => {
      if (type === "start") {
        setIsImpersonating(true);
        // Fence, cancel, and purge all cached queries + stores so impersonated identity starts clean
        performUnifiedContextPurge(queryClient, "impersonation", {
          clearStoresAndPreferences: true,
          preservePublicQueries: false,
        });
      } else {
        setIsImpersonating(false);
        // Clear navigation cache + full unified context purge so original identity loads clean
        getAuthContainer().authRepository.clearNavigationCaches();
        performUnifiedContextPurge(queryClient, "impersonation", {
          clearStoresAndPreferences: true,
          preservePublicQueries: false,
        });
      }
    });
    return unsubscribe;
  }, [queryClient]);

  /**
   * Start impersonating another user.
   * Uses AuthRepository → AuthService (clean architecture).
   */
  const startImpersonation = useCallback(
    async (userId: string) => {
      setIsImpersonationLoading(true);
      try {
        const repo = getAuthContainer().authRepository;
        await repo.impersonate(userId);

        setIsImpersonating(true);
        success({
          title: "Impersonation started",
          description: "You are now viewing as another user.",
        });
        appLogger.auth(`Impersonation started for user: ${userId}`);

        // Purge all workspace navigation + query caches so the new identity loads fresh data
        repo.clearNavigationCaches();
        performUnifiedContextPurge(queryClient, "impersonation", {
          clearStoresAndPreferences: true,
          preservePublicQueries: false,
        });

        // Navigate to home with full reload — fresh data with new identity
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
    [success, toastError],
  );

  /**
   * Stop impersonation and restore original user session.
   * Uses AuthRepository → AuthService (clean architecture).
   */
  const stopImpersonation = useCallback(async () => {
    setIsImpersonationLoading(true);
    try {
      const repo = getAuthContainer().authRepository;
      await repo.stopImpersonation();

      setIsImpersonating(false);
      success({
        title: "Impersonation ended",
        description: "Your original session has been restored.",
      });
      appLogger.auth("Impersonation stopped, original user restored");

      // Purge all workspace navigation + query caches so the original user loads fresh data
      repo.clearNavigationCaches();
      performUnifiedContextPurge(queryClient, "impersonation", {
        clearStoresAndPreferences: true,
        preservePublicQueries: false,
      });

      // Navigate to home with full reload — fresh data with original identity
      window.location.href = "/";
    } catch (err) {
      appLogger.error("Stop impersonation failed:", err);
      toastError({
        title: "Stop impersonation failed",
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setIsImpersonationLoading(false);
    }
  }, [queryClient, success, toastError]);

  return {
    isImpersonating,
    isImpersonationLoading,
    startImpersonation,
    stopImpersonation,
  };
}
