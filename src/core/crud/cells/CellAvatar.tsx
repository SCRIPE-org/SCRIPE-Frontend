"use client";

import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@core/ui/avatar";
import { cn } from "@core/common/utils";
import { sanitizeHttpUrl, stripAsciiControlChars } from "@core/common/sanitize";

const SAFE_RASTER_DATA_IMAGE_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;

function sanitizeAvatarSrc(rawSrc?: string | null): string | null {
  if (!rawSrc) return null;
  const cleaned = stripAsciiControlChars(rawSrc).trim();
  if (!cleaned) return null;
  if (SAFE_RASTER_DATA_IMAGE_RE.test(cleaned)) {
    return cleaned;
  }
  return sanitizeHttpUrl(cleaned, { allowRelative: true });
}

/** Props for {@link CellAvatar}. */
export interface CellAvatarProps {
  /** Display name (person, owner, organization, assignee) */
  name: React.ReactNode;
  /** Optional secondary line under the name */
  subtitle?: React.ReactNode;
  /** Optional avatar image URL */
  src?: string | null;
  /** Explicit initials override; auto-derived when omitted and `name` is a string */
  initials?: string;
  /** Avatar diameter preset (`sm` = 24px default for dense table cells, `xs` = 20px, `md` = 32px) */
  size?: "xs" | "sm" | "md";
  /** Accessible alt text when `src` is provided */
  alt?: string;
  className?: string;
}

const AVATAR_SIZE_CLASSES: Record<NonNullable<CellAvatarProps["size"]>, string> = {
  xs: "h-5 w-5 text-[10px]",
  sm: "h-6 w-6 text-[11px]",
  md: "h-8 w-8 text-xs",
};

function deriveInitials(name: React.ReactNode, explicitInitials?: string): string {
  const override = explicitInitials?.trim();
  if (override) {
    return override.slice(0, 2).toUpperCase();
  }
  if (typeof name === "string") {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
  }
  return "--";
}

/**
 * Renders a compact avatar badge paired with a primary display name and optional subtitle.
 */
export function CellAvatar({
  name,
  subtitle,
  src,
  initials,
  size = "sm",
  alt,
  className,
}: CellAvatarProps) {
  const resolvedInitials = deriveInitials(name, initials);
  const resolvedAlt = alt ?? (typeof name === "string" ? name : "");
  const safeSrc = sanitizeAvatarSrc(src);
  const hasSubtitle =
    subtitle !== undefined && subtitle !== null && subtitle !== false && subtitle !== "";

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <Avatar size="sm" className={cn("shrink-0", AVATAR_SIZE_CLASSES[size])}>
        {safeSrc ? <AvatarImage src={safeSrc} alt={resolvedAlt} /> : null}
        <AvatarFallback>{resolvedInitials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm text-nx-ink">{name}</div>
        {hasSubtitle && (
          <div className="truncate text-xs leading-tight text-nx-ink-3">{subtitle}</div>
        )}
      </div>
    </div>
  );
}
