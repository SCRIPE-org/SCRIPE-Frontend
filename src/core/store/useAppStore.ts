import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CoreAuthUser } from "@core/common/types/auth-user.types";
import { PermissionCode, AdminRole } from "@core/common/types/permissions";
import { secureTokenService } from "@core/common/secure-token-service";
import { clearActivePrincipalKey, syncActivePrincipalKey } from "@core/common/active-principal";
import {
  purgeDynamicBrowserCaches,
  runSessionCleanupCallbacks,
  sweepScopedSessionStorageOnLogout,
  writeAuthStateHintCookie,
} from "@core/common/session-cleanup-registry";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";

interface AppState {
  // Sidebar State
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  // UI Density (ERP Feature)
  density: "compact" | "default" | "comfortable" | "spacious";
  setDensity: (density: "compact" | "default" | "comfortable" | "spacious") => void;

  // Auth State
  user: CoreAuthUser | null;
  principalType: "user" | "customer_account" | null;
  isAuthenticated: boolean;
  isAuthTransitioning: boolean;
  permissions: PermissionCode[];
  roles: AdminRole[];
  restrictedFields: Record<string, string[]>;
  setUser: (user: CoreAuthUser | null) => void;
  setAuth: (
    user: CoreAuthUser,
    permissions: PermissionCode[],
    roles: AdminRole[],
    isFreshLogin?: boolean,
    principalType?: "user" | "customer_account",
  ) => void;
  beginSessionTransition: () => void;
  logout: () => void;

  // Subscription State (populated from login response)
  subscriptionStatus: string | null;
  gracePhase: string | null;
  editionName: string | null;
  setSubscriptionInfo: (
    status: string | null,
    gracePhase: string | null,
    editionName: string | null,
  ) => void;

  // Must Change Password (force password change on first login)
  mustChangePassword: boolean;
  setMustChangePassword: (must: boolean) => void;

  // Mandatory MFA enrollment (mfa_enroll=true enforced after MustChangePassword)
  requireMfaEnrollment: boolean;
  setRequireMfaEnrollment: (require: boolean) => void;

  // Post-login redirect path from backend
  defaultRedirectPath: string;
  setDefaultRedirectPath: (path: string) => void;

  // Tenant context (for tenant-aware logout redirect)
  tenantCode: string | null;
  setTenantCode: (code: string | null) => void;

  // Hydration State
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      sidebarOpen: true,
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      density: "comfortable",
      setDensity: (density) => set({ density }),

      // Auth State
      user: null,
      principalType: null,
      isAuthenticated: false,
      isAuthTransitioning: false,
      permissions: [],
      roles: [],
      restrictedFields: {},
      setUser: (user) => set({ user, isAuthenticated: !!user, isAuthTransitioning: false }),
      // ... existing code in setAuth ...
      setAuth: (
        user,
        permissions,
        roles,
        isFreshLogin = false,
        principalType = isFreshLogin ? "user" : (get().principalType ?? "user"),
      ) => {
        writeAuthStateHintCookie(true);
        // Mark this as a fresh login session — DashboardLayout uses this to
        // show the welcome loader instead of a plain shimmer. sessionStorage
        // survives the redirect to /dashboard but resets on browser close.
        if (isFreshLogin && typeof window !== "undefined") {
          try {
            sessionStorage.setItem(STORAGE_KEYS.JUST_LOGGED_IN, "1");
          } catch {
            /* ignore */
          }
          if (user?.id) {
            syncActivePrincipalKey({
              principalType,
              tenantId: user.tenantId ?? null,
              principalId: String(user.id),
            });
          }
        }
        set(() => {
          const resolvedRoles =
            roles && roles.length > 0 ? roles : Array.isArray(user.roles) ? user.roles : [];
          const resolvedPermissions = Array.isArray(permissions)
            ? permissions
            : Array.isArray(user.permissions)
              ? (user.permissions as PermissionCode[])
              : [];
          const resolvedRestrictedFields =
            user.restrictedFields && !Array.isArray(user.restrictedFields)
              ? (user.restrictedFields as Record<string, string[]>)
              : {};

          return {
            user,
            principalType,
            isAuthenticated: true,
            isAuthTransitioning: false,
            permissions: resolvedPermissions,
            roles: resolvedRoles,
            restrictedFields: resolvedRestrictedFields,
          };
        });
      },
      beginSessionTransition: () => {
        writeAuthStateHintCookie(true);
        clearActivePrincipalKey();
        useSudoStore.getState().reset();
        usePatOneTimeSecretStore.getState().clearPendingReceipt();
        runSessionCleanupCallbacks();
        set({
          user: null,
          principalType: null,
          isAuthenticated: true,
          isAuthTransitioning: true,
          permissions: [],
          roles: [],
          restrictedFields: {},
          tenantCode: null,
          subscriptionStatus: null,
          gracePhase: null,
          editionName: null,
          mustChangePassword: false,
          requireMfaEnrollment: false,
          defaultRedirectPath: "/",
        });
      },
      logout: () => {
        writeAuthStateHintCookie(false);
        clearActivePrincipalKey();
        // Also clear tokens, sudo elevation, and ephemeral PAT secrets when logging out from store
        secureTokenService.clearTokens();
        useSudoStore.getState().reset();
        usePatOneTimeSecretStore.getState().clearPendingReceipt();
        set({
          user: null,
          principalType: null,
          isAuthenticated: false,
          isAuthTransitioning: false,
          permissions: [],
          roles: [],
          restrictedFields: {},
          tenantCode: null,
          subscriptionStatus: null,
          gracePhase: null,
          editionName: null,
          mustChangePassword: false,
          requireMfaEnrollment: false,
          defaultRedirectPath: "/",
        });
        runSessionCleanupCallbacks();
        sweepScopedSessionStorageOnLogout();
        purgeDynamicBrowserCaches();
      },

      // Subscription State
      subscriptionStatus: null,
      gracePhase: null,
      editionName: null,
      setSubscriptionInfo: (status, gracePhase, editionName) =>
        set({ subscriptionStatus: status, gracePhase, editionName }),

      // Must Change Password
      mustChangePassword: false,
      setMustChangePassword: (must) => set({ mustChangePassword: must }),

      // Mandatory MFA enrollment
      requireMfaEnrollment: false,
      setRequireMfaEnrollment: (require) => set({ requireMfaEnrollment: require }),

      // Ephemeral in-memory redirect fallback (never persisted to localStorage)
      defaultRedirectPath: "/",
      setDefaultRedirectPath: (path) => set({ defaultRedirectPath: path }),

      // Tenant context
      tenantCode: null,
      setTenantCode: (code) => set({ tenantCode: code }),

      // Hydration State
      _hasHydrated: false,
      setHasHydrated: (state) => set({ _hasHydrated: state }),
    }),
    {
      name: "app-storage",
      version: 2,
      migrate: (persistedState, version) => {
        const persisted = { ...((persistedState as Partial<AppState> | null) ?? {}) };
        if (version < 2) {
          return {
            sidebarOpen: persisted.sidebarOpen ?? true,
            density: persisted.density ?? "comfortable",
            user: null,
            principalType: null,
            isAuthenticated: false,
            permissions: [],
            roles: [],
            restrictedFields: {},
            tenantCode: null,
            subscriptionStatus: null,
            gracePhase: null,
            editionName: null,
            mustChangePassword: false,
            requireMfaEnrollment: false,
          };
        }
        return {
          sidebarOpen: persisted.sidebarOpen ?? true,
          density: persisted.density ?? "comfortable",
          user: persisted.user ?? null,
          principalType: persisted.principalType ?? null,
          isAuthenticated: persisted.isAuthenticated ?? false,
          permissions: persisted.permissions ?? [],
          roles: persisted.roles ?? [],
          restrictedFields: persisted.restrictedFields ?? {},
          tenantCode: persisted.tenantCode ?? null,
          subscriptionStatus: persisted.subscriptionStatus ?? null,
          gracePhase: persisted.gracePhase ?? null,
          editionName: persisted.editionName ?? null,
          mustChangePassword: persisted.mustChangePassword ?? false,
          requireMfaEnrollment: persisted.requireMfaEnrollment ?? false,
        };
      },
      partialize: (state) => ({
        // Persist these fields (never persist defaultRedirectPath so stale routes never leak)
        sidebarOpen: state.sidebarOpen,
        density: state.density,
        user: state.user,
        principalType: state.principalType,
        isAuthenticated: state.isAuthenticated,
        permissions: state.permissions,
        roles: state.roles,
        restrictedFields: state.restrictedFields,
        tenantCode: state.tenantCode,
        subscriptionStatus: state.subscriptionStatus,
        gracePhase: state.gracePhase,
        editionName: state.editionName,
        mustChangePassword: state.mustChangePassword,
        requireMfaEnrollment: state.requireMfaEnrollment,
      }),
      merge: (persistedState, currentState) => {
        const persisted = { ...((persistedState as Partial<AppState> | null) ?? {}) };
        if (
          persisted.isAuthenticated &&
          persisted.principalType !== "user" &&
          persisted.principalType !== "customer_account"
        ) {
          return {
            ...currentState,
            sidebarOpen: persisted.sidebarOpen ?? currentState.sidebarOpen,
            density: persisted.density ?? currentState.density,
          };
        }
        delete persisted.defaultRedirectPath;
        delete persisted.isAuthTransitioning;
        return {
          ...currentState,
          ...persisted,
          defaultRedirectPath: "/",
          isAuthTransitioning: false,
        };
      },
      onRehydrateStorage: () => (state) => {
        // With in-memory tokens, the access token is ALWAYS null after page reload.
        // The persisted isAuthenticated is just a HINT — the route-guard will
        // call /auth/refresh to validate the httpOnly cookie and get a new token.
        // Do NOT call logout() here — that would clear the Zustand auth state
        // before the route-guard has a chance to silently refresh.
        state?.setHasHydrated(true);

        // Sidebar pref fallback: if no persisted sidebar state, check tenant pref
        if (typeof window !== "undefined") {
          try {
            const stored = localStorage.getItem("app-storage");
            const hasPersisted = stored && JSON.parse(stored).state?.sidebarOpen !== undefined;
            if (!hasPersisted) {
              const prefCollapsed = localStorage.getItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED);
              if (prefCollapsed !== null) {
                state?.setSidebarOpen(prefCollapsed !== "true");
              }
            }
          } catch {
            /* ignore parse errors */
          }
        }
      },
    },
  ),
);
