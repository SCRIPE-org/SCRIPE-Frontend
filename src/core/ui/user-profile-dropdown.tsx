/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

/**
 * UserProfileDropdown — the identity cluster's anchor.
 *
 * Keeps personal self-service navigation strictly separated from permission-gated
 * administrative settings and destructive sign-out:
 *  - COLOUR: reads `--nx-*` tokens only (no per-theme branches).
 *  - IDENTITY: avatar + full name + email/username (`<bdi dir="ltr">`) + quiet role chip.
 *  - HIERARCHY: Personal group (`My Profile`, `Preferences`, `Security`) -> optional
 *    PBAC-gated `System / Tenant Settings` (`/settings`) -> destructive `Logout`.
 *  - PBAC RESILIENCE: degrades safely outside `PermissionProvider` in isolated harnesses.
 */

import { useState } from "react";
import { useRouter } from "@core/routing/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@core/ui/avatar";
import { Button } from "@core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { ChevronDown, LogOut, Settings, ShieldCheck, SlidersHorizontal, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAppStore } from "@core/store/useAppStore";
import { useCoreLogout } from "@core/hooks/use-auth-bridge";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermissions } from "@core/providers/permission-provider";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { cn } from "@core/common/utils";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { useSettings } from "@core/providers/settings-provider";
import { appLogger } from "@core/common/logger";

interface UserProfileDropdownProps {
  variant?: "default" | "compact" | "minimal" | "elegant" | "floating" | "navigation";
  showName?: boolean;
  className?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}

/**
 * One menu row. `shortcut` is rendered only when a REAL binding exists —
 * nothing in this menu is bound today (the only global chord in the shell is
 * ⌘K for the search palette, which is not a row here), so no hint is invented.
 * Wire a binding and set the field; the hint renders itself.
 */
interface ProfileMenuRow {
  key: string;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  shortcut?: string;
}

// The avatar mark: accent (L0.68 dark / L0.46 light) into accent-fill (L0.50).
// Both track --workspace-hue, so the mark carries the active workspace's
// identity and stays legible against --nx-on-fill in either theme.
const AVATAR_MARK = "linear-gradient(135deg, var(--nx-accent) 0%, var(--nx-accent-fill) 100%)";

// Shared row shape. The lit inline-start edge appears only on the highlighted
// row (Radix sets data-highlighted for both pointer and keyboard focus).
const ROW_BASE = cn(
  "group relative flex cursor-pointer select-none items-center gap-2.5 px-2.5 py-2 text-sm font-medium",
  "transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
  "before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full before:bg-transparent before:transition-colors before:duration-nx-micro motion-reduce:before:transition-none",
);

function useOptionalPermissions() {
  try {
    return usePermissions();
  } catch {
    return null;
  }
}

export function UserProfileDropdown({
  variant = "default",
  showName = true,
  className,
  side,
  align = "end",
}: UserProfileDropdownProps) {
  const user = useAppStore((state) => state.user);
  const { logout } = useCoreLogout();
  const { t } = useI18n();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const settings = useSettings();
  // Hooks must run unconditionally — called before the early return below.
  const resolvedAvatarUrl = useResolvedFileUrl(user?.profileImageUrl);
  const permissions = useOptionalPermissions();

  if (!user) return null;

  const avatarUrl = resolvedAvatarUrl || undefined;

  const getInitials = () => {
    const firstName = user.firstName || "";
    const lastName = user.lastName || "";
    const firstInitial = firstName.charAt(0)?.toUpperCase() || "";
    const lastInitial = lastName.charAt(0)?.toUpperCase() || "";
    return `${firstInitial}${lastInitial}` || "U";
  };

  const getDisplayName = () => {
    const firstName = user.firstName || "";
    const lastName = user.lastName || "";
    return `${firstName} ${lastName}`.trim() || user.username || t("common.user");
  };

  const displayName = getDisplayName();
  const roleLabel = user.adminTypeName || (user as any).role || t("common.user");
  // The account's address is the header's second line; username is the fallback
  // when the account carries no email. Never repeat the display name.
  const emailLine = (user.email || user.username || "").trim();
  const showEmailLine = emailLine.length > 0 && emailLine !== displayName;

  const navigateTo = (href: string) => {
    router.push(href);
    setIsOpen(false);
  };

  const handleSignOut = async () => {
    setIsOpen(false);
    try {
      await logout();
    } catch (error) {
      appLogger.error("Logout failed:", error);
    }
  };

  const canViewSettings = Boolean(
    permissions &&
    (typeof permissions.hasAnyPermission === "function"
      ? permissions.hasAnyPermission([
          SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW,
          SYSTEM_PERMISSIONS.SYSTEM_SETTINGS_VIEW,
        ])
      : typeof permissions.hasPermission === "function" &&
        (permissions.hasPermission(SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW) ||
          permissions.hasPermission(SYSTEM_PERMISSIONS.SYSTEM_SETTINGS_VIEW))),
  );

  const personalRows: ProfileMenuRow[] = [
    {
      key: "profile",
      icon: User,
      label: t("nav.myProfile"),
      onClick: () => navigateTo("/account/dossier"),
    },
    {
      key: "preferences",
      icon: SlidersHorizontal,
      label: t("nav.preferences"),
      onClick: () => navigateTo("/account/preferences"),
    },
    {
      key: "security",
      icon: ShieldCheck,
      label: t("nav.security"),
      onClick: () => navigateTo("/account/security"),
    },
  ];

  const settingsRow: ProfileMenuRow = {
    key: "settings",
    icon: Settings,
    label: t("nav.systemTenantSettings"),
    onClick: () => navigateTo("/settings"),
  };

  const renderMenuRow = ({ key, icon: Icon, label, onClick, shortcut }: ProfileMenuRow) => (
    <DropdownMenuItem
      key={key}
      data-testid={`profile-menu-${key}`}
      onClick={onClick}
      className={cn(
        ROW_BASE,
        "text-nx-ink focus:bg-nx-hover focus:text-nx-ink data-[highlighted]:before:bg-nx-accent",
      )}
    >
      <Icon
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-nx-ink-3 transition-colors duration-nx-micro group-data-[highlighted]:text-nx-accent motion-reduce:transition-none"
      />
      <span className="truncate">{label}</span>
      {shortcut && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
    </DropdownMenuItem>
  );

  const getAvatarSize = () => {
    switch (variant) {
      case "compact":
        return "h-8 w-8";
      case "minimal":
        return "h-7 w-7";
      case "floating":
        return "h-9 w-9";
      case "navigation":
        return "h-8 w-8";
      default:
        return "h-9 w-9";
    }
  };

  const getTextSize = () => {
    switch (variant) {
      case "compact":
        return "text-xs";
      case "minimal":
        return "text-xs";
      case "floating":
        return "text-sm";
      case "navigation":
        return "text-sm";
      default:
        return "text-sm";
    }
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          // Icon-only variants (rail, mobile) render no visible label, so the
          // trigger carries one. When the name IS visible the label would only
          // duplicate — and risk contradicting — the rendered text.
          aria-label={showName ? undefined : displayName}
          className={cn(
            "flex h-10 items-center gap-2 p-2 text-nx-ink hover:bg-nx-hover",
            variant === "navigation" && "h-9",
            variant === "floating" && "rounded-full",
            className,
          )}
        >
          {settings.showUserAvatar ? (
            <Avatar className={cn(getAvatarSize(), "shadow-nx-sm")}>
              {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
              <AvatarFallback
                style={{ background: AVATAR_MARK }}
                className="text-sm font-semibold text-nx-on-fill"
              >
                {getInitials()}
              </AvatarFallback>
            </Avatar>
          ) : (
            !showName && <User className="h-4 w-4 shrink-0 text-nx-ink-2" aria-hidden="true" />
          )}

          {showName && (
            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 text-start">
                <p className={cn("max-w-[120px] truncate font-medium text-nx-ink", getTextSize())}>
                  {displayName}
                </p>
                <p className="max-w-[120px] truncate text-xs text-nx-ink-2">{roleLabel}</p>
              </div>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "flex-shrink-0 text-nx-ink-3 transition-transform duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                  isOpen && "rotate-180",
                  variant === "compact" ? "h-3 w-3" : "h-4 w-4",
                )}
              />
            </div>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        className="w-64 p-1.5"
        side={side || "bottom"}
        sideOffset={8}
      >
        {/* ── Identity header ──────────────────────────────────────────────
            A sunken slab: --nx-ground sits below --nx-popover in BOTH themes
            (dark #0C0B12 under #1B1926, light #F7F6FB under #FFFFFF), so the
            header reads as its own plane without a per-theme branch. */}
        <div className="mb-1 flex items-center gap-3 rounded-nx-control border border-nx-line bg-nx-ground p-2.5">
          {settings.showUserAvatar && (
            <Avatar className="h-10 w-10 shrink-0 shadow-nx-sm">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
              <AvatarFallback
                style={{ background: AVATAR_MARK }}
                className="text-sm font-semibold text-nx-on-fill"
              >
                {getInitials()}
              </AvatarFallback>
            </Avatar>
          )}
          <div className="min-w-0 flex-1 text-start">
            <p className="truncate text-sm font-semibold leading-tight text-nx-ink">
              {displayName}
            </p>
            {showEmailLine && (
              <p className="mt-0.5 truncate text-xs leading-tight text-nx-ink-2" title={emailLine}>
                <bdi dir="ltr">{emailLine}</bdi>
              </p>
            )}
            <span className="mt-1.5 inline-flex max-w-full truncate rounded-nx-sm border border-nx-line bg-nx-surface px-1.5 py-0.5 text-[max(11px,0.75rem)] font-medium leading-4 text-nx-ink-2">
              {roleLabel}
            </span>
          </div>
        </div>

        <DropdownMenuSeparator />

        {/* ── Personal account navigation group ─────────────────────────── */}
        <DropdownMenuGroup>{personalRows.map(renderMenuRow)}</DropdownMenuGroup>

        {/* ── PBAC-gated administrative settings link ───────────────────── */}
        {canViewSettings && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>{renderMenuRow(settingsRow)}</DropdownMenuGroup>
          </>
        )}

        <DropdownMenuSeparator />

        {/* ── Destructive: sign out ────────────────────────────────────── */}
        <DropdownMenuItem
          data-testid="profile-menu-logout"
          onSelect={() => {
            void handleSignOut();
          }}
          className={cn(
            ROW_BASE,
            "text-destructive focus:bg-destructive/10 focus:text-destructive data-[highlighted]:before:bg-destructive",
          )}
        >
          <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="truncate">{t("nav.logout")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
