"use client";

/**
 * AdaptiveSearchPalette — Global Command Palette (`Cmd/Ctrl+K`, `SCRIPE-823` / `SCRIPE-836`).
 *
 * Completely independent of `layout/nexus/*`:
 *  - Reuses `@core/navigation/search` (`buildSearchIndex`), `@core/common/keyboard-shortcuts`
 *    (`isCommandSearchShortcut` via layout-invariant `e.code === "KeyK"` for EN & AR keyboards),
 *    and `@core/ui/command` primitives.
 *  - When search query is empty, surfaces tenant/user-scoped Recent Pages (`scr_pref_recent_pages`)
 *    validated against live authorized items + Quick Workspace Switch at the top of the list.
 *  - Supports live workspace switching, route navigation, and start-page actions.
 */

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "@core/routing/navigation";
import { Check, ChevronRight, Clock, Home, RotateCcw, SlidersHorizontal } from "lucide-react";
import { buildSearchIndex, type SearchableItem } from "@core/navigation/search";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useI18n } from "@core/providers/i18n-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useAppStore } from "@core/store/useAppStore";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";
import type { WorkspaceGroup } from "@core/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@core/ui/command";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { useRailStartPageToggle } from "@core/navigation/presentation/hooks/useRailStartPageToggle";
import { isSameAdaptiveDestination, normalizeAdaptivePath } from "./adaptive-nav-model";
import { MAX_RECENT_PAGES, readRecentPages, recordRecentPage } from "./adaptive-shell-preferences";
import type { OptionalWorkspaceContext } from "./use-adaptive-shell-runtime";

export interface AdaptiveSearchPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspace: OptionalWorkspaceContext;
  onSwitchWorkspace?: (workspaceKey: string) => void;
}

export function AdaptiveSearchPalette({
  open,
  onOpenChange,
  workspace,
  onSwitchWorkspace,
}: AdaptiveSearchPaletteProps) {
  const { t, language, direction } = useI18n();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const { activeTenantId } = useAdminContext();
  const userId = useAppStore((s) => s.user?.id ?? s.user?.username ?? null);
  const cachedWorkspaces = useNavigationStore((s) => s.workspaces);
  const routeDescriptors = useNavigationStore((s) => s.routeDescriptors);
  const navContextKey = useNavigationStore((s) => s.contextKey);
  const recordRecentWorkspace = useNavigationStore((s) => s.recordRecentWorkspace);
  const [searchQuery, setSearchQuery] = useState("");

  const workspaceGroups = workspace?.workspaceGroups ?? [];
  const activeWorkspace = workspace?.activeWorkspace ?? null;
  const activeRootItem = workspace?.activeRootItem ?? null;
  const rootMenuItems = workspace?.rootMenuItems ?? [];

  const startPageAction = useRailStartPageToggle({
    activeWorkspace,
    activeRootItem,
    rootMenuItems,
    pathname,
    language,
    t,
  });

  const searchableItems = buildSearchIndex({
    workspaceGroups,
    cachedWorkspaces,
    routeDescriptors,
    language,
    t,
  });

  const itemsByNormalizedHref = new Map<string, SearchableItem>();
  for (const item of searchableItems) {
    const normalized = normalizeAdaptivePath(item.href);
    const existing = itemsByNormalizedHref.get(normalized);
    if (!existing || (existing.kind === "workspace" && item.kind === "page")) {
      itemsByNormalizedHref.set(normalized, item);
    }
  }

  const groupedItems = new Map<string, SearchableItem[]>();
  for (const item of searchableItems) {
    const existing = groupedItems.get(item.groupName);
    if (existing) {
      existing.push(item);
    } else {
      groupedItems.set(item.groupName, [item]);
    }
  }

  const isQueryEmpty = searchQuery.trim().length === 0;
  const unlockedWorkspaces = workspaceGroups.filter((ws) => !ws.isLocked);
  const recentItems = isQueryEmpty
    ? readRecentPages(activeTenantId, userId)
        .map((entry) => itemsByNormalizedHref.get(normalizeAdaptivePath(entry.href)))
        .filter(
          (item): item is SearchableItem =>
            item !== undefined && !isSameAdaptiveDestination(item.href, pathname),
        )
        .slice(0, MAX_RECENT_PAGES)
    : [];

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSearchQuery("");
    }
    onOpenChange(nextOpen);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isCommandSearchShortcut(e)) {
        e.preventDefault();
        if (open) {
          setSearchQuery("");
        }
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const handleSelect = (item: SearchableItem) => {
    recordRecentPage({
      tenantId: activeTenantId,
      userId,
      href: item.href,
      label: item.titleSegments.join(" / "),
      workspaceKey: item.workspaceKey,
    });
    workspace?.setActiveWorkspace(item.workspaceKey);
    if (item.rootItemId) {
      workspace?.setActiveRootItemId(item.rootItemId);
    }
    if (navContextKey) {
      recordRecentWorkspace(navContextKey, item.workspaceKey);
    }
    if (!isSameAdaptiveDestination(item.href, pathname)) {
      startRoutingProgress();
      router.push(item.href);
    }
    handleDialogOpenChange(false);
  };

  const handleQuickSwitchWorkspace = (ws: WorkspaceGroup) => {
    if (navContextKey) {
      recordRecentWorkspace(navContextKey, ws.workspaceKey);
    }
    handleDialogOpenChange(false);
    if (activeWorkspace?.workspaceKey === ws.workspaceKey) {
      return;
    }
    if (onSwitchWorkspace) {
      onSwitchWorkspace(ws.workspaceKey);
      return;
    }
    workspace?.setActiveWorkspace(ws.workspaceKey);
    const targetHref = ws.effectiveHomeRoute || ws.homeRoute;
    if (targetHref && !isSameAdaptiveDestination(targetHref, pathname)) {
      startRoutingProgress();
      router.push(targetHref);
    }
  };

  return (
    <CommandDialog open={open} onOpenChange={handleDialogOpenChange} label={t("nav.search")}>
      <CommandInput
        value={searchQuery}
        onValueChange={setSearchQuery}
        placeholder={t("nav.search")}
      />
      <CommandList dir={direction}>
        <CommandEmpty>{t("common.noResultsFound")}</CommandEmpty>

        {isQueryEmpty && recentItems.length > 0 && (
          <CommandGroup
            data-testid="adaptive-palette-recent-pages"
            heading={<bdi>{t("chrome.adaptiveShell.recentPagesGroup")}</bdi>}
          >
            {recentItems.map((item) => (
              <CommandItem
                key={`recent-${item.id}`}
                value={`recent:${item.href}:${item.searchValue}`}
                onSelect={() => handleSelect(item)}
                className="flex cursor-pointer items-center gap-2.5"
              >
                <Clock className="h-4 w-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-start">
                  {item.titleSegments.map((segment, index) => (
                    <React.Fragment key={`recent-${item.id}-seg-${index}`}>
                      {index > 0 && (
                        <span className="mx-1 text-nx-ink-3" aria-hidden="true">
                          /
                        </span>
                      )}
                      <bdi>{segment}</bdi>
                    </React.Fragment>
                  ))}
                </span>
                <span className="hidden max-w-[160px] shrink-0 truncate font-mono text-[11px] text-nx-ink-3 sm:inline">
                  <bdi dir="ltr">{item.href}</bdi>
                </span>
                <ChevronRight
                  className="ms-auto h-3.5 w-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
                  aria-hidden="true"
                />
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {isQueryEmpty && unlockedWorkspaces.length > 0 && (
          <CommandGroup
            data-testid="adaptive-palette-quick-workspaces"
            heading={<bdi>{t("chrome.adaptiveShell.quickWorkspaceSwitchGroup")}</bdi>}
          >
            {unlockedWorkspaces.map((ws) => {
              const wsLabel = ws.getLocalizedName(language);
              const isCurrentWs = activeWorkspace?.workspaceKey === ws.workspaceKey;
              return (
                <CommandItem
                  key={`quick-ws-${ws.workspaceKey}`}
                  value={`quick-ws:${ws.workspaceKey}:${wsLabel}`}
                  data-testid={`adaptive-palette-quick-ws-${ws.workspaceKey}`}
                  onSelect={() => handleQuickSwitchWorkspace(ws)}
                  className="flex cursor-pointer items-center gap-2.5"
                >
                  <DynamicIcon
                    name={ws.workspaceIcon || "Layers"}
                    className="h-4 w-4 shrink-0 text-nx-ink-2"
                  />
                  <span className="min-w-0 flex-1 truncate text-start">
                    <bdi>{wsLabel}</bdi>
                  </span>
                  {isCurrentWs && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-nx-accent">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t("common.active")}</span>
                    </span>
                  )}
                  <ChevronRight
                    className="ms-auto h-3.5 w-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {startPageAction.kind !== "hidden" && (
          <CommandGroup heading={<bdi>{t("chrome.paletteActionsGroup")}</bdi>}>
            {startPageAction.kind === "settable" && (
              <CommandItem
                value={`action:set-start-page:${startPageAction.workspaceName}:${startPageAction.currentPageName}`}
                disabled={startPageAction.isPending}
                onSelect={() => {
                  void startPageAction.onSetAsStartPage();
                  handleDialogOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-2.5"
              >
                <Home className="h-4 w-4 shrink-0 text-nx-ink-2" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-start">
                  <bdi>
                    {t("chrome.setAsStartPage", {
                      workspace: startPageAction.workspaceName,
                    })}
                  </bdi>
                </span>
              </CommandItem>
            )}
            {startPageAction.kind === "current_custom" && (
              <CommandItem
                value={`action:reset-start-page:${startPageAction.workspaceName}`}
                disabled={startPageAction.isPending}
                onSelect={() => {
                  void startPageAction.onResetStartPage();
                  handleDialogOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-2.5"
              >
                <RotateCcw className="h-4 w-4 shrink-0 text-nx-ink-2" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-start">
                  <bdi>{t("chrome.resetStartPage")}</bdi>
                </span>
              </CommandItem>
            )}
            <CommandItem
              value={`action:manage-start-pages:${startPageAction.workspaceName}`}
              onSelect={() => {
                if (!isSameAdaptiveDestination("/account/preferences", pathname)) {
                  startRoutingProgress();
                  router.push("/account/preferences");
                }
                handleDialogOpenChange(false);
              }}
              className="flex cursor-pointer items-center gap-2.5"
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-nx-ink-2" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-start">
                <bdi>{t("chrome.manageStartPages")}</bdi>
              </span>
            </CommandItem>
          </CommandGroup>
        )}

        {Array.from(groupedItems.entries()).map(([groupName, items]) => (
          <CommandGroup key={groupName} heading={<bdi>{groupName}</bdi>}>
            {items.map((item) => (
              <CommandItem
                key={item.id}
                value={item.searchValue}
                onSelect={() => handleSelect(item)}
                className="flex cursor-pointer items-center gap-2.5"
              >
                <DynamicIcon name={item.iconName} className="h-4 w-4 shrink-0 text-nx-ink-2" />
                <span className="min-w-0 flex-1 truncate text-start">
                  {item.titleSegments.map((segment, index) => (
                    <React.Fragment key={`${item.id}-seg-${index}`}>
                      {index > 0 && (
                        <span className="mx-1 text-nx-ink-3" aria-hidden="true">
                          /
                        </span>
                      )}
                      <bdi>{segment}</bdi>
                    </React.Fragment>
                  ))}
                </span>
                <span className="hidden max-w-[160px] shrink-0 truncate font-mono text-[11px] text-nx-ink-3 sm:inline">
                  <bdi dir="ltr">{item.href}</bdi>
                </span>
                <ChevronRight
                  className="ms-auto h-3.5 w-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
                  aria-hidden="true"
                />
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
