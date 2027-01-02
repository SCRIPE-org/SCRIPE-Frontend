"use client";

import * as React from "react";
import { Building2, Check } from "lucide-react";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { useI18n } from "@core/providers/i18n-provider";
import Image from "@core/routing/image";
import type { WorkspaceOption } from "../viewmodels/usePasswordRecoveryViewModel";

interface WorkspaceCheckCardProps {
  workspace: WorkspaceOption;
  isSelected: boolean;
  onToggle: (w: WorkspaceOption) => void;
}

/**
 * Selectable frosted Auth Campus workspace card for multi-tenant password recovery.
 */
export function WorkspaceCheckCard({ workspace, isSelected, onToggle }: WorkspaceCheckCardProps) {
  const { t } = useI18n();
  const resolvedLogoUrl = useResolvedFileUrl(workspace.logoUrl);

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={() => onToggle(workspace)}
      aria-pressed={isSelected}
      className={cn("recovery-ws-card", isSelected && "selected")}
    >
      <span className={cn("recovery-ws-check", isSelected && "checked")} aria-hidden="true">
        {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>

      <span className="recovery-ws-avatar" aria-hidden="true">
        {workspace.logoUrl && resolvedLogoUrl ? (
          <Image src={resolvedLogoUrl} alt={workspace.tenantName} fill className="object-cover" />
        ) : (
          <Building2 className="h-4 w-4" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold text-[var(--ink)]">
          {workspace.tenantName}
        </span>
        {workspace.isPlatformUser && (
          <span className="block text-[11.5px] text-[var(--ink3)]">
            {t("auth.workspaceSelection.platform")}
          </span>
        )}
      </span>
    </Button>
  );
}
