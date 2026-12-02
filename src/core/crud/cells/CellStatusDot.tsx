"use client";

import React from "react";
import { cn } from "@core/common/utils";

/** Semantic status tone supported by {@link CellStatusDot}. */
export type CellStatusDotTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";

/** Props for {@link CellStatusDot}. */
export interface CellStatusDotProps {
  /** Localized status text or custom node */
  label: React.ReactNode;
  /** Semantic tone mapped strictly to measured Nexus tokens */
  tone?: CellStatusDotTone;
  /** Optional custom CSS color for the 6px dot only (preserves AA text/surface contrast) */
  dotColor?: string;
  /** Pill badge (default) or borderless inline dot+text for compact slots */
  variant?: "pill" | "inline";
  className?: string;
}

const PILL_TONE_CLASSES: Record<CellStatusDotTone, string> = {
  neutral: "border-nx-line bg-nx-raised text-nx-ink-2",
  accent:
    "border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] bg-nx-accent-wash text-nx-accent",
  success: "border-success/30 bg-success/15 text-success",
  warning: "border-warning-strong/30 bg-warning/15 text-nx-warning-strong",
  danger: "border-destructive/30 bg-destructive/15 text-destructive",
  info: "border-info/30 bg-info/15 text-info",
};

const INLINE_TONE_CLASSES: Record<CellStatusDotTone, string> = {
  neutral: "text-nx-ink-2",
  accent: "text-nx-accent",
  success: "text-success",
  warning: "text-nx-warning-strong",
  danger: "text-destructive",
  info: "text-info",
};

const DOT_TONE_CLASSES: Record<CellStatusDotTone, string> = {
  neutral: "bg-nx-ink-3",
  accent: "bg-nx-accent",
  success: "bg-success",
  warning: "bg-nx-warning-strong",
  danger: "bg-destructive",
  info: "bg-info",
};

/**
 * Renders a semantic status indicator with a 6px dot inside a quiet pill or inline text row.
 */
export function CellStatusDot({
  label,
  tone = "neutral",
  dotColor,
  variant = "pill",
  className,
}: CellStatusDotProps) {
  const safeTone: CellStatusDotTone = Object.hasOwn(PILL_TONE_CLASSES, tone)
    ? tone
    : "neutral";

  return (
    <span
      data-tone={safeTone}
      data-variant={variant}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium leading-none",
        variant === "pill"
          ? cn("rounded-full border px-2.5 py-1", PILL_TONE_CLASSES[safeTone])
          : INLINE_TONE_CLASSES[safeTone],
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", !dotColor && DOT_TONE_CLASSES[safeTone])}
        style={dotColor ? { backgroundColor: dotColor } : undefined}
      />
      <span className="truncate">{label}</span>
    </span>
  );
}
