/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { createContext, useContext, useMemo, useCallback } from "react";
import { useAppStore } from "@core/store/useAppStore";
import {
  PermissionCode,
  hasPermission as checkPermission,
  hasAnyPermission as checkAnyPermission,
  hasAllPermissions as checkAllPermissions,
  hasPlatformSuperUserAccess,
  hasTenantSuperUserAccess,
  PAGE_PERMISSIONS,
} from "@core/common/types/permissions";
import { matchesManifestPattern, normalizeRoutePath } from "@core/config/app-route-manifest";

interface PermissionContextType {
  /**
   * All permissions the current user has
   */
  permissions: PermissionCode[];

  /**
   * Check if user has a specific permission
   */
  hasPermission: (permission: PermissionCode) => boolean;

  /**
   * Check if user has ANY of the specified permissions
   */
  hasAnyPermission: (permissions: PermissionCode[]) => boolean;

  /**
   * Check if user has ALL of the specified permissions
   */
  hasAllPermissions: (permissions: PermissionCode[]) => boolean;

  /**
   * Check if user can access a specific page
   */
  canAccessPage: (path: string) => boolean;

  /**
   * Get the user's role names
   */
  roleNames: string[];

  /**
   * Whether the user is a platform super user (no tenant claim/context, highest system operator)
   */
  isPlatformSuperUser: boolean;

  /**
   * Whether the user is a tenant super user (belongs to a tenant and holds tenant super user role)
   */
  isTenantSuperUser: boolean;

  /**
   * Whether the user is a super user (alias for isPlatformSuperUser for platform-level operations)
   */
  isSuperUser: boolean;
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined);

interface PermissionProviderProps {
  children: React.ReactNode;
}

/**
 * Helper to match resolved pathnames with Vite dynamic page templates in PAGE_PERMISSIONS.
 * Supports single params (`[id]`), trailing catch-alls (`[...slug]`), and query/trailing-slash normalization.
 */
function matchesRoutePattern(pathname: string, pattern: string): boolean {
  return matchesManifestPattern(pathname, pattern);
}

let cachedDynamicPermissionPatterns: string[] | null = null;

function getDynamicPermissionPatterns(): string[] {
  if (cachedDynamicPermissionPatterns) {
    return cachedDynamicPermissionPatterns;
  }
  cachedDynamicPermissionPatterns = Object.keys(PAGE_PERMISSIONS)
    .filter((p) => p.includes("["))
    .sort((a, b) => {
      const aCatchAll = a.includes("[...");
      const bCatchAll = b.includes("[...");
      if (aCatchAll !== bCatchAll) return aCatchAll ? 1 : -1;
      const aLiterals = a.split("/").filter((s) => s && !s.startsWith("[")).length;
      const bLiterals = b.split("/").filter((s) => s && !s.startsWith("[")).length;
      if (bLiterals !== aLiterals) return bLiterals - aLiterals;
      return b.length - a.length;
    });
  return cachedDynamicPermissionPatterns;
}

function getRequiredPermissionsForPath(pathname: string): PermissionCode[] | undefined {
  const normalized = normalizeRoutePath(pathname);

  // Try exact match first (using hasOwnProperty so prototype keys cannot match)
  if (Object.prototype.hasOwnProperty.call(PAGE_PERMISSIONS, normalized)) {
    return PAGE_PERMISSIONS[normalized];
  }

  // Try matching dynamic route patterns sorted by specificity (single-param before catch-all)
  for (const pattern of getDynamicPermissionPatterns()) {
    if (matchesRoutePattern(normalized, pattern)) {
      return PAGE_PERMISSIONS[pattern];
    }
  }

  return undefined;
}

/**
 * PermissionProvider
 *
 * Provides permission checking utilities throughout the app.
 * Must be placed inside providers that have access to auth state.
 *
 * @example
 * // In layout
 * <PermissionProvider>
 *   <App />
 * </PermissionProvider>
 *
 * // In component
 * const { hasPermission } = usePermissions();
 * if (hasPermission('users.create')) { ... }
 */
export function PermissionProvider({ children }: PermissionProviderProps) {
  const permissions = useAppStore((state) => state.permissions);
  const roles = useAppStore((state) => state.roles);
  const user = useAppStore((state) => state.user);

  const roleNames = useMemo(() => {
    return roles.map((r) => r.roleName);
  }, [roles]);

  const isPlatformSuperUser = useMemo(
    () => hasPlatformSuperUserAccess(user, permissions, roles),
    [permissions, roles, user],
  );

  const isTenantSuperUser = useMemo(() => hasTenantSuperUserAccess(user, roles), [roles, user]);

  // Backward-compatibility: isSuperUser aliases isPlatformSuperUser
  const isSuperUser = isPlatformSuperUser;

  const hasPermission = useCallback(
    (permission: PermissionCode): boolean => {
      if (isPlatformSuperUser) {
        return true;
      }
      return checkPermission(permissions, permission);
    },
    [permissions, isPlatformSuperUser],
  );

  const hasAnyPermission = useCallback(
    (requiredPermissions: PermissionCode[]): boolean => {
      if (isPlatformSuperUser) {
        return true;
      }
      return checkAnyPermission(permissions, requiredPermissions);
    },
    [permissions, isPlatformSuperUser],
  );

  const hasAllPermissions = useCallback(
    (requiredPermissions: PermissionCode[]): boolean => {
      if (isPlatformSuperUser) {
        return true;
      }
      return checkAllPermissions(permissions, requiredPermissions);
    },
    [permissions, isPlatformSuperUser],
  );

  const canAccessPage = useCallback(
    (path: string): boolean => {
      if (isPlatformSuperUser) {
        return true;
      }

      const requiredPermissions = getRequiredPermissionsForPath(path);

      // Strictly fail-closed for unmapped routes (`undefined`).
      if (requiredPermissions === undefined) {
        return false;
      }

      // Explicitly declared non-privileged route (`[]`).
      if (requiredPermissions.length === 0) {
        return true;
      }

      return checkAllPermissions(permissions, requiredPermissions);
    },
    [permissions, isPlatformSuperUser],
  );

  const value = useMemo(
    () => ({
      permissions,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
      canAccessPage,
      roleNames,
      isPlatformSuperUser,
      isTenantSuperUser,
      isSuperUser,
    }),
    [
      permissions,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
      canAccessPage,
      roleNames,
      isPlatformSuperUser,
      isTenantSuperUser,
      isSuperUser,
    ],
  );

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

/**
 * usePermissions Hook
 *
 * Provides permission checking utilities for RBAC.
 *
 * @example
 * const { hasPermission, hasAnyPermission, canAccessPage, isSuperUser } = usePermissions();
 *
 * if (hasPermission('users.create')) {
 *   // Show create button
 * }
 *
 * if (canAccessPage('/system/users')) {
 *   // Allow access
 * }
 */
export function usePermissions(): PermissionContextType {
  const context = useContext(PermissionContext);

  if (context === undefined) {
    throw new Error("usePermissions must be used within a PermissionProvider");
  }

  return context;
}

/**
 * PermissionGate Component
 *
 * Conditionally renders children based on permissions.
 *
 * @example
 * <PermissionGate permission="users.create">
 *   <Button>Create User</Button>
 * </PermissionGate>
 *
 * <PermissionGate permissions={['users.update', 'users.delete']} requireAll={false}>
 *   <ActionsMenu />
 * </PermissionGate>
 */
interface PermissionGateProps {
  /**
   * Single permission to check
   */
  permission?: PermissionCode;

  /**
   * Multiple permissions to check
   */
  permissions?: PermissionCode[];

  /**
   * If true, requires ALL permissions. If false, requires ANY permission.
   * Default: false (any permission)
   */
  requireAll?: boolean;

  /**
   * Content to render if permission check passes
   */
  children: React.ReactNode;

  /**
   * Optional fallback content if permission check fails
   */
  fallback?: React.ReactNode;
}

export function PermissionGate({
  permission,
  permissions,
  requireAll = false,
  children,
  fallback = null,
}: PermissionGateProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions();

  let allowed = false;

  if (permission) {
    allowed = hasPermission(permission);
  } else if (permissions && permissions.length > 0) {
    allowed = requireAll ? hasAllPermissions(permissions) : hasAnyPermission(permissions);
  } else {
    // No permissions specified, allow by default
    allowed = true;
  }

  return <>{allowed ? children : fallback}</>;
}
