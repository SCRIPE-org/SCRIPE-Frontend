"use client";

import * as React from "react";
import {
  ScripeSparkline,
  type ScripeSparklineTone,
  type ScripeSparklineVariant,
} from "@core/ui/chart";
import { StatCard, type StatCardProps } from "@core/ui/stat-card";

export interface KpiSparklineCardProps extends Omit<StatCardProps, "sparkline"> {
  /** Ordered series values rendered via the tree-shaken ECharts Canvas sparkline. */
  readonly sparklineValues: readonly (number | null | undefined)[];
  readonly sparklineLabels?: readonly string[];
  readonly sparklineAriaLabel: string;
  readonly sparklineVariant?: ScripeSparklineVariant;
  readonly sparklineTone?: ScripeSparklineTone;
  readonly sparklineHeight?: number;
  readonly sparklineValueFormatter?: (value: number, index: number) => string;
}

/**
 * Convenience composition uniting {@link StatCard} with a compact inline
 * {@link ScripeSparkline} (ECharts 6.1.0 Canvas) so any module dashboard can
 * add sparkline-backed KPI cards with one import.
 */
export function KpiSparklineCard({
  sparklineValues,
  sparklineLabels,
  sparklineAriaLabel,
  sparklineVariant = "area",
  sparklineTone = "accent",
  sparklineHeight = 36,
  sparklineValueFormatter,
  isLoading,
  ...statProps
}: KpiSparklineCardProps) {
  return (
    <StatCard
      {...statProps}
      isLoading={isLoading}
      sparkline={
        <ScripeSparkline
          ariaLabel={sparklineAriaLabel}
          values={sparklineValues}
          labels={sparklineLabels}
          variant={sparklineVariant}
          tone={sparklineTone}
          height={sparklineHeight}
          valueFormatter={sparklineValueFormatter}
          isLoading={isLoading}
        />
      }
    />
  );
}
