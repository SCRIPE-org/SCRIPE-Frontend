"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@core/ui/button";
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
  trailing,
  href,
  onClick,
  title,
  className,
}: CellIdentityProps) {
  const hasSecondary =
    secondary !== undefined && secondary !== null && secondary !== false && secondary !== "";

  const primaryClassName =
    "min-w-0 truncate text-sm font-medium leading-snug text-nx-ink";

  const safeHref = typeof href === "string" ? sanitizeHttpUrl(href, { allowRelative: true }) : null;

  const primaryNode = safeHref ? (
    <Link
      href={safeHref}
      title={title}
      onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
      className={cn(
        primaryClassName,
        "hover:text-nx-accent hover:underline focus-visible:outline-none focus-visible:shadow-nx-focus rounded-nx-sm"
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
      className={cn(
        primaryClassName,
        "h-auto justify-start p-0 text-start hover:text-nx-accent"
      )}
    >
      {primary}
    </Button>
  ) : (
    <span title={title} className={primaryClassName}>
      {primary}
    </span>
  );

  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      {leading && <div className="shrink-0">{leading}</div>}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          {primaryNode}
          {trailing && <span className="shrink-0">{trailing}</span>}
        </div>
        {hasSecondary && (
          <div className="mt-0.5 truncate text-xs leading-tight text-nx-ink-3">
            {secondary}
          </div>
        )}
      </div>
    </div>
  );
}
