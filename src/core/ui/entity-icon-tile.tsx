"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@core/common/utils";

/**
 * Closed allowlist of semantic Nexus surface/border/ink treatments for icon tiles.
 * Matches server-validated `IconColor` metadata tokens (`lime`, `sky`, `violet`,
 * `amber`, `emerald`, `rose`, `slate`) plus standard semantic tones — zero arbitrary
 * hex or CSS injection.
 */
export type EntityIconTone =
  | "lime"
  | "sky"
  | "violet"
  | "amber"
  | "emerald"
  | "rose"
  | "slate"
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type EntityIconSize = "xs" | "sm" | "md" | "lg";

const TONE_CLASSES: Record<EntityIconTone, string> = {
  lime: "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_55%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_24%,var(--nx-surface))] text-[#3f6212] dark:border-[color:color-mix(in_srgb,var(--nx-accent)_32%,transparent)] dark:bg-nx-accent-wash dark:text-nx-accent",
  sky: "border-info/30 bg-info/12 text-info",
  violet:
    "border-[color:color-mix(in_srgb,hsl(var(--chart-7))_32%,transparent)] bg-[color:color-mix(in_srgb,hsl(var(--chart-7))_12%,transparent)] text-[hsl(var(--chart-7))]",
  amber: "border-warning-strong/30 bg-warning/15 text-nx-warning-strong",
  emerald: "border-success/30 bg-success/12 text-success",
  rose: "border-destructive/30 bg-destructive/12 text-destructive",
  slate: "border-nx-line bg-nx-raised text-nx-ink-2",
  neutral: "border-nx-line bg-nx-raised text-nx-ink-2",
  success: "border-success/30 bg-success/12 text-success",
  warning: "border-warning-strong/30 bg-warning/15 text-nx-warning-strong",
  danger: "border-destructive/30 bg-destructive/12 text-destructive",
  info: "border-info/30 bg-info/12 text-info",
};

const SIZE_CLASSES: Record<EntityIconSize, { box: string; icon: string }> = {
  xs: { box: "h-7 w-7 rounded-nx-sm", icon: "h-3.5 w-3.5" },
  sm: { box: "h-8 w-8 rounded-nx-md", icon: "h-4 w-4" },
  md: { box: "h-9 w-9 rounded-nx-md", icon: "h-4 w-4" },
  lg: { box: "h-11 w-11 rounded-nx-lg", icon: "h-5 w-5" },
};

export interface EntityIconTileProps {
  readonly icon: LucideIcon;
  readonly tone?: EntityIconTone;
  readonly size?: EntityIconSize;
  readonly className?: string;
}

/**
 * Reusable bordered semantic icon tile giving entities, use-cases, webhooks,
 * and option cards distinct visual identity with verified Dark/Light/HC contrast.
 */
export function EntityIconTile({
  icon: Icon,
  tone = "neutral",
  size = "md",
  className,
}: EntityIconTileProps) {
  const safeTone: EntityIconTone = Object.hasOwn(TONE_CLASSES, tone) ? tone : "neutral";
  const dims = SIZE_CLASSES[size];

  return (
    <span
      aria-hidden="true"
      data-tone={safeTone}
      className={cn(
        "inline-grid shrink-0 place-items-center border",
        dims.box,
        TONE_CLASSES[safeTone],
        className,
      )}
    >
      <Icon className={dims.icon} aria-hidden="true" />
    </span>
  );
}

/**
 * Helper to validate unknown metadata strings against the closed {@link EntityIconTone} allowlist.
 */
export function resolveEntityIconTone(
  raw: string | null | undefined,
  fallback: EntityIconTone = "neutral",
): EntityIconTone {
  if (raw && Object.hasOwn(TONE_CLASSES, raw)) {
    return raw as EntityIconTone;
  }
  return fallback;
}
