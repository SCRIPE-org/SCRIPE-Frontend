"use client";

/**
 * HubWorkspaceCard — V05.1 Tinted Workspace Card (`.hcard`, `SCRIPE-824`).
 *
 * Features:
 *  - Scoped inline `--wc` (Dark L=0.72) / `--wi` (Light L=0.46) derived dynamically from
 *    backend `WorkspaceGroup` `(colorHue, colorChroma)`.
 *  - Horizontal layout on desktop/tablet and compact 2-column vertical card on mobile (`<=767px`).
 *  - Sibling primary open `<button>` + `44×44px` pin `<button aria-pressed>` (zero nested buttons).
 *  - Real localized subtitle derived from server `effectiveHomeLabel` / `formatHubItemCount`
 *    (zero fabricated prototype copy).
 */

import React from "react";
import { Star } from "lucide-react";
import type { WorkspaceGroup } from "@core/navigation/domain/entities/WorkspaceGroup";
import { useI18n } from "@core/providers/i18n-provider";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { cn } from "@core/common/utils";
import { formatHubItemCount } from "../../utils/hub-plurals";
import { buildWorkspaceVesselStyle } from "./workspace-hue";
import styles from "./adaptive-hub.module.css";

export interface HubWorkspaceCardProps {
  workspace: WorkspaceGroup;
  language: string;
  isPinDisabled: boolean;
  isPinLoading: boolean;
  onOpen: (workspace: WorkspaceGroup) => void;
  onTogglePin: (workspaceKey: string) => void;
}

export function HubWorkspaceCard({
  workspace,
  language,
  isPinDisabled,
  isPinLoading,
  onOpen,
  onTogglePin,
}: HubWorkspaceCardProps) {
  const { t } = useI18n();
  const label = workspace.getLocalizedName(language);
  const homeLabel = workspace.getEffectiveHomeLabel(language);
  const itemsLabel = formatHubItemCount(workspace.accessibleItemCount, language, t);
  const description = homeLabel ? `${homeLabel} · ${itemsLabel}` : itemsLabel;

  const pinLabel = workspace.isPinned
    ? t("workspaceHub.pin.unpinWorkspace", { name: label })
    : t("workspaceHub.pin.pinWorkspace", { name: label });

  return (
    <article
      data-testid="hub-workspace-card"
      data-workspace-key={workspace.workspaceKey}
      style={buildWorkspaceVesselStyle(workspace.colorHue, workspace.colorChroma)}
      className={styles.workspaceCard}
    >
      <button
        type="button"
        onClick={() => onOpen(workspace)}
        aria-label={label}
        className={styles.workspaceCardOpenBtn}
      >
        <span className={styles.workspaceCardMark} aria-hidden="true">
          <DynamicIcon name={workspace.workspaceIcon || "Layers"} className="h-6 w-6" />
        </span>
        <span className={styles.workspaceCardCopy}>
          <span className={styles.workspaceCardName}>
            <bdi>{label}</bdi>
          </span>
          <span className={styles.workspaceCardDesc}>{description}</span>
        </span>
      </button>

      <button
        type="button"
        aria-pressed={workspace.isPinned}
        aria-label={pinLabel}
        title={pinLabel}
        disabled={isPinDisabled || isPinLoading}
        onClick={() => onTogglePin(workspace.workspaceKey)}
        className={styles.workspaceCardPinBtn}
      >
        <Star className={cn("h-4 w-4", workspace.isPinned && "fill-current")} aria-hidden="true" />
      </button>
    </article>
  );
}
