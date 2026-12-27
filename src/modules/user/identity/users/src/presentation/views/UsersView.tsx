/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps, unused-imports/no-unused-vars */
// FILE-EXCEPTION: file length
/**
 * Users View
 *
 * Main view component for user management using GenericCrudView.
 * Clean implementation following the ProductView pattern.
 */
"use client";

import { useState, useCallback, useMemo } from "react";
import { GenericCrudView, CellDate, CellStatusDot } from "@core/crud";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import { User } from "../../domain/entities/User";
import { useUsersViewModel } from "../viewmodels/useUsersViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermissions } from "@core/providers/permission-provider";
import { useAppStore } from "@core/store/useAppStore";

import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { cn } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  UserCheck,
  Shield,
  ShieldCheck,
  Trash2,
  Pencil,
  Eye,
  Settings,
  ArrowRightLeft,
  ShieldAlert,
  Crown,
  Users,
  Mail,
} from "lucide-react";
import { ResetPasswordDialog } from "../components/UserRoleDialogs";
import { ResetUserMfaDialog } from "../components/ResetUserMfaDialog";
import { ManageRolesDialog } from "../components/ManageRolesDialog";
import { UserTransferDialog } from "../components/UserTransferDialog";
import { AssignToGroupDialog } from "@modules/identity/core";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@core/ui/tooltip";
import { useModuleLocales } from "@core/hooks/use-module-locales";

interface UsersViewProps {
  /** Optional tenant ID to show users for a specific tenant */
  tenantId?: string;
}

/**
 * Presentation UI component rendering the users view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function UsersView({ tenantId }: UsersViewProps = {}) {
  useModuleLocales(() => import("../../../locales"), "user");
  const { t, language } = useI18n();
  const { isPlatformSuperUser } = usePermissions();
  const currentUser = useAppStore((state) => state.user);

  // Role/Password dialog state (declared prior to ViewModel so dialog password policy scopes to the selected user's tenant)
  const [selectedUserForAction, setSelectedUserForAction] = useState<User | null>(null);

  // Use current-tenant users if not platform super user (Tenant User mode)
  // Platform Super Users outside drill-down use the standard endpoint
  const {
    vm,
    getConfigBase,
    handleDelete,
    handleToggleActive,
    handleAssignRole,
    handleRemoveRole,
    handleResetPassword,
    handleResetMfa,
    handleImpersonate,
    isAssigningRole,
    isRemovingRole,
    isResettingPassword,
    isResettingMfa,
    isImpersonating,
    handleTransfer,
    isTransferring,
    handleTransferProtection,
    isTransferringProtection,
    handleBulkActivate,
    handleBulkDeactivate,
    handleBulkDelete,
    handleResendSetupEmail,
    isResendingSetupEmail,
  } = useUsersViewModel({
    useMyTenant: !isPlatformSuperUser,
    tenantId,
  });

  const configBase = getConfigBase();

  const [manageRolesDialogOpen, setManageRolesDialogOpen] = useState(false);
  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false);
  const [resetMfaDialogOpen, setResetMfaDialogOpen] = useState(false);
  const [assignToGroupDialogOpen, setAssignToGroupDialogOpen] = useState(false);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);

  // Bulk state
  const [selectedBulkUserIds, setSelectedBulkUserIds] = useState<string[]>([]);
  const [bulkAssignToGroupDialogOpen, setBulkAssignToGroupDialogOpen] = useState(false);

  // Dialog handlers
  const handleOpenManageRoles = useCallback((user: User) => {
    setSelectedUserForAction(user);
    setManageRolesDialogOpen(true);
  }, []);

  const handleOpenResetPassword = useCallback((user: User) => {
    setSelectedUserForAction(user);
    setResetPasswordDialogOpen(true);
  }, []);

  const handleOpenResetMfa = useCallback((user: User) => {
    setSelectedUserForAction(user);
    setResetMfaDialogOpen(true);
  }, []);

  const handleOpenAssignToGroup = useCallback((user: User) => {
    setSelectedUserForAction(user);
    setAssignToGroupDialogOpen(true);
  }, []);

  const onResetPasswordSubmit = useCallback(
    async (reason?: string) => {
      if (!selectedUserForAction) return;
      await handleResetPassword(selectedUserForAction.id, reason);
    },
    [handleResetPassword, selectedUserForAction],
  );

  const onResetMfaSubmit = useCallback(
    async (request: import("../../domain/entities/UserRequests").ResetUserMfaRequest) => {
      if (!selectedUserForAction) return;
      await handleResetMfa(selectedUserForAction.id, request);
    },
    [handleResetMfa, selectedUserForAction],
  );

  // Configuration for the generic view
  const handleOpenTransfer = useCallback((user: User) => {
    setSelectedUserForAction(user);
    setTransferDialogOpen(true);
  }, []);

  const onTransferSubmit = useCallback(
    async (
      userId: string,
      request: import("../../domain/entities/UserRequests").TransferUserRequest,
    ) => {
      try {
        await handleTransfer(userId, request);
        setTransferDialogOpen(false);
      } catch {
        // Toast / Sudo cancellation handled by transferMutation.onError
      }
    },
    [handleTransfer],
  );

  // Configuration for the generic view
  const config: CrudConfig<User> = useMemo(
    () => ({
      tableId: tenantId ? `user.users.${tenantId}` : "user.users",
      titleKey: "user.title",
      subtitleKey: "user.description",
      resource: "users", // Checks permissions (users.view, users.create, etc.)
      integratedToolbar: true,
      columns: [
        {
          key: "username",
          label: t("user.username"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, user: User) => (
            <div className="flex items-center gap-2">
              <span className={cn(!user.username && "text-nx-ink-3")}>
                {user.username || "—"}
              </span>
              {user.hasGuardianProtection && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0 p-0"
                        aria-label={t("guardian.protectedUserTooltip")}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {user.isSuperUser ? (
                          <Crown className="h-4 w-4 text-warning" aria-hidden="true" />
                        ) : (
                          <Shield className="h-4 w-4 text-info" aria-hidden="true" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("guardian.protectedUserTooltip")}</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          ),
        },
        {
          key: "name",
          label: t("user.name"),
          sortable: true,
          priority: "secondary",
          render: (_val: unknown, user: User) => (
            <span className={cn(!user.displayName && "text-nx-ink-3")}>
              {user.displayName || "—"}
            </span>
          ),
        },
        {
          key: "email",
          label: t("user.email"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, user: User) =>
            user.email ? (
              <a href={`mailto:${user.email}`} className="text-sm text-nx-accent hover:underline">
                <bdi dir="ltr">{user.email}</bdi>
              </a>
            ) : (
              <span className="text-nx-ink-2">-</span>
            ),
        },
        {
          key: "roles",
          label: t("user.roles"),
          priority: "secondary",
          render: (_val: unknown, user: User) => {
            const roles = user.getLocalizedRoles(language);
            return (
              <div className="flex flex-wrap gap-1">
                {roles.length > 0 ? (
                  roles.map((roleName, index) => (
                    <Badge key={`${index}-${roleName}`} variant="outline" className="text-xs">
                      {roleName}
                    </Badge>
                  ))
                ) : (
                  <span className="text-nx-ink-2">-</span>
                )}
              </div>
            );
          },
        },
        {
          key: "groups",
          label: t("user.groups"),
          priority: "detail",
          render: (_val: unknown, user: User) => {
            const groups = user.getLocalizedGroups(language);
            return (
              <div className="flex flex-wrap gap-1">
                {groups.length > 0 ? (
                  groups.map((groupName, index) => (
                    <Badge key={`${index}-${groupName}`} variant="secondary" className="text-xs">
                      {groupName}
                    </Badge>
                  ))
                ) : (
                  <span className="text-nx-ink-2">-</span>
                )}
              </div>
            );
          },
        },
        {
          key: "isActive",
          label: t("user.status"),
          sortable: true,
          priority: "core",
          render: (value: boolean, user: User) => (
            <div className="flex flex-wrap items-center gap-1.5">
              <CellStatusDot
                label={value ? t("common.active") : t("common.inactive")}
                tone={value ? "success" : "neutral"}
              />
              {user?.needsAccountSetup && (
                <Badge variant="warning" className="whitespace-nowrap">
                  {t("user.pendingSetup")}
                </Badge>
              )}
              {!user?.needsAccountSetup && user?.mustChangePassword && (
                <Badge variant="outline" className="whitespace-nowrap">
                  {t("user.passwordChangeRequiredBadge")}
                </Badge>
              )}
            </div>
          ),
        },
        {
          key: "createdAt",
          label: t("user.createdAt"),
          sortable: true,
          priority: "detail",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
      ],
      // Spread configBase with defaults to satisfy required fields
      entityTypeKey: "identity.user",
      stickyActions: true,
      dataExchange: { entityKey: "identity.user" },
      createFields: configBase.createFields || [],
      editFields: configBase.editFields || [],
      createInitialValues: configBase.createInitialValues,
      editInitialValues: configBase.editInitialValues,
      getItemDisplayName: configBase.getItemDisplayName,
      permissions: configBase.permissions,
      deleteService: configBase.deleteService,
      getActions: (vmInstance: any, tFn: any, handleDeleteFn: any): CrudAction<User>[] => {
        const isProtectedUser = currentUser?.isProtected;

        const actions: CrudAction<User>[] = [
          {
            label: tFn("common.view"),
            onClick: (item: User) => vmInstance.openViewModal(item),
            variant: "ghost" as const,
            icon: <Eye className="h-4 w-4" aria-hidden="true" />,
          },
          {
            label: tFn("common.edit"),
            onClick: (item: User) => vmInstance.openEditModal(item),
            variant: "ghost" as const,
            icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
            show: (item: User) =>
              !item.hasGuardianProtection || currentUser?.id === item.id || !!tenantId,
          },
          {
            label: tFn("user.impersonate"),
            onClick: (item: User) => handleImpersonate(item.id),
            variant: "ghost" as const,
            icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_IMPERSONATE,
            show: (item: User) =>
              !item.hasGuardianProtection || currentUser?.id === item.id || !!tenantId,
          },
          {
            label: tFn("user.transfer"),
            onClick: (item: User) => handleOpenTransfer(item),
            variant: "ghost" as const,
            icon: <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_TRANSFER,
            show: (item: User) => !item.hasGuardianProtection || currentUser?.id === item.id,
          },
          // Transfer Protection: shown if the logged in user is the protected user OR if viewing a specific tenant's users (upper user)
          ...(() => {
            if (!isProtectedUser && !tenantId) return [];
            return [
              {
                label: tFn("user.transferProtection"),
                onClick: (item: User) => handleTransferProtection(item.id),
                variant: "ghost" as const,
                icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
                requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
                // Only show for users who are NOT the protected one and are editable
                show: (item: User) => item.id !== currentUser?.id && item.canModify,
                confirmTitle: tFn("user.transferProtection"),
                confirmDescription: tFn("user.transferProtectionDesc"),
                confirmVariant: "warning" as const,
                confirmButtonText: tFn("common.confirm"),
              },
            ];
          })(),
          {
            label: tFn("user.toggleStatus"),
            onClick: (item: User) => handleToggleActive(item.id, !item.isActive),
            variant: "ghost" as const,
            icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
            // Cannot toggle status if they are protected (even upper user shouldn't deactivate the last super user)
            show: (item: User) => !item.hasGuardianProtection,
          },
          {
            label: tFn("user.role.manageTitle"),
            onClick: (item: User) => handleOpenManageRoles(item),
            variant: "ghost" as const,
            icon: <Shield className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_ASSIGN_ROLES,
            show: (item: User) =>
              !item.hasGuardianProtection || currentUser?.id === item.id || !!tenantId,
          },
          {
            label: tFn("user.sendPasswordResetLink"),
            onClick: (item: User) => handleOpenResetPassword(item),
            variant: "ghost" as const,
            className: "text-warning hover:text-warning/90",
            icon: <Settings className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_RESET_PASSWORD,
            show: (item: User) =>
              !item.hasGuardianProtection || currentUser?.id === item.id || !!tenantId,
          },
          {
            label: tFn("user.resetMfa"),
            onClick: (item: User) => handleOpenResetMfa(item),
            variant: "ghost" as const,
            className: "text-warning hover:text-warning/90",
            icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
            show: (item: User) =>
              !item.hasGuardianProtection || currentUser?.id === item.id || !!tenantId,
          },
          {
            label: tFn("userGroups.assignToGroup"),
            onClick: (item: User) => handleOpenAssignToGroup(item),
            variant: "ghost" as const,
            icon: <Users className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_VIEW,
            show: (item: User) => !item.hasGuardianProtection || !!tenantId,
          },
          {
            label: tFn("user.resendSetupEmail"),
            onClick: (item: User) => handleResendSetupEmail(item.id),
            variant: "ghost" as const,
            icon: <Mail className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
            // Only show for users who haven't activated their account yet
            show: (item: User) => item.needsAccountSetup,
            confirmTitle: tFn("user.resendSetupEmail"),
            confirmDescription: (item: User) => {
              const label = item.displayName || item.username;
              const target = item.email ? `${label} (${item.email})` : label;
              return tFn("user.resendSetupEmailDesc", { name: target });
            },
            confirmVariant: "default" as const,
            confirmButtonText: tFn("common.send"),
          },
          {
            label: tFn("common.delete"),
            onClick: (item: User) => handleDeleteFn?.(item),
            variant: "ghost" as const,
            className: "text-destructive hover:text-destructive/90",
            icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
            requiredPermission: SYSTEM_PERMISSIONS.USERS_DELETE,
            // Cannot delete protected user ever, and must satisfy canModify
            show: (item: User) => !item.hasGuardianProtection && item.canModify,
          },
        ];

        return actions;
      },
      enableBulkActions: true,
      bulkActions: [
        {
          label: t("common.activate"),
          icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
          onClick: async (ids: string[]) => {
            await handleBulkActivate(ids);
          },
          variant: "outline" as const,
        },
        {
          label: t("common.deactivate"),
          icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
          onClick: async (ids: string[]) => {
            await handleBulkDeactivate(ids);
          },
          variant: "outline" as const,
        },
        {
          label: t("userGroups.assignToGroup"),
          icon: <Users className="h-4 w-4" aria-hidden="true" />,
          onClick: async (ids: string[]) => {
            setSelectedBulkUserIds(ids);
            setBulkAssignToGroupDialogOpen(true);
          },
          variant: "outline" as const,
          requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_VIEW,
        },
        {
          label: t("common.delete"),
          icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
          onClick: async (ids: string[]) => {
            await handleBulkDelete(ids);
          },
          variant: "destructive" as const,
          requiresConfirmation: true,
        },
      ],
    }),
    [
      t,
      vm,
      handleDelete,
      configBase,
      handleToggleActive,
      handleOpenManageRoles,
      handleOpenResetPassword,
      handleOpenResetMfa,
      handleOpenAssignToGroup,
      handleResendSetupEmail,
      handleImpersonate,
      handleOpenTransfer,
      handleTransferProtection,
      language,
      handleBulkActivate,
      handleBulkDeactivate,
      handleBulkDelete,
    ],
  );

  return (
    <>
      <GenericCrudView viewModel={vm} config={config} />

      {/* Bulk Assign to Group Dialog */}
      {bulkAssignToGroupDialogOpen && (
        <AssignToGroupDialog
          open={bulkAssignToGroupDialogOpen}
          onOpenChange={(open) => {
            if (!open) {
              setBulkAssignToGroupDialogOpen(false);
              setSelectedBulkUserIds([]);
            }
          }}
          userIds={selectedBulkUserIds}
          mode="user"
          tenantId={tenantId}
          useMyTenant={!isPlatformSuperUser && !tenantId}
        />
      )}

      {/* Role Management Dialog */}
      <ManageRolesDialog
        open={manageRolesDialogOpen}
        onOpenChange={setManageRolesDialogOpen}
        user={selectedUserForAction}
        tenantId={tenantId}
      />

      <ResetPasswordDialog
        open={resetPasswordDialogOpen}
        onOpenChange={setResetPasswordDialogOpen}
        user={selectedUserForAction}
        onResetPassword={onResetPasswordSubmit}
        isLoading={isResettingPassword}
      />

      <ResetUserMfaDialog
        open={resetMfaDialogOpen}
        onOpenChange={setResetMfaDialogOpen}
        user={selectedUserForAction}
        onResetMfa={onResetMfaSubmit}
        isLoading={isResettingMfa}
      />

      <UserTransferDialog
        open={transferDialogOpen}
        onOpenChange={setTransferDialogOpen}
        user={selectedUserForAction}
        onTransfer={onTransferSubmit}
        isTransferring={isTransferring}
      />

      {/* Assign to Group Dialog */}
      <AssignToGroupDialog
        open={assignToGroupDialogOpen}
        onOpenChange={setAssignToGroupDialogOpen}
        mode="user"
        userId={selectedUserForAction?.id}
        userName={selectedUserForAction?.displayName}
        tenantId={selectedUserForAction?.tenantId || tenantId}
        useMyTenant={!isPlatformSuperUser && !tenantId}
      />
    </>
  );
}
