"use client";

import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import type { User } from "../../domain/entities/User";
import { GenericSelect } from "@core/crud/components/generic-select";
import { appLogger } from "@/core/common/logger";
import { useSudoStore } from "@core/store/useSudoStore";
import { useUserTransferViewModel } from "../viewmodels/useUserTransferViewModel";

// Special value to represent "System" tenant (null ID = Super User)
const SYSTEM_TENANT_VALUE = "__SYSTEM__";

interface UserTransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onTransfer: (
    userId: string,
    request: import("../../domain/entities/UserRequests").TransferUserRequest,
  ) => Promise<void>;
  isTransferring: boolean;
}

/**
 * Presentation UI component rendering the user transfer dialog.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function UserTransferDialog({
  open,
  onOpenChange,
  user,
  onTransfer,
  isTransferring,
}: UserTransferDialogProps) {
  const vm = useUserTransferViewModel();
  const { t, handleTenantSearch, handleRoleSearch } = vm;

  // targetTenantId can be:
  // - "" (no selection)
  // - "__SYSTEM__" (System tenant = promote to super user)
  // - "actual-tenant-id" (regular tenant)
  const [targetTenantId, setTargetTenantId] = useState<string>("");
  const [targetRoleId, setTargetRoleId] = useState<string>("");

  // Helpers
  const isSystemTenantSelected = targetTenantId === SYSTEM_TENANT_VALUE;
  const hasTenantSelected = targetTenantId !== "";

  // Reset state when dialog opens
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setTargetTenantId("");
      setTargetRoleId("");
    }
  }

  // Reset role when tenant changes
  const [prevTargetTenantId, setPrevTargetTenantId] = useState(targetTenantId);
  if (targetTenantId !== prevTargetTenantId) {
    setPrevTargetTenantId(targetTenantId);
    setTargetRoleId("");
  }

  const handleTransfer = async () => {
    if (!user || !targetRoleId || !hasTenantSelected) return;

    appLogger.info("[UserTransferDialog] Transferring user:", {
      userId: user.id,
      targetTenantId: isSystemTenantSelected ? null : targetTenantId,
      targetRoleId,
      isSystemTenant: isSystemTenantSelected,
    });

    try {
      await onTransfer(user.id, {
        // null = System tenant = Super User
        targetTenantId: isSystemTenantSelected ? null : targetTenantId,
        targetRoleId,
      });
      onOpenChange(false);
    } catch {
      // Error / Sudo cancellation handled by useUserOperations
    }
  };

  const handleTenantSearchLocal = useCallback(
    async (query: string) => {
      return await handleTenantSearch(query);
    },
    [handleTenantSearch],
  );

  const handleRoleSearchLocal = useCallback(
    async (query: string) => {
      return await handleRoleSearch(
        query,
        targetTenantId,
        isSystemTenantSelected,
        hasTenantSelected,
      );
    },
    [handleRoleSearch, targetTenantId, isSystemTenantSelected, hasTenantSelected],
  );

  if (!user) return null;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && useSudoStore.getState().modalOpen) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-[425px]"
        onInteractOutside={(e) => {
          if (useSudoStore.getState().modalOpen) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (useSudoStore.getState().modalOpen) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{t("user.transferTitle")}</DialogTitle>
          <DialogDescription>{t("user.transferDesc")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Tenant Selection */}
          <div className="space-y-2">
            <Label id="user-transfer-tenant-label">{t("user.targetTenant")}</Label>
            <GenericSelect
              aria-labelledby="user-transfer-tenant-label"
              options={[]}
              type="searchable"
              searchType="server"
              placeholder={t("user.selectTenant")}
              searchPlaceholder={t("common.search")}
              onServerSearch={handleTenantSearchLocal}
              onValueChange={(val: string | string[]) => {
                appLogger.info("[UserTransferDialog] Tenant selected:", val);
                setTargetTenantId(val as string);
              }}
              value={targetTenantId}
              disabled={isTransferring}
            />
          </div>

          {/* Role Selection */}
          <div className="space-y-2">
            <Label id="user-transfer-role-label">{t("user.targetRole")}</Label>
            <GenericSelect
              aria-labelledby="user-transfer-role-label"
              key={targetTenantId} // Force re-render/reset when tenant changes
              options={[]}
              type="searchable"
              searchType="server"
              placeholder={t("user.selectRole")}
              searchPlaceholder={t("common.search")}
              onServerSearch={handleRoleSearchLocal}
              onValueChange={(val: string | string[]) => setTargetRoleId(val as string)}
              value={targetRoleId}
              disabled={isTransferring || !hasTenantSelected}
            />
            {!hasTenantSelected && (
              <p className="text-xs text-nx-ink-3">{t("user.selectTenantFirst")}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isTransferring}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleTransfer}
            disabled={isTransferring || !targetRoleId || !hasTenantSelected}
          >
            {t("user.transferConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
