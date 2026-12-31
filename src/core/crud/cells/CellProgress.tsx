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
  /** Layout mode: `"inline"` (default, backwards-compatible) or `"stacked"` (metric row over bar). */
  layout?: "inline" | "stacked";
  /** Primary metric shown at inline-start in `"stacked"` mode (e.g. `"284.5K"`). */
  primaryMetric?: React.ReactNode;
  /** Secondary metric shown at inline-end in `"stacked"` mode (e.g. `"72%"`). */
  secondaryMetric?: React.ReactNode;
  /** Track width utility (default: `"w-16"` in inline mode, `"w-full min-w-[96px]"` in stacked mode). */
  barWidthClassName?: string;
  /** Track height utility (default: `"h-1.5"`). */
  barHeightClassName?: string;
  /** Fallback when `value` is nullish */
  fallback?: React.ReactNode;
  className?: string;
}

/**
 * Renders a compact inline progress meter — or stacked Usage Meter (`284.5K / 72%`
 * over a hairline proportional bar) — paired with tabular numerals.
 */
export function CellProgress({
  value,
  max = 100,
  variant = "default",
  showLabel = true,
  formatLabel,
  layout = "inline",
  primaryMetric,
  secondaryMetric,
  barWidthClassName,
  barHeightClassName = "h-1.5",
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

  if (layout === "stacked") {
    return (
      <div className={cn("flex w-full min-w-[96px] max-w-[180px] flex-col gap-1.5", className)}>
        <div className="flex items-baseline justify-between gap-2 text-xs leading-none">
          <bdi dir="ltr" className="font-semibold text-nx-ink tabular-nums">
            {primaryMetric ?? labelNode}
          </bdi>
          {(secondaryMetric !== undefined || (showLabel && primaryMetric !== undefined)) && (
            <bdi dir="ltr" className="text-[11px] font-medium text-nx-ink-3 tabular-nums">
              {secondaryMetric ?? labelNode}
            </bdi>
          )}
        </div>
        <Progress
          value={clamped}
          max={safeMax}
          variant={variant}
          aria-label={typeof labelNode === "string" ? labelNode : `${pct}%`}
          className={cn("w-full", barHeightClassName, barWidthClassName)}
        />
      </div>
    );
  }

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      {showLabel && (
        <span dir="ltr" className="min-w-9 text-xs font-medium text-nx-ink-2 tabular-nums">
          {labelNode}
        </span>
      )}
      <Progress
        value={clamped}
        max={safeMax}
        variant={variant}
        aria-label={typeof labelNode === "string" ? labelNode : `${pct}%`}
        className={cn("shrink-0", barHeightClassName, barWidthClassName ?? "w-16")}
      />
    </div>
  );
}

/** Semantic convenience alias for stacked table usage/quota meters. */
export interface UsageMeterCellProps extends Omit<CellProgressProps, "layout"> {}

export function UsageMeterCell(props: UsageMeterCellProps) {
  return <CellProgress {...props} layout="stacked" />;
}
