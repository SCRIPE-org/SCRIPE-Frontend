import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { isPrincipalType, type PrincipalType } from "@core/common/principal-type";
import type { SessionProfile } from "@core/common/types/session-profile.types";
import { PermissionCode, UserRole } from "@core/common/types/permissions";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  APP_STORAGE_VERSION,
  getActivePrincipalKey,
  parseActivePrincipalKey,
  matchingPendingPrincipalKey,
  ownsStoredLogin,
  type StoredLoginOwner,
  clearActivePrincipalKey,
  hasSiblingPendingTransition,
  setActivePrincipalKey,
  persistedPrincipalKey,
  readPersistedAppPrincipalKey,
  syncActivePrincipalKey,
} from "@core/common/active-principal";
import {
  purgeDynamicBrowserCaches,
  runSessionCleanupCallbacks,
  sweepScopedSessionStorageOnLogout,
  writeAuthStateHintCookie,
} from "@core/common/session-cleanup-registry";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";

type FreshLoginPolicy = Pick<
  AppState,
  | "requireMfaEnrollment"
  | "mustChangePassword"
  | "tenantCode"
  | "defaultRedirectPath"
  | "subscriptionStatus"
  | "gracePhase"
  | "editionName"
>;

interface AppState {
  // Sidebar State
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  // UI Density (ERP Feature)
  density: "compact" | "default" | "comfortable" | "spacious";
  setDensity: (density: "compact" | "default" | "comfortable" | "spacious") => void;

  // A new verification supersedes a rejected record even for the same principal.
  verificationId?: string;
  // Auth State
  user: SessionProfile | null;
  principalType: PrincipalType | null;
  isAuthenticated: boolean;
  isAuthTransitioning: boolean;
  permissions: PermissionCode[];
  roles: UserRole[];
  restrictedFields: Record<string, string[]>;
  setUser: (user: SessionProfile | null) => void;
  setAuth: (
    user: SessionProfile,
    permissions: PermissionCode[],
    roles: UserRole[],
    isFreshLogin?: boolean,
    principalType?: PrincipalType,
    freshLoginPolicy?: FreshLoginPolicy,
  ) => void;
  invalidateWorkspacePrincipal: () => void;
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

function storedPreferences(state: unknown): Pick<AppState, "sidebarOpen" | "density"> {
  const { sidebarOpen, density } = (state ?? {}) as Partial<AppState>;
  return {
    sidebarOpen: typeof sidebarOpen === "boolean" ? sidebarOpen : true,
    density:
      density === "compact" || density === "default" || density === "spacious"
        ? density
        : "comfortable",
  };
}

let rejectedInMemory: string | null = null;
// Zustand writes synchronously. Preserve the pre-change identity until the
// guarded write finishes, even if resetting the store clears the tab key.
let writeOwner: (StoredLoginOwner & { rejecting?: boolean }) | undefined;
let allowTransitionOverwrite = false;

function recordMarker(key: string, verificationId?: string) {
  return verificationId ? JSON.stringify([key, verificationId]) : key;
}

function disregardRejectedPrincipal(
  key: string | null,
  verificationId: string | undefined,
  pending?: AppState,
) {
  if (!key || typeof window === "undefined") return;
  // Never remove a different login that replaced the rejected principal.
  const storedKey = readPersistedAppPrincipalKey();
  // A later failed logout for a different in-memory user must preserve the
  // block on the record that is actually on disk.
  if (storedKey && !ownsStoredLogin({ key, verificationId })) return;
  if (storedKey === key) {
    if (pending) {
      try {
        // A smaller hint can still fit under quota without publishing a sibling logout.
        const state = {
          user: null,
          verificationId,
          principalType: pending.principalType,
          isAuthenticated: true,
          pendingWorkspaceKey: getActivePrincipalKey(),
          permissions: [],
          roles: [],
          restrictedFields: {},
          mustChangePassword: pending.mustChangePassword,
          requireMfaEnrollment: pending.requireMfaEnrollment,
        };
        window.localStorage.setItem(
          STORAGE_KEYS.APP_STORE,
          JSON.stringify({ version: APP_STORAGE_VERSION, state }),
        );
        return;
      } catch {
        // If the hint cannot be replaced, discard the rejected login.
      }
    }
    try {
      window.localStorage.removeItem(STORAGE_KEYS.APP_STORE);
      return;
    } catch {
      // Shared storage may be readable but read-only.
    }
  }
  rememberRejectedRecord(key, verificationId);
}

function rememberRejectedRecord(key: string, verificationId?: string) {
  rejectedInMemory = recordMarker(key, verificationId);
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.REJECTED_WORKSPACE_KEY, rejectedInMemory);
  } catch {
    // Keep the in-memory block even when the browser denies both writes.
  }
}

function restorePolicy(key: string | null, verificationId?: string) {
  if (!key || typeof window === "undefined") return "reject";
  try {
    const marker = recordMarker(key, verificationId);
    const stored = window.sessionStorage.getItem(STORAGE_KEYS.REJECTED_WORKSPACE_KEY);
    if (marker === rejectedInMemory || marker === stored) return "reject";
    // A replacement may start a fresh check, but cannot supply cached grants.
    if (rejectedInMemory || stored || key !== getActivePrincipalKey()) return "verify";
    return "restore";
  } catch {
    return "reject";
  }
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
      setAuth: (user, permissions, roles, isFreshLogin = false, expectedType, policy) => {
        const principalType = user?.principalType ?? expectedType;
        if (
          !isPrincipalType(principalType) ||
          (expectedType !== undefined && expectedType !== principalType) ||
          (!isFreshLogin && get().principalType != null && get().principalType !== principalType) ||
          !persistedPrincipalKey({ isAuthenticated: true, user, principalType }) ||
          (principalType === "customer_account" && (permissions?.length || roles?.length))
        ) {
          throw new Error("invalid_session_principal");
        }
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
        }
        const currentTabKey = getActivePrincipalKey();
        const isTransitionKey = Boolean(
          currentTabKey &&
            parseActivePrincipalKey(currentTabKey)?.principalId.startsWith("transition-"),
        );
        if (isFreshLogin || !currentTabKey || isTransitionKey) {
          syncActivePrincipalKey({ principalType, tenantId: user.tenantId, principalId: user.id });
        }
        allowTransitionOverwrite = true;
        try {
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
              verificationId: globalThis.crypto?.randomUUID?.(),
              user,
              principalType,
              isAuthenticated: true,
              isAuthTransitioning: false,
              permissions: resolvedPermissions,
              roles: resolvedRoles,
              restrictedFields: resolvedRestrictedFields,
              // Never publish fresh grants before their policy or spread arbitrary caller state.
              ...(isFreshLogin && policy
                ? {
                    requireMfaEnrollment: policy.requireMfaEnrollment,
                    mustChangePassword: policy.mustChangePassword,
                    tenantCode: policy.tenantCode,
                    defaultRedirectPath: policy.defaultRedirectPath,
                    subscriptionStatus: policy.subscriptionStatus,
                    gracePhase: policy.gracePhase,
                    editionName: policy.editionName,
                  }
                : {}),
            };
          });
        } finally {
          allowTransitionOverwrite = false;
        }
        rejectedInMemory = null;
        // Clear only after committing the verified user and persisting the new record.
        try {
          window.sessionStorage.removeItem(STORAGE_KEYS.REJECTED_WORKSPACE_KEY);
        } catch {
          // An inaccessible marker cannot grant access.
        }
      },
      invalidateWorkspacePrincipal: () => {
        const rejectedKey = persistedPrincipalKey(get());
        const verificationId = get().verificationId;
        // RouteGuard restores the home principal using the existing session family.
        // Keep MFA and password requirements in force during verification.
        writeOwner = { key: rejectedKey, verificationId, rejecting: true };
        try {
          set({ user: null, roles: [], permissions: [], restrictedFields: {} });
        } catch (error) {
          // Persistence can fail after the in-memory store has already been scrubbed.
          if (get().user !== null) throw error;
          disregardRejectedPrincipal(rejectedKey, verificationId, get());
        } finally {
          writeOwner = undefined;
        }
        useSudoStore.getState().reset();
        usePatOneTimeSecretStore.getState().clearPendingReceipt();
      },
      beginSessionTransition: () => {
        const nextPrincipalType: PrincipalType = get().principalType ?? "user";
        const transitionId =
          typeof globalThis.crypto?.randomUUID === "function"
            ? globalThis.crypto.randomUUID()
            : Math.random().toString(36).slice(2, 10);
        const transitionKey = `v2:${nextPrincipalType}:platform:transition-${Date.now()}-${transitionId}`;
        writeAuthStateHintCookie(true);
        useSudoStore.getState().reset();
        usePatOneTimeSecretStore.getState().clearPendingReceipt();
        runSessionCleanupCallbacks();
        // Set transition marker AFTER cleanup callbacks so sweepers cannot erase the reload proof.
        setActivePrincipalKey(transitionKey);
        allowTransitionOverwrite = true;
        try {
          set({
            user: null,
            principalType: nextPrincipalType,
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
        } finally {
          allowTransitionOverwrite = false;
        }
      },
      logout: () => {
        const signedOutKey = persistedPrincipalKey(get()) ?? getActivePrincipalKey();
        const verificationId = get().verificationId;
        if (ownsStoredLogin({ key: signedOutKey, verificationId })) {
          writeAuthStateHintCookie(false);
        }
        clearActivePrincipalKey();
        // Also clear tokens, sudo elevation, and ephemeral PAT secrets when logging out from store
        secureTokenService.clearTokens();
        useSudoStore.getState().reset();
        usePatOneTimeSecretStore.getState().clearPendingReceipt();
        writeOwner = { key: signedOutKey, verificationId };
        try {
          set({
            verificationId: undefined,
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
        } catch (error) {
          if (get().isAuthenticated || get().user !== null) throw error;
          disregardRejectedPrincipal(signedOutKey, verificationId);
        } finally {
          writeOwner = undefined;
        }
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
      name: STORAGE_KEYS.APP_STORE,
      version: APP_STORAGE_VERSION,
      storage: createJSONStorage<Partial<AppState>>(
        () => {
          const storage = window.localStorage;
          return {
            getItem: (name) => storage.getItem(name),
            removeItem: (name) => storage.removeItem(name),
            setItem: (name, value) => {
              if (writeOwner) {
                if (ownsStoredLogin(writeOwner)) {
                  storage.setItem(name, value);
                } else if (writeOwner.rejecting && writeOwner.key) {
                  // A skipped write leaves the old record intact, including when
                  // reads were temporarily unavailable. Never trust it on reload.
                  rememberRejectedRecord(writeOwner.key, writeOwner.verificationId);
                }
              } else if (allowTransitionOverwrite || !hasSiblingPendingTransition()) {
                storage.setItem(name, value);
              }
            },
          };
        },
        {
          // Zustand skips migrate for missing and nonnumeric versions. Treat both as legacy.
          reviver: (key, value) => {
            if (key !== "" || !value || typeof value !== "object" || !("state" in value))
              return value;
            return "version" in value && typeof value.version === "number"
              ? value
              : { version: 0, state: value.state };
          },
        },
      ),
      // Unknown future schemas are no more trustworthy than pre-split logins.
      migrate: storedPreferences,
      partialize: (state) => ({
        // Persist these fields (never persist defaultRedirectPath so stale routes never leak)
        sidebarOpen: state.sidebarOpen,
        density: state.density,
        verificationId: state.verificationId,
        user: state.user,
        ...(state.isAuthenticated && !state.user
          ? { pendingWorkspaceKey: getActivePrincipalKey() }
          : {}),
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
        const persisted = (persistedState ?? {}) as Partial<AppState>;
        const key = persistedPrincipalKey(persisted);
        const verificationId =
          typeof persisted.verificationId === "string" ? persisted.verificationId : undefined;
        const policy = restorePolicy(key, verificationId);
        // A fresh tab has no proof this record survived workspace verification.
        // Keep the session family and mandatory locks for the cookie refresh only.
        const valid = policy === "restore";
        const knownSession = policy !== "reject" || matchingPendingPrincipalKey(persisted) !== null;
        const operational = valid && persisted.principalType === "user";
        const signedOut = !persisted.isAuthenticated && !persisted.user && !persisted.principalType;
        return {
          ...currentState,
          ...storedPreferences(persisted),
          // Hydration is a read. A new tab must not publish a logout to siblings.
          _hasHydrated: true,
          verificationId: knownSession ? verificationId : undefined,
          user: valid ? (persisted.user ?? null) : null,
          principalType: knownSession ? (persisted.principalType ?? null) : null,
          isAuthenticated: knownSession,
          permissions:
            operational && Array.isArray(persisted.permissions) ? persisted.permissions : [],
          roles: operational && Array.isArray(persisted.roles) ? persisted.roles : [],
          restrictedFields: operational ? (persisted.restrictedFields ?? {}) : {},
          tenantCode: valid || signedOut ? (persisted.tenantCode ?? null) : null,
          subscriptionStatus: valid ? (persisted.subscriptionStatus ?? null) : null,
          gracePhase: valid ? (persisted.gracePhase ?? null) : null,
          editionName: valid ? (persisted.editionName ?? null) : null,
          mustChangePassword: knownSession && persisted.mustChangePassword === true,
          requireMfaEnrollment: knownSession && persisted.requireMfaEnrollment === true,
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
        if (state && !state._hasHydrated) state.setHasHydrated(true);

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
