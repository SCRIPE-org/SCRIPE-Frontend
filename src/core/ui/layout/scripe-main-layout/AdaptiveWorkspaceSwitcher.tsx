"use client";

/**
 * AdaptiveWorkspaceSwitcher — Brand Identity & Searchable Workspace Selector (`SCRIPE-823`).
 *
 * Implements V04 S02 `05-workspace-search.png` on real SCRIPE contracts:
 *  - Official SCRIPE SVG logo (`/brand/app-logo.svg` or active `tenantLogoUrl`) + `BRAND.name`.
 *  - Popover lists real `workspaceGroups` from `useWorkspace()` (0 synthetic options, 0 S03 Hub).
 *  - Auto-mounts live search `<Input>` when `workspaces.length >= 6` with empty state + keyboard
 *    `ArrowDown`/`ArrowUp`/`Home`/`End`/`Escape` traversal + `<bdi dir="ltr">` hint.
 *  - Selecting an unlocked workspace triggers live `switchWorkspace(ws.workspaceKey)`;
 *    selecting a locked workspace displays contextual feedback and opens `WorkspaceUpgradeDialog`.
 *  - Includes authorized link to `/hub` Launchpad.
 */

import React, { useCallback, useRef, useState } from "react";
import Image from "@core/routing/image";
import Link from "@core/routing/link";
import { usePathname } from "@core/routing/navigation";
import { ArrowLeft, Check, ChevronDown, Compass, Lock, Pin, PinOff, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { Input } from "@core/ui/input";
import { Skeleton } from "@core/ui/skeleton";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { useI18n } from "@core/providers/i18n-provider";
import { useTenantBranding } from "@core/providers/tenant-branding-provider";
import { BRAND } from "@core/config/branding";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { toast } from "@core/hooks/use-enhanced-toast";
import { cn, resolveBilingualLabel } from "@core/common/utils";
import type { WorkspaceGroup } from "@core/navigation";
import { isInTabRouteNavigation } from "./adaptive-nav-model";
import styles from "./scripe-main-layout.module.css";

const SEARCH_THRESHOLD = 6;

export interface AdaptiveWorkspaceSwitcherProps {
  workspaces: readonly WorkspaceGroup[];
  activeWorkspace: WorkspaceGroup | null;
  onSwitchWorkspace: (workspaceKey: string) => void;
  onSelectLockedWorkspace?: (workspace: WorkspaceGroup) => void;
  /** Optional pin toggle handler matching NexusAppLauncher (`togglePin`). */
  onTogglePin?: (workspaceKey: string) => Promise<unknown> | void;
  /** True when inside a non-primary module workspace with an accessible Admin workspace. */
  canGoBackToAdmin?: boolean;
  /** Navigates back to the user's primary Admin workspace. */
  onGoBackToAdmin?: () => void;
  /** When true, renders only the workspace selector button (for tablet/mobile drawer header). */
  compact?: boolean;
  /** True while navigation and workspace catalogs are loading. */
  isLoading?: boolean;
  onNavigate?: () => void;
}

export function AdaptiveWorkspaceSwitcher({
  workspaces,
  activeWorkspace,
  onSwitchWorkspace,
  onSelectLockedWorkspace,
  onTogglePin,
  canGoBackToAdmin = false,
  onGoBackToAdmin,
  compact = false,
  isLoading = false,
  onNavigate,
}: AdaptiveWorkspaceSwitcherProps) {
  const { language, t } = useI18n();
  const pathname = usePathname() ?? "/";
  const { vectorLogoUrl, logoUrl: tenantLogoUrl, hasCustomLogo } = useTenantBranding();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pinningKey, setPinningKey] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const logoSrc =
    vectorLogoUrl ||
    (hasCustomLogo ? tenantLogoUrl : null) ||
    (tenantLogoUrl && tenantLogoUrl !== "/brand/app-logo-1024.png" ? tenantLogoUrl : null) ||
    "/brand/app-logo.svg";
  const activeLabel = activeWorkspace
    ? activeWorkspace.getLocalizedName(language)
    : t("chrome.allWorkspaces");

  const showSearch = workspaces.length >= SEARCH_THRESHOLD;
  const trimmedQuery = query.trim().toLowerCase();

  const sortedWorkspaces = [...workspaces].sort((a, b) => {
    if (a.isPinned && b.isPinned) {
      const aOrder = a.pinSortOrder ?? Infinity;
      const bOrder = b.pinSortOrder ?? Infinity;
      return aOrder !== bOrder
        ? aOrder - bOrder
        : (a.workspaceSortOrder ?? 0) - (b.workspaceSortOrder ?? 0);
    }
    if (a.isPinned) return -1;
    if (b.isPinned) return 1;
    return (a.workspaceSortOrder ?? 0) - (b.workspaceSortOrder ?? 0);
  });

  const filteredWorkspaces = trimmedQuery
    ? sortedWorkspaces.filter((ws) => {
        const en = (ws.workspaceNameEn || "").toLowerCase();
        const ar = (ws.workspaceNameAr || "").toLowerCase();
        const key = (ws.workspaceKey || "").toLowerCase();
        return en.includes(trimmedQuery) || ar.includes(trimmedQuery) || key.includes(trimmedQuery);
      })
    : sortedWorkspaces;

  const handleToggleWorkspacePin = useCallback(
    async (wsKey: string, event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      if (!onTogglePin || pinningKey) return;
      setPinningKey(wsKey);
      try {
        await onTogglePin(wsKey);
      } catch {
        toast({
          title: t("common.error"),
          description: t("nav.pinToggleFailed"),
          variant: "destructive",
        });
      } finally {
        setPinningKey(null);
      }
    },
    [onTogglePin, pinningKey, t],
  );

  const handleSelectWorkspace = useCallback(
    (ws: WorkspaceGroup) => {
      setOpen(false);
      setQuery("");
      if (ws.isLocked) {
        const name = resolveBilingualLabel(
          ws.workspaceNameEn || ws.workspaceKey,
          ws.workspaceNameAr || ws.workspaceNameEn || ws.workspaceKey,
          language,
        );
        toast({
          title: t("chrome.workspaceLockedToast.title", { name }),
          description: t("chrome.workspaceLockedToast.description"),
        });
        onSelectLockedWorkspace?.(ws);
        return;
      }

      if (activeWorkspace?.workspaceKey === ws.workspaceKey) {
        onNavigate?.();
        return;
      }

      onSwitchWorkspace(ws.workspaceKey);
      onNavigate?.();
    },
    [
      activeWorkspace?.workspaceKey,
      language,
      onNavigate,
      onSelectLockedWorkspace,
      onSwitchWorkspace,
      t,
    ],
  );

  const handleMenuKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    const container = listRef.current;
    if (!container) return;

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    const options = Array.from(container.querySelectorAll<HTMLElement>('[data-ws-option="true"]'));
    if (options.length === 0) return;

    const isSearchInputActive = document.activeElement?.tagName === "INPUT";
    const currentIdx = options.findIndex((el) => el === document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = options[currentIdx < 0 ? 0 : (currentIdx + 1) % options.length];
      next?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev =
        options[currentIdx <= 0 ? options.length - 1 : (currentIdx - 1) % options.length];
      prev?.focus();
    } else if (event.key === "Home" && !isSearchInputActive) {
      event.preventDefault();
      options[0]?.focus();
    } else if (event.key === "End" && !isSearchInputActive) {
      event.preventDefault();
      options[options.length - 1]?.focus();
    }
  }, []);

  const selectorPopover = (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={`${activeLabel} — ${t("chrome.adaptiveShell.switchWorkspace")}`}
          data-testid={
            compact ? "adaptive-drawer-workspace-switcher" : "adaptive-workspace-switcher"
          }
          className={cn(styles.workspaceTrigger, compact && "w-full justify-between px-2.5")}
        >
          <span className={styles.workspaceTriggerLabel}>{activeLabel}</span>
          <ChevronDown
            className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        data-nav-chrome="dark"
        data-testid="adaptive-workspace-menu"
        onKeyDown={handleMenuKeyDown}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          triggerRef.current?.focus();
        }}
        className={cn(styles.flyoutPanel, styles.darkChrome, "w-72 p-2")}
      >
        <div className={styles.flyoutTitle}>{t("chrome.allWorkspaces")}</div>

        {showSearch && (
          <div className={styles.wsSearchWrap}>
            <Search className={styles.wsSearchIcon} aria-hidden="true" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("chrome.adaptiveShell.searchWorkspaces")}
              aria-label={t("chrome.adaptiveShell.searchWorkspaces")}
              data-testid="adaptive-workspace-search-input"
              className={styles.wsSearchInput}
            />
          </div>
        )}

        <div
          ref={listRef}
          role="menu"
          aria-label={t("chrome.allWorkspaces")}
          className="flex max-h-64 flex-col gap-0.5 overflow-y-auto"
        >
          {filteredWorkspaces.length === 0 ? (
            <div data-testid="adaptive-workspace-empty" className={styles.wsEmpty}>
              {t("chrome.adaptiveShell.noMatchingWorkspaces")}
            </div>
          ) : (
            filteredWorkspaces.map((ws) => {
              const isSelected = activeWorkspace?.workspaceKey === ws.workspaceKey;
              const wsLabel = ws.getLocalizedName(language);
              return (
                <div key={ws.workspaceKey} className="flex items-center gap-0.5">
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    data-ws-option="true"
                    onClick={() => handleSelectWorkspace(ws)}
                    className={cn(
                      styles.flyoutOption,
                      "min-w-0 flex-1",
                      isSelected && styles.flyoutOptionActive,
                    )}
                  >
                    <DynamicIcon name={ws.workspaceIcon || "Layers"} className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{wsLabel}</span>
                    {ws.isLocked ? (
                      <Lock className="ms-auto h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : isSelected ? (
                      <Check className="ms-auto h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : null}
                  </button>
                  {onTogglePin && !ws.isLocked && (
                    <button
                      type="button"
                      aria-pressed={Boolean(ws.isPinned)}
                      aria-disabled={pinningKey === ws.workspaceKey || undefined}
                      onClick={(event) => void handleToggleWorkspacePin(ws.workspaceKey, event)}
                      aria-label={ws.isPinned ? t("shell.launcher.unpin") : t("shell.launcher.pin")}
                      data-testid={`adaptive-workspace-pin-${ws.workspaceKey}`}
                      className={cn(
                        styles.disclosureBtn,
                        "h-8 w-8",
                        ws.isPinned && "text-nx-accent",
                      )}
                    >
                      {ws.isPinned ? (
                        <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className={styles.wsHubDivider}>
          {canGoBackToAdmin && onGoBackToAdmin && (
            <button
              type="button"
              data-testid="adaptive-back-to-admin"
              onClick={() => {
                setOpen(false);
                onGoBackToAdmin();
                onNavigate?.();
              }}
              className={styles.flyoutOption}
            >
              <ArrowLeft className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              <span>{t("chrome.backToAdmin")}</span>
            </button>
          )}
          <Link
            href="/hub"
            onClick={(event) => {
              if (isInTabRouteNavigation(event, "/hub", pathname)) {
                setOpen(false);
                startRoutingProgress();
                onNavigate?.();
              }
            }}
            className={styles.flyoutOption}
          >
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("chrome.hub")}</span>
          </Link>
        </div>

        <div className={styles.flyoutFooterHint}>
          <bdi>{t("chrome.adaptiveShell.keyboardNavHint")}</bdi>
        </div>
      </PopoverContent>
    </Popover>
  );

  if (compact) {
    if (isLoading && workspaces.length === 0) {
      return (
        <Skeleton
          shape="control"
          data-testid="adaptive-drawer-workspace-switcher-skeleton"
          className="h-10 w-full rounded-[10px]"
        />
      );
    }
    return selectorPopover;
  }

  return (
    <>
      <Link
        href="/hub"
        aria-label={`${BRAND.name} ${t("chrome.hub")}`}
        onClick={(event) => {
          if (isInTabRouteNavigation(event, "/hub", pathname)) {
            startRoutingProgress();
            onNavigate?.();
          }
        }}
        className={styles.brandLink}
      >
        <Image
          src={logoSrc}
          alt={`${BRAND.name} ${t("chrome.logo")}`}
          width={34}
          height={30}
          unoptimized
          className={styles.brandMark}
        />
        <span className={styles.wordmark}>{BRAND.name}</span>
      </Link>
      {isLoading && workspaces.length === 0 ? (
        <>
          <span className={styles.brandDivider} aria-hidden="true" />
          <Skeleton
            shape="control"
            data-testid="adaptive-workspace-switcher-skeleton"
            className="h-9 w-36 rounded-[10px]"
          />
        </>
      ) : (
        workspaces.length > 0 && (
          <>
            <span className={styles.brandDivider} aria-hidden="true" />
            {selectorPopover}
          </>
        )
      )}
    </>
  );
}
