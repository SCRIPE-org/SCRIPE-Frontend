"use client";

/**
 * HubRecentWorkspaces — V05.1 Recently Opened Workspaces Panel (`SCRIPE-824`).
 *
 * Displays up to 6 authorized, tenant+actor-scoped recently opened workspaces with localized
 * relative timestamps (`Intl.RelativeTimeFormat`) and adaptive desktop/tablet/mobile grids.
 */

import React from "react";
import { Clock } from "lucide-react";
import type { WorkspaceGroup } from "@core/navigation/domain/entities/WorkspaceGroup";
import { useI18n } from "@core/providers/i18n-provider";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { resolveIntlLocale } from "@core/common/utils";
import { buildWorkspaceVesselStyle } from "./workspace-hue";
import styles from "./adaptive-hub.module.css";

export interface HubRecentWorkspaceEntry {
  workspace: WorkspaceGroup;
  workspaceKey: string;
  openedAt: number | null;
}

export interface HubRecentWorkspacesProps {
  entries: readonly HubRecentWorkspaceEntry[];
  language: string;
  onOpenWorkspace: (workspace: WorkspaceGroup) => void;
}

function formatRelativeOpenedAt(openedAt: number | null, language: string): string | null {
  if (!openedAt || !Number.isFinite(openedAt)) return null;
  const diffSeconds = Math.round((openedAt - Date.now()) / 1000);
  if (typeof Intl === "undefined" || typeof Intl.RelativeTimeFormat !== "function") return null;

  const rtf = new Intl.RelativeTimeFormat(resolveIntlLocale(language), { numeric: "auto" });
  const abs = Math.abs(diffSeconds);
  if (abs < 60) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), "hour");
  return rtf.format(Math.round(diffSeconds / 86400), "day");
}

export function HubRecentWorkspaces({
  entries,
  language,
  onOpenWorkspace,
}: HubRecentWorkspacesProps) {
  const { t } = useI18n();

  return (
    <section
      aria-label={t("workspaceHub.sections.recent")}
      data-testid="hub-recent-workspaces-strip"
      className={styles.recentPanel}
    >
      <div className={styles.recentTitle}>
        <Clock className="h-4 w-4 text-nx-ink-2" aria-hidden="true" />
        <span>{t("workspaceHub.recent.title")}</span>
      </div>

      {entries.length === 0 ? (
        <p data-testid="hub-recent-empty" className="m-0 text-xs text-nx-ink-2">
          {t("workspaceHub.recent.empty")}
        </p>
      ) : (
        <div className={styles.recentList}>
          {entries.map((entry) => {
            const label = entry.workspace.getLocalizedName(language);
            const relTime = formatRelativeOpenedAt(entry.openedAt, language);

            return (
              <button
                key={entry.workspaceKey}
                type="button"
                data-testid={`hub-recent-item-${entry.workspaceKey}`}
                style={buildWorkspaceVesselStyle(
                  entry.workspace.colorHue,
                  entry.workspace.colorChroma,
                )}
                onClick={() => onOpenWorkspace(entry.workspace)}
                className={styles.recentItemBtn}
              >
                <span className={styles.favoriteMark} aria-hidden="true">
                  <DynamicIcon
                    name={entry.workspace.workspaceIcon || "Layers"}
                    className="h-4 w-4"
                  />
                </span>
                <span className="min-w-0 flex-1 truncate">
                  <bdi>{label}</bdi>
                </span>
                {relTime && (
                  <span className={styles.recentMetaTime}>
                    <bdi>{relTime}</bdi>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
