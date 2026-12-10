/* eslint-disable @typescript-eslint/no-explicit-any */
// FILE-EXCEPTION: file length
/**
 * Role Permissions Dialog ViewModel
 *
 * Encapsulates all logic for managing role permissions.
 * Following SOLID pattern - single responsibility for permissions logic.
 *
 * Clean Architecture: ViewModel → Repository → Service → API
 * No direct API calls or inline DTOs.
 *
 * GROUPING IS 100% BACKEND-DRIVEN:
 * - getTenantAvailablePermissionsGrouped returns PermissionModuleGroup[] (Module → Category → Permissions)
 * - Zero client-side reduce / useMemo groupBy in this viewmodel
 * - Client-side only: search FILTER (structure-preserving, not grouping)
 *
 * @module roles/presentation/viewmodels
 */
"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { useAppStore } from "@core/store/useAppStore";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import { useOptionalNavigation } from "@core/providers/navigation-provider";
import { syncCurrentSessionAuthorization } from "@core/hooks/use-authorization-sync";
import { SYSTEM_PERMISSIONS, isPlatformSuperAdminUser } from "@core/common/types/permissions";
import { identityContainer } from "@modules/identity/di";
import type { Role } from "../../domain/entities/Role";
import type { Permission, PermissionModuleGroup } from "@modules/identity/core";
import type { PermissionAssignmentJson } from "../../domain/types/PermissionTypes";
import { PermissionScopes } from "../../domain/types/PermissionTypes";
import { qk } from "@core/common/query-keys";
import {
  diffPermissionAssignmentSnapshots,
  extractRolePermissionAssignment,
  normalizeRolePermissionRecordScope,
  normalizeRolePermissionScope,
  snapshotPermissionAssignments,
  type PermissionAssignmentSnapshot,
} from "../../domain/utils/permission-assignment-utils";

// ── Props & Result interfaces ──

/**
 * Interface defining property specifications, keys types, and structural contract rules for use role permissions dialog props.
 */
export interface UseRolePermissionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role | null;
  tenantId?: string;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for use role permissions dialog result.
 */
export interface UseRolePermissionsDialogResult {
  // State
  search: string;
  setSearch: (value: string) => void;
  assignments: Map<string, PermissionAssignmentJson>;
  /** Check if a module card is expanded. */
  isModuleExpanded: (moduleKey: string) => boolean;
  /** Toggle a single module open/closed without affecting others. */
  toggleModule: (moduleKey: string) => void;
  /** Per-module expanded category keys. Record<moduleKey, categoryKey[]>.
   *  Each module's inner accordion reads only its own slice. */
  expandedGroups: Record<string, string[]>;
  /** Update one module's open categories without touching any other module. */
  setModuleExpanded: (moduleKey: string, openKeys: string[]) => void;

  // Data — backend-grouped, client-search-filtered (NO client-side groupBy)
  groupedModules: PermissionModuleGroup[];
  totalCount: number;
  selectedCount: number;
  isLoading: boolean;
  adminCount: number;
  changesCount: { added: number; removed: number; modified: number };
  isDirty: boolean;
  allowAllTenants: boolean;
  isPermissionLocked: boolean;
  isReadOnly: boolean;
  lockReason?: string;

  // Actions
  toggle: (code: string) => void;
  updateAssignment: (code: string, assignment: PermissionAssignmentJson) => void;
  toggleGroup: (codes: string[]) => void;
  expandAll: () => void;
  collapseAll: () => void;
  save: () => void;
  bulkUpdateScope: (scope: string) => void;
  bulkScopeValue: string;
  setBulkScopeValue: (scope: string) => void;
  isSaving: boolean;

  // Helpers
  getName: (p: Permission) => string;
  isChecked: (code: string) => boolean;
  getGroupStats: (codes: string[]) => {
    count: number;
    total: number;
    allChecked: boolean;
    someChecked: boolean;
  };
}

/**
 * React hook/ViewModel orchestrating state and data flows for role permissions dialog.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useRolePermissionsDialog({
  open,
  onOpenChange,
  role,
  tenantId,
}: UseRolePermissionsDialogProps): UseRolePermissionsDialogResult {
  const { t, language } = useI18n();
  const { toast, info: toastInfo } = useEnhancedToast();
  const queryClient = useQueryClient();
  const nav = useOptionalNavigation();
  const user = useAppStore((s) => s.user);
  const userTenantId = useActiveTenantIdSafe();
  const isPlatformSuperAdmin = isPlatformSuperAdminUser(user);
  const canViewTenants = usePermission(SYSTEM_PERMISSIONS.TENANTS_VIEW);
  const canManagePermissions = usePermission(SYSTEM_PERMISSIONS.ROLES_MANAGE_PERMISSIONS);

  const roleId = role?.id ?? null;
  const roleTenantId = role?.tenantId ?? null;
  const isPermissionLocked = Boolean(role?.isPermissionLocked);
  const isReadOnly = isPermissionLocked || !canManagePermissions;
  const lockReason = isPermissionLocked
    ? t("roles.permissionLockedDescription")
    : !canManagePermissions
      ? t("roles.readOnlyPermissionsHint")
      : undefined;

  const [search, setSearch] = useState("");
  const [assignments, setAssignments] = useState<Map<string, PermissionAssignmentJson>>(new Map());
  const [initialSnapshot, setInitialSnapshot] = useState<Map<string, PermissionAssignmentSnapshot>>(
    new Map(),
  );
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Record<string, string[]>>({});
  const [bulkScopeValue, setBulkScopeValue] = useState<string>("");

  // Track which role we have already initialized assignments for
  const [initializedRoleId, setInitializedRoleId] = useState<string | null>(null);

  // ── Reset state when dialog closes ──
  useEffect(() => {
    if (!open) {
      queueMicrotask(() => {
        setSearch("");
        setAssignments(new Map());
        setInitialSnapshot(new Map());
        setExpandedModules(new Set());
        setExpandedGroups({});
        setBulkScopeValue("");
        setInitializedRoleId(null);
      });
    }
  }, [open]);

  // ── Effective Tenant Scope Resolution ──
  // If tenantId was explicitly passed, use it; otherwise fall back to role's tenantId.
  const effectiveTenantId = tenantId || roleTenantId || null;
  const dialogScopeKey = effectiveTenantId || userTenantId || "platform";
  const isTenantRole = Boolean(effectiveTenantId || userTenantId);
  const allowAllTenants = !isTenantRole;
  const useCrossTenantEndpoint = Boolean(
    effectiveTenantId &&
    (isPlatformSuperAdmin || (effectiveTenantId !== userTenantId && canViewTenants)),
  );

  // ── Fetch available permissions GROUPED from backend ──
  // Cross-tenant/platform admins query `/Tenants/{id}/permissions/grouped`;
  // own-tenant admins without `tenants.view` query `/roles/current-tenant/available-permissions/grouped`.
  const { data: rawTenantPermissionGroups = [], isLoading: loadingTenant } = useQuery({
    queryKey: [
      "tenant-permissions-grouped",
      useCrossTenantEndpoint ? effectiveTenantId : (userTenantId ?? "platform"),
    ],
    queryFn: () => {
      if (useCrossTenantEndpoint && effectiveTenantId) {
        return identityContainer.roleRepository.getTenantAvailablePermissionsGrouped(
          effectiveTenantId,
        );
      }
      return identityContainer.roleRepository.getCurrentTenantAvailablePermissionsGrouped();
    },
    enabled: open,
  });

  const tenantPermissionGroups = useMemo((): PermissionModuleGroup[] => {
    if (!isTenantRole) return rawTenantPermissionGroups;
    return rawTenantPermissionGroups
      .map((mg) => ({
        ...mg,
        categories: mg.categories
          .map((cat) => ({
            ...cat,
            permissions: cat.permissions.filter(
              (p) => (p as { platformOnly?: boolean }).platformOnly !== true,
            ),
          }))
          .filter((cat) => cat.permissions.length > 0),
      }))
      .filter((mg) => mg.categories.length > 0);
  }, [isTenantRole, rawTenantPermissionGroups]);

  // Flat permission list derived from groups (for toggle/lookup logic only)
  const allPermissions = useMemo((): Permission[] => {
    return tenantPermissionGroups.flatMap((m) => m.categories.flatMap((c) => c.permissions));
  }, [tenantPermissionGroups]);

  // ── Fetch role's current permissions ──
  const { data: rolePermissions = [], isLoading: loadingRole } = useQuery({
    queryKey: ["role-permissions", roleId, dialogScopeKey],
    queryFn: async () => {
      if (!roleId) return [];
      return identityContainer.roleRepository.getRolePermissions(roleId);
    },
    enabled: open && !!roleId,
  });

  // ── Blast Radius: Count of Admins holding this role ──
  const { data: adminCount = 0 } = useQuery({
    queryKey: ["role-admin-count", roleId, dialogScopeKey],
    queryFn: () => (roleId ? identityContainer.roleRepository.getAdminCount(roleId) : 0),
    enabled: open && !!roleId,
  });

  // ── Initialize assignments from role's permissions (once per role) ──
  useEffect(() => {
    if (!open || !roleId) return;
    if (loadingRole || loadingTenant) return;
    if (initializedRoleId === roleId) return;

    const validCodes = new Map<string, string>(); // code → id
    allPermissions.forEach((p) => validCodes.set(p.code, p.id));

    const newAssignments = new Map<string, PermissionAssignmentJson>();
    const groupsWithSelection = new Set<string>();

    rolePermissions.forEach((rp: any) => {
      const code = rp.permissionCode || rp.PermissionCode || rp.code || rp.Code;
      if (!code) return;
      const parsed = extractRolePermissionAssignment(rp, validCodes.get(code) || "");
      if (!parsed) return;

      newAssignments.set(parsed.code, parsed.assignment);

      const permissionDef = allPermissions.find((p) => p.code === code);
      if (permissionDef) {
        const mod = permissionDef.module || "General";
        const cat = permissionDef.category || permissionDef.resource || "General";
        groupsWithSelection.add(`${mod}-${cat}`);
      }
    });

    const perModuleExpanded: Record<string, string[]> = {};
    const modulesWithSelection = new Set<string>();
    groupsWithSelection.forEach((key) => {
      const dashIdx = key.indexOf("-");
      const mod = dashIdx !== -1 ? key.slice(0, dashIdx) : key;
      perModuleExpanded[mod] = [...(perModuleExpanded[mod] ?? []), key];
      modulesWithSelection.add(mod);
    });

    queueMicrotask(() => {
      setAssignments(newAssignments);
      setInitialSnapshot(snapshotPermissionAssignments(newAssignments));
      setExpandedModules(new Set(modulesWithSelection));
      setExpandedGroups(perModuleExpanded);
      setInitializedRoleId(roleId);
    });
  }, [
    open,
    roleId,
    allPermissions,
    rolePermissions,
    loadingRole,
    loadingTenant,
    initializedRoleId,
  ]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!roleId) throw new Error("No role selected");
      if (isReadOnly) throw new Error(lockReason || t("roles.readOnlyPermissionsHint"));

      const idByCode = new Map(allPermissions.map((p) => [p.code, p.id]));
      const missingCodes: string[] = [];
      const permissions: Array<{
        permissionId: string;
        scopeOverride: string | null;
        recordScope: string | null;
        restrictedFields: string[];
      }> = [];

      for (const [code, a] of assignments.entries()) {
        const permId = a.permissionId || idByCode.get(code) || "";
        if (!permId) {
          missingCodes.push(code);
          continue;
        }
        permissions.push({
          permissionId: permId,
          scopeOverride: normalizeRolePermissionScope(a.scopeOverride, allowAllTenants) ?? null,
          recordScope: normalizeRolePermissionRecordScope(a.recordScope) ?? null,
          restrictedFields: a.restrictedFields ?? [],
        });
      }

      if (missingCodes.length > 0) {
        throw new Error(t("roles.permissionsMissingIdsError", { codes: missingCodes.join(", ") }));
      }

      await identityContainer.roleRepository.assignPermissions(roleId, {
        permissions,
      });
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["role-permissions", roleId] });
      queryClient.invalidateQueries({ queryKey: ["rolePermissions", roleId] });
      queryClient.invalidateQueries({ queryKey: ["role", roleId] });
      queryClient.invalidateQueries({ queryKey: qk.roles.all });
      if (roleId) {
        queryClient.invalidateQueries({ queryKey: qk.roles.workspaceEntries(roleId) });
      }
      try {
        await syncCurrentSessionAuthorization({
          queryClient,
          refreshNavigation: nav?.refreshNavigation,
          targetTenantId: effectiveTenantId,
        });
      } catch {
        // Non-fatal: permission assignment succeeded even if background auth sync fails
      }
      toast({ title: t("role.permissionsSaved") });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      if (isSudoCancelledError(error)) {
        toastInfo?.({
          title: t("profile.sudo.cancelledTitle"),
          description: t("profile.sudo.cancelledDescription"),
        });
        return;
      }
      toast({
        title: t("role.permissionsSaveError"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Toggle handlers
  const toggle = (code: string) => {
    if (isReadOnly) return;
    setAssignments((prev) => {
      const next = new Map(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        const permission = allPermissions.find((p) => p.code === code);
        if (permission) {
          next.set(code, {
            permissionId: permission.id,
            scopeOverride: undefined,
            restrictedFields: [],
          });
        }
      }
      return next;
    });
  };

  const updateAssignment = (code: string, assignment: PermissionAssignmentJson) => {
    if (isReadOnly) return;
    setAssignments((prev) => {
      const next = new Map(prev);
      next.set(code, {
        ...assignment,
        scopeOverride: normalizeRolePermissionScope(assignment.scopeOverride, allowAllTenants),
        recordScope: normalizeRolePermissionRecordScope(assignment.recordScope),
      });
      return next;
    });
  };

  const toggleGroup = (codes: string[]) => {
    if (isReadOnly) return;
    const allSelected = codes.every((c) => assignments.has(c));
    setAssignments((prev) => {
      const next = new Map(prev);
      codes.forEach((c) => {
        if (allSelected) {
          next.delete(c);
        } else {
          if (!next.has(c)) {
            const permission = allPermissions.find((p) => p.code === c);
            if (permission) {
              next.set(c, {
                permissionId: permission.id,
                scopeOverride: undefined,
                restrictedFields: [],
              });
            }
          }
        }
      });
      return next;
    });
  };

  // ── Per-module expand state updater ──
  const setModuleExpanded = (moduleKey: string, openKeys: string[]) => {
    setExpandedGroups((prev) => ({ ...prev, [moduleKey]: openKeys }));
  };

  // ── Toggle a single module open/closed (manual — no Radix interference) ──
  const toggleModule = (moduleKey: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleKey)) {
        next.delete(moduleKey);
      } else {
        next.add(moduleKey);
      }
      return next;
    });
  };

  const isModuleExpanded = (moduleKey: string) => expandedModules.has(moduleKey);

  // Expand / Collapse ALL — controls both module-level AND category-level
  const expandAll = () => {
    const allModuleKeys = new Set(tenantPermissionGroups.map((m) => m.module));
    const perModule: Record<string, string[]> = {};
    tenantPermissionGroups.forEach((m) => {
      perModule[m.module] = m.categories.map((c) => `${m.module}-${c.category}`);
    });
    setExpandedModules(allModuleKeys);
    setExpandedGroups(perModule);
  };

  const collapseAll = () => {
    setExpandedModules(new Set());
    setExpandedGroups({});
  };

  const bulkUpdateScope = (scope: string) => {
    if (isReadOnly) return;
    if (!allowAllTenants && scope.toLowerCase() === PermissionScopes.AllTenants) {
      return;
    }
    const scopeValue = normalizeRolePermissionScope(scope, allowAllTenants);
    setAssignments((prev) => {
      const next = new Map(prev);
      Array.from(next.keys()).forEach((key) => {
        const current = next.get(key)!;
        next.set(key, { ...current, scopeOverride: scopeValue });
      });
      return next;
    });
  };

  // ── Client-side SEARCH FILTER only — preserves group structure from backend ──
  // This is NOT a grouping operation. It's a UI filter that keeps the Module→Category→Permission
  // tree intact while hiding non-matching items. The hierarchy itself comes from the backend.
  const groupedModules = useMemo((): PermissionModuleGroup[] => {
    if (!search.trim()) return tenantPermissionGroups;

    const q = search.toLowerCase();
    return tenantPermissionGroups
      .map((moduleGroup) => ({
        ...moduleGroup,
        categories: moduleGroup.categories
          .map((categoryGroup) => ({
            ...categoryGroup,
            permissions: categoryGroup.permissions.filter((p) => {
              const name = p.getLocalizedName(language);
              return name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
            }),
          }))
          .filter((c) => c.permissions.length > 0),
      }))
      .filter((m) => m.categories.length > 0);
  }, [tenantPermissionGroups, search, language]);

  // Helpers
  const getName = (p: Permission) => p.getLocalizedName(language);
  const isChecked = (code: string) => assignments.has(code);

  const getGroupStats = (codes: string[]) => {
    const count = codes.filter((c) => assignments.has(c)).length;
    return {
      count,
      total: codes.length,
      allChecked: count === codes.length,
      someChecked: count > 0 && count < codes.length,
    };
  };

  const changesCount = useMemo(
    () => diffPermissionAssignmentSnapshots(assignments, initialSnapshot),
    [assignments, initialSnapshot],
  );

  const isDirty = changesCount.added > 0 || changesCount.removed > 0 || changesCount.modified > 0;

  return {
    // State
    search,
    setSearch,
    assignments,
    isModuleExpanded,
    toggleModule,
    expandedGroups,
    setModuleExpanded,

    // Data — backend-grouped, client-search-filtered
    groupedModules,
    totalCount: allPermissions.length,
    selectedCount: assignments.size,
    isLoading: loadingTenant || loadingRole,
    adminCount,
    changesCount,
    isDirty,
    allowAllTenants,
    isPermissionLocked,
    isReadOnly,
    lockReason,

    // Actions
    toggle,
    updateAssignment,
    toggleGroup,
    expandAll,
    collapseAll,
    bulkUpdateScope,
    bulkScopeValue,
    setBulkScopeValue,
    save: () => saveMutation.mutate(),
    isSaving: saveMutation.isPending,

    // Helpers
    getName,
    isChecked,
    getGroupStats,
  };
}
