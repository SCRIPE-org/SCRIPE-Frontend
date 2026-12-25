"use client";

import React, { useEffect, useState } from "react";
import Image from "@core/routing/image";
import { ArrowLeft, MoreHorizontal, Search } from "lucide-react";
import { BRAND } from "@core/config/branding";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { cn } from "@core/common/utils";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermissions } from "@core/providers/permission-provider";
import { useSettings } from "@core/providers/settings-provider";
import { useTenantBranding } from "@core/providers/tenant-branding-provider";
import { useAppStore } from "@core/store/useAppStore";
import { Button } from "@core/ui/button";
import { LanguageSwitcher, NxThemeSwitcher } from "@core/ui/layout/common";
import { TopbarContextPill } from "@core/ui/layout/shared";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { UserProfileDropdown } from "@core/ui/user-profile-dropdown";
import type {
  HubNotificationsFeed,
  HubSignInActivityFeed,
} from "../../hub/src/domain/entities/HubPersonalFeed";
import { HubActivityPopover } from "./HubActivityPopover";
import { HubNotificationsPopover } from "./HubNotificationsPopover";

/** Props for {@link HubTopbar}. */
export interface HubTopbarProps {
  /** Unlocked previous workspace eligible for one-click / Esc return, or null. */
  previousWorkspace: { key: string; name: string } | null;
  /** Switches back to `previousWorkspace.key`. */
  onReturnToWorkspace: () => void;
  /** Opens and focuses the Type-Anywhere search bar. */
  onOpenSearch: () => void;
  /** Whether the Type-Anywhere search bar is currently open. */
  isSearchOpen: boolean;
  /** Opens the `TenantContextSwitcherDialog`. */
  onOpenContextSwitcher: () => void;
  /** Optional AI Copilot trigger slot rendered when demo mode is enabled. */
  copilotTrigger?: React.ReactNode;
  /** Whether the active session is an admin impersonation session. */
  isImpersonating: boolean;
  /** Notifications feed from `useHubPersonalFeeds`. */
  notifications?: HubNotificationsFeed;
  /** Loading flag for notifications. */
  isLoadingNotifications: boolean;
  /** Error flag for notifications. */
  isNotificationsError: boolean;
  /** Retry handler for notifications. */
  onRetryNotifications: () => void;
  /** Single-item mark-read handler. */
  onMarkNotificationAsRead: (id: string) => void | Promise<unknown>;
  /** Bulk mark-all-read handler. */
  onMarkAllNotificationsAsRead: () => void | Promise<unknown>;
  /** Pending flag for mark-read mutations. */
  isMarkingNotification?: boolean;
  /** Activity feed from `useHubPersonalFeeds`. */
  activity?: HubSignInActivityFeed;
  /** Loading flag for activity feed. */
  isLoadingActivity: boolean;
  /** Error flag for activity feed. */
  isActivityError: boolean;
  /** Retry handler for activity feed. */
  onRetryActivity: () => void;
}

function getHeaderBackdropClasses(cardStyle: string | undefined): string {
  if (cardStyle === "glass") return "bg-nx-surface backdrop-blur-md";
  if (cardStyle === "solid") return "bg-nx-surface";
  return "bg-nx-ground backdrop-blur-sm";
}

/**
 * Quiet 56px Launchpad topbar for `/hub`. Hosts the tenant/SCRIPE mark, conditional
 * `Return to <Workspace>` button (`Esc`), Type-Anywhere search trigger (`⌘K`), compact
 * Notifications & Activity popovers, AI Copilot trigger, context switcher pill, theme,
 * language, and profile controls.
 */
export function HubTopbar({
  previousWorkspace,
  onReturnToWorkspace,
  onOpenSearch,
  isSearchOpen,
  onOpenContextSwitcher,
  copilotTrigger,
  isImpersonating,
  notifications,
  isLoadingNotifications,
  isNotificationsError,
  onRetryNotifications,
  onMarkNotificationAsRead,
  onMarkAllNotificationsAsRead,
  isMarkingNotification = false,
  activity,
  isLoadingActivity,
  isActivityError,
  onRetryActivity,
}: HubTopbarProps) {
  const { t, direction } = useI18n();
  const { cardStyle } = useSettings();
  const { logoUrl, vectorLogoUrl, hasCustomLogo, appName, isTenantContext } = useTenantBranding();
  const { activeTenantName, isPlatform } = useAdminContext();
  const { hasPermission } = usePermissions();
  const user = useAppStore((s) => s.user);

  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [mobileActivityOpen, setMobileActivityOpen] = useState(false);
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false);

  const previousWorkspaceKey = previousWorkspace?.key ?? null;
  const previousWorkspaceName = previousWorkspace?.name ?? "";

  useEffect(() => {
    if (
      !previousWorkspaceKey ||
      isSearchOpen ||
      notificationsOpen ||
      activityOpen ||
      mobileActivityOpen ||
      mobileActionsOpen
    ) {
      return;
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"], [data-state="open"][data-radix-popper-content-wrapper]',
        )
      ) {
        return;
      }
      e.preventDefault();
      onReturnToWorkspace();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [
    previousWorkspaceKey,
    isSearchOpen,
    notificationsOpen,
    activityOpen,
    mobileActivityOpen,
    mobileActionsOpen,
    onReturnToWorkspace,
  ]);

  const canSwitchContext =
    typeof hasPermission === "function" &&
    (hasPermission(SYSTEM_PERMISSIONS.TENANTS_DRILL_DOWN) ||
      hasPermission(SYSTEM_PERMISSIONS.IDENTITY_CONTEXT_SWITCH));

  const userTenantName = (user as { tenantName?: string | null } | null)?.tenantName ?? null;
  const contextDisplayName = isPlatform
    ? t("chrome.section.platform")
    : (activeTenantName ?? userTenantName ?? t("chrome.section.organization"));

  const resolvedHubLogo = vectorLogoUrl || logoUrl;
  const showTenantLogo = Boolean(
    isTenantContext &&
    (hasCustomLogo ??
      (resolvedHubLogo &&
        resolvedHubLogo !== "/brand/app-logo-1024.png" &&
        resolvedHubLogo !== "/brand/app-logo.svg")) &&
    resolvedHubLogo &&
    failedLogoUrl !== resolvedHubLogo,
  );

  return (
    <header
      data-testid="hub-topbar"
      dir={direction}
      className={cn(
        "sticky top-0 z-30 flex h-14 min-h-[56px] w-full max-w-full shrink-0 items-center justify-between gap-1 overflow-x-clip border-b border-nx-line px-2.5 sm:gap-2 sm:px-5",
        getHeaderBackdropClasses(cardStyle),
      )}
    >
      {/* Top-Start: Brand Mark + Conditional Return-to-Workspace Pill */}
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
        <div
          className="flex min-w-0 items-center gap-2"
          aria-label={t("workspaceHub.launchpad.brandMarkAria")}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface">
            {showTenantLogo && resolvedHubLogo ? (
              <Image
                src={resolvedHubLogo}
                alt={appName}
                width={32}
                height={32}
                unoptimized
                className="h-8 w-8 object-contain"
                onError={() => setFailedLogoUrl(resolvedHubLogo)}
              />
            ) : (
              <Image
                src="/brand/app-logo.svg"
                alt=""
                width={20}
                height={20}
                aria-hidden="true"
                className="h-5 w-5 object-contain"
              />
            )}
          </div>
          <span className="hidden truncate text-xs font-semibold tracking-tight text-nx-ink rtl:tracking-normal sm:inline">
            <bdi>{isTenantContext ? appName : BRAND.name}</bdi>
          </span>
          <span
            aria-hidden="true"
            className="hidden h-4 w-px shrink-0 bg-nx-line-hi md:inline-block"
          />
          <span
            data-testid="hub-topbar-indicator"
            className="hidden rounded-nx-sm bg-nx-accent-wash px-2 py-0.5 text-xs font-semibold text-nx-accent md:inline-block"
          >
            {t("workspaceHub.hubBadge")}
          </span>
        </div>

        {previousWorkspace && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="hub-return-workspace-btn"
            onClick={onReturnToWorkspace}
            aria-label={t("workspaceHub.launchpad.returnToWorkspace", {
              name: previousWorkspaceName,
            })}
            className="min-h-[44px] min-w-[44px] shrink-0 gap-1.5 rounded-full border-nx-line-hi bg-nx-surface px-0 text-xs font-medium text-nx-ink-2 hover:border-nx-accent hover:bg-nx-raised hover:text-nx-ink sm:max-w-[280px] sm:shrink sm:px-2.5 min-[1181px]:h-9 min-[1181px]:min-h-0 min-[1181px]:w-auto min-[1181px]:min-w-0 [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
            <span className="hidden truncate sm:inline">
              {t("workspaceHub.launchpad.returnToWorkspace", { name: previousWorkspaceName })}
            </span>
            <kbd className="hidden rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-[11px] font-semibold text-nx-ink-3 md:inline-block">
              <bdi dir="ltr">Esc</bdi>
            </kbd>
          </Button>
        )}
      </div>

      {/* Top-End Utility Cluster */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="hub-search-trigger"
          onClick={onOpenSearch}
          aria-label={t("workspaceHub.launchpad.searchTriggerAria")}
          className="min-h-[44px] min-w-[44px] shrink-0 gap-2 rounded-nx-control border-nx-line-hi bg-nx-surface px-0 text-xs font-medium text-nx-ink-2 hover:border-nx-accent hover:bg-nx-raised hover:text-nx-ink min-[1181px]:h-9 min-[1181px]:min-h-0 min-[1181px]:w-auto min-[1181px]:min-w-0 min-[1181px]:px-2.5 [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline">{t("workspaceHub.launchpad.searchShort")}</span>
          <kbd className="hidden rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-[11px] font-semibold text-nx-ink-3 sm:inline-block">
            <bdi dir="ltr">⌘K</bdi>
          </kbd>
        </Button>

        <HubNotificationsPopover
          open={notificationsOpen}
          onOpenChange={setNotificationsOpen}
          isImpersonating={isImpersonating}
          notifications={notifications}
          isLoading={isLoadingNotifications}
          isError={isNotificationsError}
          onRetry={onRetryNotifications}
          onMarkAsRead={onMarkNotificationAsRead}
          onMarkAllAsRead={onMarkAllNotificationsAsRead}
          isMarking={isMarkingNotification}
        />

        <div className="hidden min-[390px]:inline-flex">
          <HubActivityPopover
            open={activityOpen}
            onOpenChange={setActivityOpen}
            isImpersonating={isImpersonating}
            activity={activity}
            isLoading={isLoadingActivity}
            isError={isActivityError}
            onRetry={onRetryActivity}
          />
        </div>

        {copilotTrigger && (
          <div data-testid="hub-desktop-copilot-slot" className="hidden md:flex items-center">
            {copilotTrigger}
          </div>
        )}

        <div className="hidden min-[480px]:inline-flex">
          <TopbarContextPill
            isModuleMode={false}
            tenantName={contextDisplayName}
            canSwitchContext={canSwitchContext}
            switchAriaLabel={t("contextGates.switcher.openSwitcher")}
            onOpenSwitcher={onOpenContextSwitcher}
            buttonClassName="min-h-[44px] min-[1181px]:h-7 min-[1181px]:min-h-0 [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]"
          />
        </div>

        <div data-testid="hub-desktop-utilities" className="hidden md:flex items-center gap-1.5">
          <NxThemeSwitcher buttonClassName="min-h-[44px] min-w-[44px] rounded-nx-control border border-transparent text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-raised hover:text-nx-ink min-[1181px]:h-9 min-[1181px]:w-9 min-[1181px]:min-h-0 min-[1181px]:min-w-0 [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]" />
          <LanguageSwitcher buttonClassName="min-h-[44px] min-w-[44px] rounded-nx-control border border-transparent px-2.5 text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-raised hover:text-nx-ink min-[1181px]:h-9 min-[1181px]:min-h-0 min-[1181px]:min-w-[36px] min-[1181px]:px-2 [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]" />
        </div>

        <Popover open={mobileActionsOpen} onOpenChange={setMobileActionsOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              data-testid="hub-mobile-actions-trigger"
              aria-label={t("workspaceHub.launchpad.moreActions")}
              className="min-h-[44px] min-w-[44px] shrink-0 rounded-nx-control border border-nx-line-hi bg-nx-surface text-nx-ink-2 hover:border-nx-accent hover:bg-nx-raised hover:text-nx-ink md:hidden"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            dir={direction}
            data-testid="hub-mobile-actions-popover"
            onInteractOutside={(event) => {
              const target = event.target as HTMLElement | null;
              if (
                target?.closest('[role="menu"]') ||
                target?.closest('[data-testid="hub-activity-popover"]')
              ) {
                event.preventDefault();
              }
            }}
            className="w-auto max-w-[calc(100vw-24px)] border-nx-line bg-nx-surface p-2 text-nx-ink"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {canSwitchContext && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="hub-mobile-context-switch-btn"
                  onClick={() => {
                    setMobileActionsOpen(false);
                    onOpenContextSwitcher();
                  }}
                  className="min-h-[44px] min-w-[44px] gap-1.5 rounded-nx-control border-nx-line bg-nx-raised px-2.5 text-xs text-nx-ink min-[480px]:hidden"
                >
                  <span className="max-w-[140px] truncate">{contextDisplayName}</span>
                </Button>
              )}
              <div className="min-[390px]:hidden">
                <HubActivityPopover
                  open={mobileActivityOpen}
                  onOpenChange={setMobileActivityOpen}
                  triggerTestId="hub-mobile-activity-trigger"
                  isImpersonating={isImpersonating}
                  activity={activity}
                  isLoading={isLoadingActivity}
                  isError={isActivityError}
                  onRetry={onRetryActivity}
                />
              </div>
              {copilotTrigger}
              <NxThemeSwitcher buttonClassName="min-h-[44px] min-w-[44px] rounded-nx-control border border-nx-line bg-nx-raised text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink" />
              <LanguageSwitcher
                buttonClassName="min-h-[44px] min-w-[44px] rounded-nx-control border border-nx-line bg-nx-raised px-2.5 text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink"
                contentClassName="z-popover"
              />
            </div>
          </PopoverContent>
        </Popover>

        <UserProfileDropdown
          variant="compact"
          showName={false}
          align="end"
          className="min-h-[44px] min-w-[44px] shrink-0 rounded-full p-0 min-[1181px]:h-9 min-[1181px]:w-9 min-[1181px]:min-h-0 min-[1181px]:min-w-0 [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-w-[44px]"
        />
      </div>
    </header>
  );
}
