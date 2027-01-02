"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import Link from "@core/routing/link";
import { Button } from "@core/ui/button";
import { EntityIconTile, type EntityIconTone } from "@core/ui/entity-icon-tile";
import { cn } from "@core/common/utils";
import { sanitizeHttpUrl } from "@core/common/sanitize";

/**
 * Props for {@link CellIdentity}, a two-line primary/secondary identity cell
 * with optional leading adornment and interactive link or button action.
 */
export interface CellIdentityProps {
  /** Primary display title (entity name, record code, etc.) */
  primary: React.ReactNode;
  /** Secondary muted subtitle line (organization, code, category, email) */
  secondary?: React.ReactNode;
  /** Optional leading slot (24px-32px Avatar, monochrome icon badge, etc.) */
  leading?: React.ReactNode;
  /** Convenience Lucide icon rendered inside a governed {@link EntityIconTile} (or plain line icon) when `leading` is omitted. */
  icon?: LucideIcon;
  /** Icon presentation style: `"tile"` (default bordered tile) or `"plain"` (quiet 18px line icon, stroke 1.5). */
  iconAppearance?: "tile" | "plain";
  /** Closed Nexus token tone for the optional {@link EntityIconTile}. */
  iconTone?: EntityIconTone;
  /** Optional trailing inline adornment (quiet tag, pin, verified mark) */
  trailing?: React.ReactNode;
  /** Optional navigation destination; renders accessible `<Link>` on primary line */
  href?: string;
  /** Optional click handler on primary button when `href` is absent */
  onClick?: (event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  /** Native tooltip fallback (never pass encrypted IDs or secrets) */
  title?: string;
  className?: string;
}

/**
 * Renders a two-line primary/secondary identity block inside a data grid cell.
 */
export function CellIdentity({
  primary,
  secondary,
  leading,
  icon,
  iconAppearance = "tile",
  iconTone = "neutral",
  trailing,
  href,
  onClick,
  title,
  className,
}: CellIdentityProps) {
  const hasSecondary =
    secondary !== undefined && secondary !== null && secondary !== false && secondary !== "";

  const primaryClassName = "min-w-0 truncate text-sm font-medium leading-snug text-nx-ink";

  const safeHref = typeof href === "string" ? sanitizeHttpUrl(href, { allowRelative: true }) : null;

  const primaryNode = safeHref ? (
    <Link
      href={safeHref}
      title={title}
      onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
      className={cn(
        primaryClassName,
        "hover:text-nx-accent hover:underline focus-visible:outline-none focus-visible:shadow-nx-focus rounded-nx-sm",
      )}
    >
      {primary}
    </Link>
  ) : onClick ? (
    <Button
      type="button"
      variant="link"
      title={title}
      onClick={onClick as React.MouseEventHandler<HTMLButtonElement>}
      className={cn(primaryClassName, "h-auto justify-start p-0 text-start hover:text-nx-accent")}
    >
      {primary}
    </Button>
  ) : (
    <span title={title} className={primaryClassName}>
      {primary}
    </span>
  );

  const PlainIcon = iconAppearance === "plain" ? icon : undefined;
  const resolvedLeading =
    leading ??
    (PlainIcon ? (
      <PlainIcon
        className="h-[18px] w-[18px] shrink-0 text-nx-ink-3"
        strokeWidth={1.5}
        aria-hidden="true"
      />
    ) : icon ? (
      <EntityIconTile icon={icon} tone={iconTone} size="sm" />
    ) : null);

  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      {resolvedLeading && <div className="shrink-0">{resolvedLeading}</div>}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          {primaryNode}
          {trailing && <span className="shrink-0">{trailing}</span>}
        </div>
        {hasSecondary && (
          <div className="mt-0.5 truncate text-xs leading-tight text-nx-ink-3">{secondary}</div>
        )}
      </div>
    </div>
  );
}
