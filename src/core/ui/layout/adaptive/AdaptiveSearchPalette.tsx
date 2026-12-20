"use client";

/**
 * AdaptiveSearchPalette — Global Command Palette (`Cmd/Ctrl+K`, `SCRIPE-823`).
 *
 * Completely independent of `layout/nexus/*`:
 *  - Reuses `@core/navigation/search` (`buildSearchIndex`), `@core/common/keyboard-shortcuts`
 *    (`isCommandSearchShortcut` via layout-invariant `e.code === "KeyK"` for EN & AR keyboards),
 *    and `@core/ui/command` primitives.
 *  - Supports live workspace switching, route navigation, and start-page actions.
 */

import React, { useEffect } from "react";
import { usePathname, useRouter } from "@core/routing/navigation";
import { ChevronRight, Home, RotateCcw, SlidersHorizontal } from "lucide-react";
import { buildSearchIndex, type SearchableItem } from "@core/navigation/search";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useI18n } from "@core/providers/i18n-provider";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";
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
import { isSameAdaptiveDestination } from "./adaptive-nav-model";
import type { OptionalWorkspaceContext } from "./use-adaptive-shell-runtime";

export interface AdaptiveSearchPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspace: OptionalWorkspaceContext;
}

export function AdaptiveSearchPalette({
  open,
  onOpenChange,
  workspace,
}: AdaptiveSearchPaletteProps) {
  const { t, language, direction } = useI18n();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const cachedWorkspaces = useNavigationStore((s) => s.workspaces);
  const routeDescriptors = useNavigationStore((s) => s.routeDescriptors);
  const navContextKey = useNavigationStore((s) => s.contextKey);
  const recordRecentWorkspace = useNavigationStore((s) => s.recordRecentWorkspace);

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

  const groupedItems = new Map<string, SearchableItem[]>();
  for (const item of searchableItems) {
    const existing = groupedItems.get(item.groupName);
    if (existing) {
      existing.push(item);
    } else {
      groupedItems.set(item.groupName, [item]);
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isCommandSearchShortcut(e)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const handleSelect = (item: SearchableItem) => {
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
    onOpenChange(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} label={t("nav.search")}>
      <CommandInput placeholder={t("nav.search")} />
      <CommandList dir={direction}>
        <CommandEmpty>{t("common.noResultsFound")}</CommandEmpty>

        {startPageAction.kind !== "hidden" && (
          <CommandGroup heading={<bdi>{t("chrome.paletteActionsGroup")}</bdi>}>
            {startPageAction.kind === "settable" && (
              <CommandItem
                value={`action:set-start-page:${startPageAction.workspaceName}:${startPageAction.currentPageName}`}
                disabled={startPageAction.isPending}
                onSelect={() => {
                  void startPageAction.onSetAsStartPage();
                  onOpenChange(false);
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
                  onOpenChange(false);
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
                onOpenChange(false);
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
