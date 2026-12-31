"use client";

import React, { useCallback, useMemo } from "react";
import { cn } from "@core/common/utils";
import type { EChartsCoreOption } from "./echarts-runtime";
import {
  ScripeChartSurface,
  type ChartAccessibleTable,
  type ChartThemeContext,
} from "./ScripeChartSurface";
import { toFiniteOrNull } from "./ScripeChartPrimitives";

export type ScripeRadialGaugeTone =
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

export interface ScripeRadialGaugeProps {
  /** Deterministic numeric reading (`null` renders an empty track honestly). */
  readonly value: number | null | undefined;
  /** Maximum scale ceiling (default `100`). */
  readonly max?: number;
  /** Localized accessible description of the gauge reading. */
  readonly ariaLabel: string;
  /** Semantic Nexus token driving the arc fill. */
  readonly tone?: ScripeRadialGaugeTone;
  /** Arc geometry start angle in degrees (default `215` — crisp open-bottom arc). */
  readonly startAngle?: number;
  /** Arc geometry end angle in degrees (default `-35`). */
  readonly endAngle?: number;
  /** Stroke thickness in px (default `10`). */
  readonly trackWidth?: number;
  /** Container height in px (default `148`). */
  readonly height?: number;
  /** Crisp DOM headline rendered centered inside the arc (e.g. `85`). */
  readonly centerValue?: React.ReactNode;
  /** Quiet DOM caption beneath `centerValue` (e.g. `of 100 · Strong`). */
  readonly centerLabel?: React.ReactNode;
  /** Label for screen-reader value column (caller passes localized text). */
  readonly valueColumnLabel?: string;
  readonly isLoading?: boolean;
  readonly direction?: "ltr" | "rtl";
  readonly reducedMotion?: boolean;
  readonly className?: string;
  readonly testId?: string;
}

function resolveGaugeColor(ctx: ChartThemeContext, tone: ScripeRadialGaugeTone): string {
  switch (tone) {
    case "success":
      return ctx.success;
    case "warning":
      return ctx.warning;
    case "danger":
      return ctx.danger;
    case "info":
      return ctx.info;
    case "neutral":
      return ctx.inkMuted;
    case "accent":
    default:
      return ctx.accentFillBorder;
  }
}

/**
 * Governed ECharts Canvas open-arc radial gauge for deterministic health and
 * security posture scores. DOM center overlay keeps numerals razor-sharp,
 * `tabular-nums`, and BiDi-safe across Dark, Light, and High-Contrast themes.
 */
export function ScripeRadialGauge({
  value,
  max = 100,
  ariaLabel,
  tone = "accent",
  startAngle = 215,
  endAngle = -35,
  trackWidth = 10,
  height = 148,
  centerValue,
  centerLabel,
  valueColumnLabel = "Score",
  isLoading = false,
  direction,
  reducedMotion,
  className,
  testId,
}: ScripeRadialGaugeProps) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const numeric = toFiniteOrNull(value);
  const clamped = numeric === null ? null : Math.min(safeMax, Math.max(0, numeric));

  const buildOption = useCallback(
    (ctx: ChartThemeContext): EChartsCoreOption => {
      const activeColor = resolveGaugeColor(ctx, tone);
      const trackColor = ctx.lineStrong;

      return {
        animation: !ctx.reducedMotion,
        animationDuration: ctx.reducedMotion ? 0 : 280,
        tooltip: { show: false },
        series: [
          {
            type: "gauge" as const,
            min: 0,
            max: safeMax,
            startAngle,
            endAngle,
            radius: "92%",
            center: ["50%", "56%"],
            pointer: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            title: { show: false },
            detail: { show: false },
            axisLine: {
              roundCap: true,
              lineStyle: {
                width: trackWidth,
                color: [[1, trackColor]],
              },
            },
            progress: {
              show: clamped !== null && clamped > 0,
              width: trackWidth,
              roundCap: true,
              itemStyle: {
                color: activeColor,
              },
            },
            data: [{ value: clamped ?? 0 }],
          },
        ],
      };
    },
    [clamped, endAngle, safeMax, startAngle, tone, trackWidth],
  );

  const accessibleTable = useMemo<ChartAccessibleTable>(
    () => ({
      caption: ariaLabel,
      columns: [valueColumnLabel],
      rows: [[clamped === null ? "—" : `${clamped} / ${safeMax}`]],
    }),
    [ariaLabel, clamped, safeMax, valueColumnLabel],
  );

  const displayValue = centerValue ?? (clamped === null ? "—" : String(Math.round(clamped)));

  return (
    <ScripeChartSurface
      ariaLabel={ariaLabel}
      height={height}
      compact={height < 120}
      state={isLoading ? "loading" : "ready"}
      direction={direction}
      reducedMotion={reducedMotion}
      buildOption={buildOption}
      accessibleTable={accessibleTable}
      className={cn("w-full min-w-0", className)}
      testId={testId}
      centerOverlay={
        <div className="mt-2 flex flex-col items-center justify-center text-center">
          <span
            dir="ltr"
            className="text-3xl font-semibold leading-none ltr:tracking-tight text-nx-ink tabular-nums"
          >
            {displayValue}
          </span>
          {centerLabel && (
            <span className="mt-1.5 max-w-[120px] text-xs font-medium leading-tight text-nx-ink-2">
              {centerLabel}
            </span>
          )}
        </div>
      }
    />
  );
}
