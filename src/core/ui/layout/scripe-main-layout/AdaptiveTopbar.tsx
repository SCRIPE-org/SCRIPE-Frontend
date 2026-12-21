"use client";

/**
 * AdaptiveTopbar — Global Charcoal Identity Block + Surface Controls Header (`SCRIPE-823`).
 *
 * Implements V02 S00 -> V03 S01 -> V04 S02 topbar composition:
 *  - Start zone (`data-nav-chrome="dark"`): mobile drawer toggle (`>=44px`), official SCRIPE
 *    logo + wordmark + searchable workspace switcher (`AdaptiveWorkspaceSwitcher`).
 *  - End controls zone (`bg-nx-surface`, `border-end-start-radius: 14px`):
 *      - Exit Focus Mode button (`Show sidebar`) when Focus Mode is active.
 *      - Explicit Organization/Tenant context pill bound live to `useAdminContext()` +
 *        `TenantContextSwitcherDialog` (retains truncated tenant label on tablet per `UX-GAP-06`).
 *      - Global Search trigger (`<bdi dir="ltr">Ctrl K</bdi>`).
 *      - Notifications bell (when `QueryClientProvider` is active), Language EN/AR switcher,
 *        Light/Dark `NxThemeSwitcher`, and `UserProfileDropdown`.
 */

import React, { useState } from "react";
import dynamic from "@core/routing/dynamic";
import { Building2, ChevronDown, Menu, MoreHorizontal, PanelLeftOpen, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { Skeleton } from "@core/ui/skeleton";
import { LanguageSwitcher } from "@core/ui/layout/common/language-switcher";
import { NxThemeSwitcher } from "@core/ui/layout/common/theme-switcher";
import { useI18n } from "@core/providers/i18n-provider";
import { useSettings } from "@core/providers/settings-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { BRAND } from "@core/config/branding";
import type { WorkspaceGroup } from "@core/navigation";
import { AdaptiveWorkspaceSwitcher } from "./AdaptiveWorkspaceSwitcher";
import type { OptionalPermissionContext } from "./use-adaptive-shell-runtime";
import styles from "./scripe-main-layout.module.css";

const LazyTenantContextSwitcherDialog = dynamic(
  () =>
    import("@core/components/tenant-context").then((m) => ({
      default: m.TenantContextSwitcherDialog,
    })),
  { loading: () => null },
);

const LazyNotificationBell = dynamic(
  () =>
    import("@core/ui/notification").then((m) => ({
      default: m.NotificationBell,
    })),
  { loading: () => <Skeleton shape="control" className="h-9 w-9 rounded-nx-control" /> },
);

const LazyUserProfileDropdown = dynamic(
  () =>
    import("@core/ui/user-profile-dropdown").then((m) => ({
      default: m.UserProfileDropdown,
    })),
  { loading: () => <Skeleton shape="circle" className="h-9 w-9" /> },
);

export interface AdaptiveTopbarProps {
  workspaces: readonly WorkspaceGroup[];
  activeWorkspace: WorkspaceGroup | null;
  onSwitchWorkspace: (workspaceKey: string) => void;
  onSelectLockedWorkspace?: (workspace: WorkspaceGroup) => void;
  onTogglePin?: (workspaceKey: string) => Promise<unknown> | void;
  canGoBackToAdmin?: boolean;
  onGoBackToAdmin?: () => void;
  isFocusMode: boolean;
  onExitFocusMode: () => void;
  isDrawerOpen: boolean;
  onOpenDrawer: () => void;
  mobileToggleRef: React.RefObject<HTMLButtonElement | null>;
  onOpenSearch: () => void;
  permissions: OptionalPermissionContext;
  hasQueryClient: boolean;
  extraActions?: React.ReactNode;
  contextSwitcherOpen?: boolean;
  onContextSwitcherOpenChange?: (open: boolean) => void;
  focusExitRef?: React.RefObject<HTMLButtonElement | null>;
  /** True while workspace/navigation catalogs are still hydrating. */
  isLoading?: boolean;
}

export function AdaptiveTopbar({
  workspaces,
  activeWorkspace,
  onSwitchWorkspace,
  onSelectLockedWorkspace,
  onTogglePin,
  canGoBackToAdmin,
  onGoBackToAdmin,
  isFocusMode,
  onExitFocusMode,
  isDrawerOpen,
  onOpenDrawer,
  mobileToggleRef,
  onOpenSearch,
  permissions,
  hasQueryClient,
  extraActions,
  contextSwitcherOpen,
  onContextSwitcherOpenChange,
  focusExitRef,
  isLoading = false,
}: AdaptiveTopbarProps) {
  const { direction, t } = useI18n();
  const { showNotifications = true } = useSettings();
  const { activeTenantName, isPlatform, isHydrated = true } = useAdminContext();
  const [internalSwitcherOpen, setInternalSwitcherOpen] = useState(false);
  const [mobileUtilitiesOpen, setMobileUtilitiesOpen] = useState(false);
  const isContextLoading = isLoading || !isHydrated;

  const switcherOpen = contextSwitcherOpen ?? internalSwitcherOpen;
  const setSwitcherOpen = onContextSwitcherOpenChange ?? setInternalSwitcherOpen;

  const canSwitchContext = Boolean(
    permissions &&
    (permissions.hasPermission(SYSTEM_PERMISSIONS.TENANTS_DRILL_DOWN) ||
      permissions.hasPermission(SYSTEM_PERMISSIONS.IDENTITY_CONTEXT_SWITCH)),
  );

  const orgLabel = isPlatform ? t("chrome.section.platform") : (activeTenantName ?? BRAND.name);
  const orgRoleMeta = isPlatform
    ? t("chrome.adaptiveShell.platformContext")
    : t("chrome.section.organization");

  return (
    <header className={styles.topbar} data-testid="adaptive-topbar">
      {/* Start Charcoal Brand + Workspace Zone */}
      <div className={styles.brandZone} data-nav-chrome="dark">
        <button
          ref={mobileToggleRef}
          type="button"
          aria-label={t("chrome.adaptiveShell.openNavigation")}
          aria-expanded={isDrawerOpen}
          data-testid="adaptive-mobile-menu-trigger"
          onClick={onOpenDrawer}
          className={styles.mobileMenuTrigger}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <AdaptiveWorkspaceSwitcher
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
          onSwitchWorkspace={onSwitchWorkspace}
          onSelectLockedWorkspace={onSelectLockedWorkspace}
          onTogglePin={onTogglePin}
          canGoBackToAdmin={canGoBackToAdmin}
          onGoBackToAdmin={onGoBackToAdmin}
          isLoading={isLoading}
        />
      </div>

      {/* End Surface Controls Bar */}
      <div className={styles.topControls}>
        {isFocusMode && (
          <button
            ref={focusExitRef}
            type="button"
            data-testid="adaptive-exit-focus"
            onClick={onExitFocusMode}
            className={styles.focusExitBtn}
          >
            <PanelLeftOpen className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t("chrome.adaptiveShell.showSidebar")}</span>
          </button>
        )}

        {/* Explicit Organization / Tenant Scope Context */}
        {isContextLoading ? (
          <div
            aria-hidden="true"
            data-testid="adaptive-context-skeleton"
            className={styles.contextIndicator}
          >
            <Skeleton shape="block" className="h-7 w-7 shrink-0 rounded-md" />
            <span className={styles.contextCopy}>
              <Skeleton shape="text" className="h-3.5 w-24" />
              <Skeleton shape="text" className="mt-1 hidden h-2.5 w-16 lg:block" />
            </span>
          </div>
        ) : canSwitchContext ? (
          <button
            type="button"
            aria-label={`${orgLabel} ${orgRoleMeta}`}
            data-testid="adaptive-context-trigger"
            onClick={() => setSwitcherOpen(true)}
            className={styles.contextTrigger}
          >
            <span className={styles.contextIconBox} aria-hidden="true">
              <Building2 className="h-4 w-4" />
            </span>
            <span className={styles.contextCopy}>
              <strong className={styles.contextName}>{orgLabel}</strong>
              <span className={styles.contextMeta}>{orgRoleMeta}</span>
            </span>
            <ChevronDown
              className="ms-1 hidden h-3.5 w-3.5 shrink-0 text-nx-ink-3 lg:inline"
              aria-hidden="true"
            />
          </button>
        ) : (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                data-testid="adaptive-context-indicator"
                className={styles.contextIndicator}
                aria-label={`${orgLabel} ${orgRoleMeta}`}
                title={`${orgLabel} ${orgRoleMeta}`}
              >
                <span className={styles.contextIconBox} aria-hidden="true">
                  <Building2 className="h-4 w-4" />
                </span>
                <span className={styles.contextCopy}>
                  <strong className={styles.contextName}>{orgLabel}</strong>
                  <span className={styles.contextMeta}>{orgRoleMeta}</span>
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-60 p-3">
              <div className="flex flex-col gap-0.5 text-start">
                <span className="text-xs font-medium text-nx-ink-3">{orgRoleMeta}</span>
                <strong className="text-sm font-semibold text-nx-ink">{orgLabel}</strong>
              </div>
            </PopoverContent>
          </Popover>
        )}

        {/* Global Search Trigger (Cmd/Ctrl+K) */}
        <button
          type="button"
          aria-label={t("nav.search")}
          data-testid="adaptive-search-trigger"
          onClick={onOpenSearch}
          className={styles.searchTrigger}
        >
          <Search className="h-4 w-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
          <span className={styles.searchTriggerText}>{t("nav.search")}</span>
          <kbd className={styles.searchKbd} aria-hidden="true">
            <bdi dir="ltr">Ctrl K</bdi>
          </kbd>
        </button>

        {/* End Utilities Cluster */}
        <div className={styles.topActionsCluster}>
          <div className={styles.desktopInlineUtilities}>
            {extraActions}
            <LanguageSwitcher buttonClassName="[@media(max-width:1180px)]:min-h-[44px] [@media(max-width:1180px)]:min-w-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]" />
            <NxThemeSwitcher buttonClassName="[@media(max-width:1180px)]:min-h-[44px] [@media(max-width:1180px)]:min-w-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]" />
          </div>

          <Popover open={mobileUtilitiesOpen} onOpenChange={setMobileUtilitiesOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={t("chrome.adaptiveShell.moreActions")}
                aria-expanded={mobileUtilitiesOpen}
                data-testid="adaptive-mobile-utilities-trigger"
                className={styles.mobileUtilitiesTrigger}
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={8}
              dir={direction}
              data-testid="adaptive-mobile-utilities-popover"
              className="w-auto max-w-[calc(100vw-24px)] border-nx-line bg-nx-surface p-2 text-nx-ink"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {!isContextLoading &&
                  (canSwitchContext ? (
                    <button
                      type="button"
                      data-testid="adaptive-mobile-context-trigger"
                      onClick={() => {
                        setMobileUtilitiesOpen(false);
                        setSwitcherOpen(true);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-nx-control border border-nx-line bg-nx-raised px-2.5 py-1.5 text-start text-nx-ink hover:border-nx-line-hi hover:bg-nx-hover min-[381px]:hidden"
                    >
                      <Building2 className="h-4 w-4 shrink-0 text-nx-ink-2" aria-hidden="true" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <strong className="truncate text-xs font-semibold text-nx-ink">
                          {orgLabel}
                        </strong>
                        <span className="truncate text-[11px] text-nx-ink-3">{orgRoleMeta}</span>
                      </span>
                      <ChevronDown
                        className="h-3.5 w-3.5 shrink-0 text-nx-ink-3"
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <div
                      data-testid="adaptive-mobile-context-indicator"
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-nx-control border border-nx-line bg-nx-raised px-2.5 py-1.5 text-start min-[381px]:hidden"
                    >
                      <Building2 className="h-4 w-4 shrink-0 text-nx-ink-2" aria-hidden="true" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <strong className="truncate text-xs font-semibold text-nx-ink">
                          {orgLabel}
                        </strong>
                        <span className="truncate text-[11px] text-nx-ink-3">{orgRoleMeta}</span>
                      </span>
                    </div>
                  ))}
                {extraActions}
                <LanguageSwitcher
                  buttonClassName="min-h-[44px] min-w-[44px] rounded-nx-control border border-nx-line bg-nx-raised px-2.5 text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink"
                  contentClassName="z-popover"
                />
                <NxThemeSwitcher buttonClassName="min-h-[44px] min-w-[44px] rounded-nx-control border border-nx-line bg-nx-raised text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink" />
              </div>
            </PopoverContent>
          </Popover>

          {hasQueryClient && showNotifications && (
            <LazyNotificationBell
              iconClassName="h-4 w-4"
              className="h-9 w-9 shrink-0 rounded-nx-control border border-transparent text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink [@media(max-width:1180px)]:min-h-[44px] [@media(max-width:1180px)]:min-w-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]"
            />
          )}
          {hasQueryClient && (
            <LazyUserProfileDropdown
              variant="compact"
              showName={false}
              className="[@media(max-width:1180px)]:min-h-[44px] [@media(max-width:1180px)]:min-w-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]"
            />
          )}
        </div>
      </div>

      {hasQueryClient && canSwitchContext && switcherOpen && (
        <LazyTenantContextSwitcherDialog open={switcherOpen} onOpenChange={setSwitcherOpen} />
      )}
    </header>
  );
}
