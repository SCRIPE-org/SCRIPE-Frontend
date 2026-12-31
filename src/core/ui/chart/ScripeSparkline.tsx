"use client";

import { useCallback, useMemo } from "react";
import { cn } from "@core/common/utils";
import { Skeleton } from "@core/ui/skeleton";
import { withAlpha } from "./css-color-resolver";
import {
  createVerticalAreaGradient,
  escapeTooltipHtml,
  type EChartsCoreOption,
} from "./echarts-runtime";
import {
  ScripeChartSurface,
  type ChartAccessibleTable,
  type ChartThemeContext,
} from "./ScripeChartSurface";
import { toFiniteOrNull } from "./ScripeChartPrimitives";

export type ScripeSparklineVariant = "area" | "line" | "bar";
export type ScripeSparklineTone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

export interface ScripeSparklineProps {
  /** Ordered numeric samples (`null`/`undefined` render honest gaps). */
  readonly values: readonly (number | null | undefined)[];
  /** Optional category labels aligned 1:1 with `values` for hover tooltips and SR table. */
  readonly labels?: readonly string[];
  /** Localized chart summary announced via `role="img"`. */
  readonly ariaLabel: string;
  /** Drawing style: smooth gradient area (default), crisp line, or mini bars. */
  readonly variant?: ScripeSparklineVariant;
  /** Semantic Nexus token tone (ignored if `color` is explicitly provided). */
  readonly tone?: ScripeSparklineTone;
  /** Explicit CSS token/color override (resolved safely for Canvas 2D). */
  readonly color?: string;
  /** Sparkline height in px (default `36`). */
  readonly height?: number;
  /** Enables interactive hover tooltip while keeping axes/grid hidden (default `true`). */
  readonly showTooltip?: boolean;
  /** Optional value formatter used in tooltip and accessible table. */
  readonly valueFormatter?: (value: number, index: number) => string;
  /** Localized header label for the screen-reader period column (default `"Period"`). */
  readonly periodColumnLabel?: string;
  /** Localized header label for the screen-reader value column (default `"Value"`). */
  readonly valueColumnLabel?: string;
  readonly direction?: "ltr" | "rtl";
  readonly reducedMotion?: boolean;
  readonly isLoading?: boolean;
  readonly className?: string;
  readonly testId?: string;
}

function resolveToneColor(ctx: ChartThemeContext, tone: ScripeSparklineTone): string {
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

function defaultFormat(value: number): string {
  return value.toLocaleString();
}

/**
 * Lightweight, axis-free ECharts Canvas sparkline designed for KPI cards and
 * compact metric strips. Inherits theme/RTL/reduced-motion/teardown guarantees
 * from {@link ScripeChartSurface} without adding card chrome or inflating loading height.
 */
export function ScripeSparkline({
  values,
  labels,
  ariaLabel,
  variant = "area",
  tone = "accent",
  color,
  height = 36,
  showTooltip = true,
  valueFormatter = (v) => defaultFormat(v),
  periodColumnLabel = "Period",
  valueColumnLabel = "Value",
  direction,
  reducedMotion,
  isLoading = false,
  className,
  testId,
}: ScripeSparklineProps) {
  const normalized = useMemo(() => values.map((v) => toFiniteOrNull(v)), [values]);
  const hasFiniteValue = useMemo(() => normalized.some((v) => v !== null), [normalized]);

  const buildOption = useCallback(
    (ctx: ChartThemeContext): EChartsCoreOption => {
      const stroke = color
        ? ctx.resolveColor(color, ctx.accentFillBorder)
        : resolveToneColor(ctx, tone);
      const areaFill = color ? stroke : tone === "accent" ? ctx.accentFill : stroke;
      const cats = normalized.map((_, idx) => labels?.[idx] ?? String(idx + 1));

      return {
        animation: !ctx.reducedMotion,
        animationDuration: ctx.reducedMotion ? 0 : 220,
        grid: { left: 2, right: 2, top: 3, bottom: 2 },
        tooltip: showTooltip
          ? {
              renderMode: "html" as const,
              confine: true,
              trigger: "axis" as const,
              transitionDuration: 0,
              backgroundColor: ctx.popover,
              borderColor: ctx.line,
              borderWidth: 1,
              padding: [4, 8],
              textStyle: {
                color: ctx.ink,
                fontFamily: ctx.fontFamily,
                fontSize: 11,
              },
              extraCssText:
                "border-radius:6px;box-shadow:var(--shadow-popover,0 6px 20px rgba(0,0,0,0.12));pointer-events:none;",
              axisPointer: {
                type: variant === "bar" ? ("shadow" as const) : ("line" as const),
                lineStyle: { color: withAlpha(stroke, 0.45), width: 1 },
              },
              formatter: (params: unknown) => {
                const list = Array.isArray(params) ? params : [params];
                const first = list[0] as { dataIndex?: number; value?: unknown } | undefined;
                const idx = typeof first?.dataIndex === "number" ? first.dataIndex : 0;
                const numeric = toFiniteOrNull(first?.value);
                const formatted = numeric === null ? "—" : valueFormatter(numeric, idx);
                const rawLabel = labels?.[idx];
                const labelHtml = rawLabel
                  ? `<span style="color:${escapeTooltipHtml(ctx.inkMuted)};margin-inline-end:8px;"><bdi>${escapeTooltipHtml(rawLabel)}</bdi></span>`
                  : "";
                return `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;white-space:nowrap;">${labelHtml}<bdi dir="ltr" style="font-weight:600;font-variant-numeric:tabular-nums;">\u200E${escapeTooltipHtml(formatted)}</bdi></div>`;
              },
            }
          : { show: false },
        xAxis: {
          type: "category" as const,
          show: false,
          boundaryGap: variant === "bar",
          data: cats,
        },
        yAxis: {
          type: "value" as const,
          show: false,
          scale: variant !== "bar",
        },
        series: [
          variant === "bar"
            ? {
                type: "bar" as const,
                data: normalized,
                barMaxWidth: 8,
                itemStyle: {
                  color: stroke,
                  borderRadius: [2, 2, 0, 0],
                },
              }
            : {
                type: "line" as const,
                data: normalized,
                smooth: 0.38,
                showSymbol: false,
                symbolSize: 4,
                lineStyle: { width: 1.75, color: stroke },
                itemStyle: { color: stroke, borderColor: ctx.surface, borderWidth: 1.5 },
                ...(variant === "area"
                  ? {
                      areaStyle: {
                        color: createVerticalAreaGradient(
                          withAlpha(areaFill, tone === "accent" && !color ? 0.34 : 0.28),
                          withAlpha(areaFill, 0.02),
                        ),
                      },
                    }
                  : {}),
              },
        ],
      };
    },
    [normalized, labels, color, tone, showTooltip, variant, valueFormatter],
  );

  const accessibleTable = useMemo<ChartAccessibleTable>(
    () => ({
      caption: ariaLabel,
      columns: [periodColumnLabel, valueColumnLabel],
      rows: normalized.map((val, idx) => [
        labels?.[idx] ?? String(idx + 1),
        val === null ? null : valueFormatter(val, idx),
      ]),
    }),
    [ariaLabel, normalized, labels, valueFormatter, periodColumnLabel, valueColumnLabel],
  );

  if (isLoading) {
    return (
      <Skeleton
        shape="block"
        data-testid={testId ? `${testId}-skeleton` : undefined}
        style={{ height: `${height}px` }}
        className={cn("w-full rounded-nx-sm", className)}
      />
    );
  }

  // Quiet hairline baseline when no finite points exist so compact KPI cards
  // never explode with a full EmptyState illustration.
  if (!hasFiniteValue) {
    return (
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Renders a quiet sparkline baseline graphic.
        role="img"
        aria-label={ariaLabel}
        data-testid={testId ?? "sparkline-empty"}
        style={{ height: `${height}px` }}
        className={cn("flex w-full items-end pb-1", className)}
      >
        <div className="h-px w-full bg-nx-line" />
      </div>
    );
  }

  return (
    <ScripeChartSurface
      ariaLabel={ariaLabel}
      height={height}
      compact
      direction={direction}
      reducedMotion={reducedMotion}
      buildOption={buildOption}
      accessibleTable={accessibleTable}
      className={cn("w-full min-w-0", className)}
      testId={testId}
    />
  );
}
