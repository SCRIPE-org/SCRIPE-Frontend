"use client";

/**
 * HubFavoritesBar — Dedicated Favorites Row Before Workspace Grid (`SCRIPE-824` / `V05.1 S03`).
 *
 * Renders pinned authorized workspaces in an accessible wrapping / responsive multi-column
 * container (zero silent `:nth-child` hiding, zero mandatory horizontal scroll trap) with
 * a `View all (N)` / `Done` filter toggle (`aria-pressed`) and sibling unpin controls.
 */

import React from "react";
import { Star } from "lucide-react";
import type { WorkspaceGroup } from "@core/navigation/domain/entities/WorkspaceGroup";
import { useI18n } from "@core/providers/i18n-provider";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { cn } from "@core/common/utils";
import { buildWorkspaceVesselStyle } from "./workspace-hue";
import styles from "./adaptive-hub.module.css";

export interface HubFavoritesBarProps {
  favorites: readonly WorkspaceGroup[];
  language: string;
  onlyFavorites: boolean;
  onToggleOnlyFavorites: () => void;
  onOpenWorkspace: (workspace: WorkspaceGroup) => void;
  onUnpinWorkspace: (workspaceKey: string) => void;
  isPinDisabled: boolean;
  pinLoadingKeys: ReadonlySet<string>;
}

export function HubFavoritesBar({
  favorites,
  language,
  onlyFavorites,
  onToggleOnlyFavorites,
  onOpenWorkspace,
  onUnpinWorkspace,
  isPinDisabled,
  pinLoadingKeys,
}: HubFavoritesBarProps) {
  const { t } = useI18n();

  return (
    <section
      aria-label={t("workspaceHub.favorites.title")}
      data-testid="hub-favorites-bar"
      className={styles.favoritesPanel}
    >
      <div className={styles.favoritesTitle}>
        <Star className="h-4 w-4 fill-current text-nx-accent" aria-hidden="true" />
        <span>{t("workspaceHub.favorites.title")}</span>
      </div>

      {favorites.length === 0 ? (
        <p data-testid="hub-favorites-empty" className="m-0 text-xs text-nx-ink-2">
          {t("workspaceHub.favorites.empty")}
        </p>
      ) : (
        <>
          <div className={styles.favoritesList} data-testid="hub-favorites-list">
            {favorites.map((ws) => {
              const label = ws.getLocalizedName(language);
              const isPinBusy = pinLoadingKeys.has(ws.workspaceKey);

              return (
                <div
                  key={ws.workspaceKey}
                  data-testid={`hub-favorite-item-${ws.workspaceKey}`}
                  style={buildWorkspaceVesselStyle(ws.colorHue, ws.colorChroma)}
                  className={styles.favoriteChip}
                >
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace(ws)}
                    className={styles.favoriteOpenBtn}
                  >
                    <span className={styles.favoriteMark} aria-hidden="true">
                      <DynamicIcon name={ws.workspaceIcon || "Layers"} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 truncate">
                      <bdi>{label}</bdi>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed="true"
                    aria-label={t("workspaceHub.pin.unpinWorkspace", { name: label })}
                    disabled={isPinDisabled || isPinBusy}
                    onClick={() => onUnpinWorkspace(ws.workspaceKey)}
                    className={styles.favoritePinBtn}
                  >
                    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={onlyFavorites}
            data-testid="hub-favorites-filter-toggle"
            onClick={onToggleOnlyFavorites}
            className={cn(styles.favoritesToggleBtn, onlyFavorites && styles.favoritesToggleActive)}
          >
            {onlyFavorites
              ? t("workspaceHub.favorites.done")
              : t("workspaceHub.favorites.viewAll", { count: favorites.length })}
          </button>
        </>
      )}
    </section>
  );
}
