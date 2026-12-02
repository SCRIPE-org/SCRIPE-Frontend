"use client";

import React from "react";
import { Progress, type ProgressVariant } from "@core/ui/progress";
import { cn } from "@core/common/utils";
import { EMPTY_CELL_FALLBACK } from "./cellConstants";

/** Props for {@link CellProgress}. */
export interface CellProgressProps {
  /** Current value (clamped cleanly 0..max) */
  value: number | null | undefined;
  /** Maximum scale ceiling (default: `100`) */
  max?: number;
  /** Maps directly to Core `@core/ui/progress` `PROGRESS_VARIANTS` (`"default"` uses `--nx-accent` / `--nx-accent-fill`) */
  variant?: ProgressVariant;
  /** Show inline tabular percentage readout beside the bar (default: `true`) */
  showLabel?: boolean;
  /** Custom label renderer; defaults to `${Math.round(pct)}%` */
  formatLabel?: (value: number, max: number) => React.ReactNode;
  /** Track width utility (default: `"w-16"`) */
  barWidthClassName?: string;
  /** Fallback when `value` is nullish */
  fallback?: React.ReactNode;
  className?: string;
}

/**
 * Renders a compact inline progress meter paired with an optional tabular percentage label.
 */
export function CellProgress({
  value,
  max = 100,
  variant = "default",
  showLabel = true,
  formatLabel,
  barWidthClassName = "w-16",
  fallback = EMPTY_CELL_FALLBACK,
  className,
}: CellProgressProps) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return <span className={cn("text-sm text-nx-ink-3 tabular-nums", className)}>{fallback}</span>;
  }

  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const pct = Math.round((clamped / safeMax) * 100);
  const labelNode = formatLabel ? formatLabel(clamped, safeMax) : `${pct}%`;

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      {showLabel && (
        <span
          dir="ltr"
          className="min-w-9 text-xs font-medium text-nx-ink-2 tabular-nums"
        >
          {labelNode}
        </span>
      )}
      <Progress
        value={clamped}
        max={safeMax}
        variant={variant}
        aria-label={typeof labelNode === "string" ? labelNode : `${pct}%`}
        className={cn("h-1.5 shrink-0", barWidthClassName)}
      />
    </div>
  );
}
