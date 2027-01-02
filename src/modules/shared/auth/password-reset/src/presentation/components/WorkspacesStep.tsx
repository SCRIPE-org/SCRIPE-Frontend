"use client";

import * as React from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { StepDots } from "./StepDots";
import { WorkspaceCheckCard } from "./WorkspaceCheckCard";
import type { UsePasswordRecoveryViewModelReturn } from "../viewmodels/usePasswordRecoveryViewModel";

interface WorkspacesStepProps {
  vm: UsePasswordRecoveryViewModelReturn;
  totalSteps?: number;
  showStepDots?: boolean;
}

/**
 * Shared multi-tenant workspace picker for both `/forgot-password` and `/reset-password`.
 */
export function WorkspacesStep({ vm, totalSteps = 5, showStepDots = true }: WorkspacesStepProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-1 flex-col">
      <h1>{t("auth.forgotPickWorkspaceTitle")}</h1>
      <p className="sub">{t("auth.forgotPickWorkspaceSubtitle")}</p>

      {showStepDots && <StepDots current={4} total={totalSteps} />}

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-[12.5px] text-[var(--ink3)]">
          {vm.selectedWorkspaces.length} / {vm.workspaces.length} {t("auth.workspacesSelected")}
        </span>
        <Button
          type="button"
          variant="ghost"
          onClick={vm.allSelected ? vm.deselectAllWorkspaces : vm.selectAllWorkspaces}
          className="h-auto p-0 text-[12.5px] font-semibold text-[var(--lime-text)] hover:bg-transparent hover:opacity-80"
        >
          {vm.allSelected ? t("auth.deselectAll") : t("auth.selectAll")}
        </Button>
      </div>

      <div className="recovery-ws-list mt-3">
        {vm.workspaces.map((w) => (
          <WorkspaceCheckCard
            key={w.tenantId}
            workspace={w}
            isSelected={vm.selectedWorkspaces.some((s) => s.tenantId === w.tenantId)}
            onToggle={vm.toggleWorkspace}
          />
        ))}
      </div>

      <div className="recovery-spacer" />

      <Button
        type="button"
        onClick={vm.confirmWorkspaceSelection}
        disabled={!vm.canConfirmWorkspaces || vm.isLoading}
        loading={vm.isLoading}
        className="btn-lime"
      >
        {vm.selectedWorkspaces.length === vm.workspaces.length
          ? t("auth.resetAllWorkspaces")
          : t("auth.resetSelectedWorkspaces").replace(
              "{{count}}",
              String(vm.selectedWorkspaces.length),
            )}
      </Button>
    </div>
  );
}
