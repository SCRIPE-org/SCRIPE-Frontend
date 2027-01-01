"use client";

import React, { useCallback, useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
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
  type ScripeChartSurfaceProps,
} from "./ScripeChartSurface";

/** Record datum consumed by typed SCRIPE cartesian chart primitives. */
export type ChartDatum = Record<string, unknown>;

/** Shared series specification for line, area, bar, and composed charts. */
export interface CartesianSeriesSpec {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly type?: "line" | "area" | "bar";
  readonly stack?: string;
  readonly smooth?: boolean;
  readonly dashed?: boolean;
  readonly lineWidth?: number;
  readonly areaOpacity?: number;
  readonly areaEndOpacity?: number;
  readonly barMaxWidth?: number;
  readonly barRadius?: number | [number, number, number, number];
  readonly barOpacity?: number;
  readonly showSymbol?: boolean;
}

/** Slice datum consumed by {@link ScripePieChart}. */
export interface PieSliceDatum {
  readonly name: string;
  readonly value: number | null | undefined;
  readonly color: string;
}

/**
 * Normalizes a numeric datum strictly: preserves `0` and negative numbers,
 * converts `null`, `undefined`, `NaN`, `±Infinity`, and non-numeric values to `null`
 * so ECharts draws honest gaps rather than fabricating zeros.
 */
export function toFiniteOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

function defaultFormatValue(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString();
}

function wrapBdiLtr(escapedText: string): string {
  return `<bdi dir="ltr" style="font-variant-numeric:tabular-nums;">\u200E${escapedText}</bdi>`;
}

function buildTooltipBase(ctx: ChartThemeContext) {
  return {
    renderMode: "html" as const,
    confine: true,
    transitionDuration: 0,
    backgroundColor: ctx.popover,
    borderColor: ctx.line,
    borderWidth: 1,
    padding: [8, 12],
    textStyle: {
      color: ctx.ink,
      fontFamily: ctx.fontFamily,
      fontSize: 12,
    },
    extraCssText:
      "border-radius:10px;box-shadow:0 8px 24px rgba(15,23,42,0.08);pointer-events:none;",
  };
}

function buildAxisTooltipFormatter(
  categories: readonly string[],
  resolvedSeries: readonly { label: string; color: string }[],
  valueFormatter: (value: number, seriesKey: string, index: number) => string,
  seriesKeys: readonly string[],
  tooltipLabelFormatter?: (rawLabel: string, index: number) => string,
  hideLabel = false,
) {
  return (params: unknown) => {
    const list = Array.isArray(params) ? params : [params];
    if (!list.length) return "";
    const first = list[0] as { dataIndex?: number; axisValue?: unknown } | undefined;
    const dataIndex = typeof first?.dataIndex === "number" ? first.dataIndex : 0;
    const rawHeader = categories[dataIndex] ?? String(first?.axisValue ?? "");
    const headerText = tooltipLabelFormatter
      ? tooltipLabelFormatter(rawHeader, dataIndex)
      : rawHeader;

    const headerHtml =
      !hideLabel && headerText
        ? `<div style="margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid var(--nx-line,#e2e8f0);font-weight:600;"><bdi>${escapeTooltipHtml(headerText)}</bdi></div>`
        : "";

    const rowsHtml = list
      .map((entry, idx) => {
        const item = entry as {
          seriesIndex?: number;
          value?: unknown;
          seriesName?: string;
          color?: unknown;
        };
        const seriesIdx = typeof item.seriesIndex === "number" ? item.seriesIndex : idx;
        const meta = resolvedSeries[seriesIdx];
        const key = seriesKeys[seriesIdx] ?? "";
        const numeric = toFiniteOrNull(item.value);
        const formatted = numeric === null ? "—" : valueFormatter(numeric, key, dataIndex);
        const swatch = escapeTooltipHtml(
          meta?.color ?? (typeof item.color === "string" ? item.color : "#64748b"),
        );
        const label = escapeTooltipHtml(meta?.label ?? item.seriesName ?? "");
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:${idx > 0 ? 4 : 0}px;"><span style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:9999px;background:${swatch};display:inline-block;"></span><span>${label}</span></span>${wrapBdiLtr(escapeTooltipHtml(formatted))}</div>`;
      })
      .join("");

    return `${headerHtml}${rowsHtml}`;
  };
}

interface CommonCartesianProps extends Omit<
  ScripeChartSurfaceProps,
  "buildOption" | "centerOverlay" | "accessibleTable"
> {
  readonly data: readonly ChartDatum[];
  readonly xKey: string;
  readonly series: readonly CartesianSeriesSpec[];
  readonly xTickFormatter?: (rawValue: string, index: number) => string;
  readonly yTickFormatter?: (value: number) => string;
  readonly tooltipLabelFormatter?: (rawLabel: string, index: number) => string;
  readonly valueFormatter?: (value: number, seriesKey: string, index: number) => string;
  readonly allowDecimals?: boolean;
  readonly showLegend?: boolean;
  readonly showGrid?: boolean;
  readonly hideTooltipLabel?: boolean;
  readonly xColumnLabel?: string;
  /** Highlights the latest finite data point on line/area charts with a crisp ring marker. */
  readonly showLatestMarker?: boolean;
  /** Highlights the highest finite data point on line/area charts with a crisp ring marker. */
  readonly showPeakMarker?: boolean;
  /** Minimizes axis tick clutter (hides Y-axis labels/grid & trims padding) for compact rail bar charts. */
  readonly compactAxes?: boolean;
}

function buildCartesianOption(
  ctx: ChartThemeContext,
  props: Omit<CommonCartesianProps, "ariaLabel"> & {
    defaultSeriesType: "line" | "area" | "bar";
    orientation?: "vertical" | "horizontal";
    barGap?: string;
    showValueAxis?: boolean;
    gridPadding?: { left?: number; right?: number; top?: number; bottom?: number };
  },
): EChartsCoreOption {
  const {
    data,
    xKey,
    series,
    defaultSeriesType,
    orientation = "vertical",
    barGap,
    showValueAxis = true,
    gridPadding,
    xTickFormatter,
    yTickFormatter,
    tooltipLabelFormatter,
    valueFormatter = (v) => defaultFormatValue(v),
    allowDecimals = true,
    showLegend = false,
    showGrid = true,
    hideTooltipLabel = false,
    showLatestMarker = false,
    showPeakMarker = false,
    compactAxes = false,
  } = props;

  const isHorizontal = orientation === "horizontal";
  const rawCategories = data.map((row) => String(row[xKey] ?? ""));
  const formattedCategories = rawCategories.map((val, idx) =>
    xTickFormatter ? xTickFormatter(val, idx) : val,
  );

  const resolvedMeta = series.map((spec) => {
    const trimmedColor = spec.color?.trim();
    const isLimeGraphicToken =
      trimmedColor === "var(--nx-accent-fill)" || trimmedColor === "var(--nx-accent-fill-border)";
    return {
      ...spec,
      resolvedColor: isLimeGraphicToken
        ? ctx.accentGraphic
        : ctx.resolveColor(spec.color, "#2a78d6"),
      resolvedAreaColor: isLimeGraphicToken
        ? ctx.accentFill
        : ctx.resolveColor(spec.color, "#2a78d6"),
    };
  });

  const echartsSeries = resolvedMeta.map((spec) => {
    const kind = spec.type ?? defaultSeriesType;
    const values = data.map((row) => toFiniteOrNull(row[spec.key]));

    if (kind === "bar") {
      return {
        name: spec.label,
        type: "bar" as const,
        data: values,
        stack: spec.stack,
        barMaxWidth: spec.barMaxWidth ?? 36,
        ...(barGap ? { barGap } : {}),
        itemStyle: {
          color: spec.resolvedColor,
          opacity: spec.barOpacity ?? 1,
          borderRadius:
            spec.barRadius ??
            (isHorizontal ? (ctx.isRtl ? [4, 0, 0, 4] : [0, 4, 4, 0]) : [4, 4, 0, 0]),
        },
        emphasis: {
          focus: "series" as const,
        },
      };
    }

    const isArea = kind === "area";
    const startAlpha = spec.areaOpacity ?? 0.42;
    const endAlpha = spec.areaEndOpacity ?? 0.02;
    let lastFiniteIndex = -1;
    let peakFiniteIndex = -1;
    let peakValue = -Infinity;
    if (showLatestMarker || showPeakMarker) {
      for (let i = 0; i < values.length; i++) {
        const val = values[i];
        if (val === null) continue;
        lastFiniteIndex = i;
        if (showPeakMarker && val > peakValue) {
          peakValue = val;
          peakFiniteIndex = i;
        }
      }
    }

    const hasHighlightedPoint =
      (showLatestMarker && lastFiniteIndex >= 0) || (showPeakMarker && peakFiniteIndex >= 0);

    return {
      name: spec.label,
      type: "line" as const,
      data: hasHighlightedPoint
        ? values.map((val, idx) =>
            (showLatestMarker && idx === lastFiniteIndex) ||
            (showPeakMarker && idx === peakFiniteIndex)
              ? {
                  value: val,
                  symbol: "circle",
                  symbolSize: showPeakMarker && idx === peakFiniteIndex ? 9 : 8,
                  itemStyle: {
                    color: spec.resolvedColor,
                    borderColor: ctx.surface,
                    borderWidth: 2,
                  },
                }
              : val,
          )
        : values,
      stack: spec.stack,
      smooth: spec.smooth ?? true,
      showSymbol: hasHighlightedPoint ? true : (spec.showSymbol ?? false),
      symbol: spec.showSymbol ? "circle" : hasHighlightedPoint ? "none" : "circle",
      symbolSize: 5,
      lineStyle: {
        width: spec.lineWidth ?? 2,
        color: spec.resolvedColor,
        ...(spec.dashed ? { type: [4, 2] as [number, number] } : {}),
      },
      itemStyle: {
        color: spec.resolvedColor,
        borderColor: ctx.surface,
        borderWidth: 1.5,
      },
      ...(isArea
        ? {
            areaStyle: {
              color: createVerticalAreaGradient(
                withAlpha(spec.resolvedAreaColor, startAlpha),
                withAlpha(spec.resolvedAreaColor, endAlpha),
              ),
            },
          }
        : {}),
    };
  });

  const categoryAxis = {
    type: "category" as const,
    data: formattedCategories,
    boundaryGap: isHorizontal || resolvedMeta.some((s) => (s.type ?? defaultSeriesType) === "bar"),
    axisLine: { lineStyle: { color: ctx.line } },
    axisTick: { show: false },
    axisLabel: {
      color: ctx.inkMuted,
      fontSize: 11,
      fontFamily: ctx.fontFamily,
      hideOverlap: true,
      formatter: (value: string) =>
        ctx.isRtl && !/[\u0590-\u08FF]/.test(value) ? `\u2066${value}\u2069` : value,
    },
  };

  const valueAxis = {
    type: "value" as const,
    show: compactAxes ? false : showValueAxis,
    minInterval: allowDecimals ? undefined : 1,
    inverse: isHorizontal && ctx.isRtl,
    position: isHorizontal
      ? ("bottom" as const)
      : ctx.isRtl
        ? ("right" as const)
        : ("left" as const),
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: {
      show: compactAxes ? false : showGrid,
      lineStyle: { color: withAlpha(ctx.line, 0.72), type: "dashed" as const },
    },
    axisLabel: {
      color: ctx.inkMuted,
      fontSize: 11,
      fontFamily: ctx.fontFamily,
      formatter: (val: number) =>
        `\u200E${yTickFormatter ? yTickFormatter(val) : defaultFormatValue(val)}`,
    },
  };

  return {
    animation: !ctx.reducedMotion,
    animationDuration: ctx.reducedMotion ? 0 : 200,
    animationDurationUpdate: ctx.reducedMotion ? 0 : 180,
    grid: {
      left: gridPadding?.left ?? (isHorizontal ? 16 : ctx.isRtl ? 16 : 8),
      right: gridPadding?.right ?? (isHorizontal ? 16 : ctx.isRtl ? 20 : 16),
      top: gridPadding?.top ?? (showLegend ? 32 : 12),
      bottom: gridPadding?.bottom ?? 6,
      outerBoundsMode: "same" as const,
      outerBoundsContain: "axisLabel" as const,
    },
    legend: showLegend
      ? {
          type: "scroll" as const,
          show: true,
          top: 0,
          itemWidth: 10,
          itemHeight: 10,
          textStyle: {
            color: ctx.inkMuted,
            fontSize: 11,
            fontFamily: ctx.fontFamily,
          },
        }
      : { show: false },
    tooltip: {
      ...buildTooltipBase(ctx),
      trigger: "axis" as const,
      axisPointer: {
        type: resolvedMeta.some((s) => (s.type ?? defaultSeriesType) === "bar")
          ? ("shadow" as const)
          : ("line" as const),
        lineStyle: { color: ctx.lineStrong },
      },
      formatter: buildAxisTooltipFormatter(
        rawCategories,
        resolvedMeta.map((s) => ({ label: s.label, color: s.resolvedColor })),
        valueFormatter,
        series.map((s) => s.key),
        tooltipLabelFormatter,
        hideTooltipLabel,
      ),
    },
    xAxis: isHorizontal ? valueAxis : categoryAxis,
    yAxis: isHorizontal ? { ...categoryAxis, position: ctx.isRtl ? "right" : "left" } : valueAxis,
    series: echartsSeries,
  };
}

function buildCartesianAccessibleTable(
  caption: string,
  data: readonly ChartDatum[],
  xKey: string,
  series: readonly CartesianSeriesSpec[],
  xTickFormatter?: (rawValue: string, index: number) => string,
  xColumnLabel?: string,
  valueFormatter?: (value: number, seriesKey: string, index: number) => string,
): ChartAccessibleTable {
  return {
    caption,
    columns: [xColumnLabel ?? xKey, ...series.map((s) => s.label)],
    rows: data.map((row, idx) => {
      const rawX = String(row[xKey] ?? "");
      return [
        xTickFormatter ? xTickFormatter(rawX, idx) : rawX,
        ...series.map((s) => {
          const num = toFiniteOrNull(row[s.key]);
          if (num === null) return null;
          return valueFormatter ? valueFormatter(num, s.key, idx) : num;
        }),
      ];
    }),
  };
}

interface ScripeCartesianChartInternalProps extends CommonCartesianProps {
  readonly defaultSeriesType: "line" | "area" | "bar";
  readonly orientation?: "vertical" | "horizontal";
  readonly barGap?: string;
  readonly showValueAxis?: boolean;
  readonly gridPadding?: { left?: number; right?: number; top?: number; bottom?: number };
}

function ScripeCartesianChart({
  data,
  xKey,
  series,
  defaultSeriesType,
  orientation,
  barGap,
  showValueAxis,
  gridPadding,
  xTickFormatter,
  yTickFormatter,
  tooltipLabelFormatter,
  valueFormatter,
  allowDecimals,
  showLegend,
  showGrid,
  hideTooltipLabel,
  xColumnLabel,
  showLatestMarker,
  showPeakMarker,
  compactAxes,
  ariaLabel,
  state,
  ...rest
}: ScripeCartesianChartInternalProps) {
  const resolvedState = state ?? (data.length === 0 ? "empty" : "ready");
  const buildOption = useCallback(
    (ctx: ChartThemeContext) =>
      buildCartesianOption(ctx, {
        data,
        xKey,
        series,
        defaultSeriesType,
        orientation,
        barGap,
        showValueAxis,
        gridPadding,
        xTickFormatter,
        yTickFormatter,
        tooltipLabelFormatter,
        valueFormatter,
        allowDecimals,
        showLegend,
        showGrid,
        hideTooltipLabel,
        showLatestMarker,
        showPeakMarker,
        compactAxes,
      }),
    [
      data,
      xKey,
      series,
      defaultSeriesType,
      orientation,
      barGap,
      showValueAxis,
      gridPadding,
      xTickFormatter,
      yTickFormatter,
      tooltipLabelFormatter,
      valueFormatter,
      allowDecimals,
      showLegend,
      showGrid,
      hideTooltipLabel,
      showLatestMarker,
      showPeakMarker,
      compactAxes,
    ],
  );
  const accessibleTable = useMemo(
    () =>
      buildCartesianAccessibleTable(
        ariaLabel,
        data,
        xKey,
        series,
        xTickFormatter,
        xColumnLabel,
        valueFormatter,
      ),
    [ariaLabel, data, xKey, series, xTickFormatter, xColumnLabel, valueFormatter],
  );

  return (
    <ScripeChartSurface
      {...rest}
      ariaLabel={ariaLabel}
      state={resolvedState}
      buildOption={buildOption}
      accessibleTable={accessibleTable}
    />
  );
}

/** Governed ECharts Canvas line chart. */
export function ScripeLineChart(props: CommonCartesianProps) {
  return <ScripeCartesianChart {...props} defaultSeriesType="line" />;
}

/** Governed ECharts Canvas area chart with token-resolved vertical gradient fills. */
export function ScripeAreaChart(props: CommonCartesianProps) {
  return <ScripeCartesianChart {...props} defaultSeriesType="area" />;
}

export interface ScripeBarChartProps extends CommonCartesianProps {
  readonly orientation?: "vertical" | "horizontal";
  readonly barGap?: string;
  readonly showValueAxis?: boolean;
  readonly gridPadding?: { left?: number; right?: number; top?: number; bottom?: number };
}

/** Governed ECharts Canvas bar chart supporting vertical, horizontal, and stacked bars. */
export function ScripeBarChart(props: ScripeBarChartProps) {
  return <ScripeCartesianChart {...props} defaultSeriesType="bar" />;
}

/** Governed ECharts Canvas composed chart (bar + line/area on a single Y-axis). */
export function ScripeComposedChart(props: CommonCartesianProps) {
  return <ScripeCartesianChart {...props} defaultSeriesType="line" />;
}

export interface ScripePieChartProps extends Omit<
  ScripeChartSurfaceProps,
  "buildOption" | "accessibleTable"
> {
  readonly data: readonly PieSliceDatum[];
  readonly innerRadius?: number | string;
  readonly outerRadius?: number | string;
  readonly padAngle?: number;
  readonly valueFormatter?: (value: number, name: string) => string;
  readonly showLegend?: boolean;
}

/** Governed ECharts Canvas pie/donut chart with HTML center overlay & BiDi-safe tooltips. */
export function ScripePieChart({
  data,
  innerRadius = "58%",
  outerRadius = "86%",
  padAngle = 2,
  valueFormatter = (v) => defaultFormatValue(v),
  showLegend = false,
  ariaLabel,
  state,
  ...rest
}: ScripePieChartProps) {
  const i18n = useI18n();
  const categoryLabel = i18n.t("charts.common.category");
  const valueLabel = i18n.t("charts.common.value");
  const normalizedData = useMemo(
    () =>
      data.map((slice) => ({
        name: slice.name,
        value: Math.max(0, toFiniteOrNull(slice.value) ?? 0),
        color: slice.color,
      })),
    [data],
  );
  const total = useMemo(
    () => normalizedData.reduce((acc, item) => acc + item.value, 0),
    [normalizedData],
  );
  const resolvedState = state ?? (normalizedData.length === 0 || total === 0 ? "empty" : "ready");

  const buildOption = useCallback(
    (ctx: ChartThemeContext): EChartsCoreOption => {
      const seriesData = normalizedData.map((slice) => ({
        name: slice.name,
        value: slice.value,
        itemStyle: {
          color: ctx.resolveColor(slice.color, "#2a78d6"),
          borderColor: ctx.surface,
          borderWidth: 1.5,
        },
      }));

      return {
        animation: !ctx.reducedMotion,
        animationDuration: ctx.reducedMotion ? 0 : 200,
        legend: showLegend
          ? {
              type: "scroll" as const,
              show: true,
              bottom: 0,
              itemWidth: 10,
              itemHeight: 10,
              textStyle: {
                color: ctx.inkMuted,
                fontSize: 11,
                fontFamily: ctx.fontFamily,
              },
            }
          : { show: false },
        tooltip: {
          ...buildTooltipBase(ctx),
          trigger: "item" as const,
          formatter: (param: unknown) => {
            const p = param as { name?: unknown; value?: unknown; color?: unknown };
            const nameStr = String(p?.name ?? "");
            const numeric = toFiniteOrNull(p?.value);
            const formatted = numeric === null ? "—" : valueFormatter(numeric, nameStr);
            const swatch = escapeTooltipHtml(typeof p?.color === "string" ? p.color : "#64748b");
            return `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;"><span style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:9999px;background:${swatch};display:inline-block;"></span><span>${escapeTooltipHtml(nameStr)}</span></span>${wrapBdiLtr(escapeTooltipHtml(formatted))}</div>`;
          },
        },
        series: [
          {
            type: "pie" as const,
            center: showLegend ? ["50%", "44%"] : ["50%", "50%"],
            radius: [innerRadius, outerRadius],
            padAngle,
            avoidLabelOverlap: true,
            label: { show: false },
            labelLine: { show: false },
            emphasis: {
              scale: true,
              scaleSize: 4,
            },
            data: seriesData,
          },
        ],
      };
    },
    [normalizedData, innerRadius, outerRadius, padAngle, showLegend, valueFormatter],
  );

  const accessibleTable = useMemo<ChartAccessibleTable>(
    () => ({
      caption: ariaLabel,
      columns: [categoryLabel, valueLabel],
      rows: normalizedData.map((s) => [s.name, s.value]),
    }),
    [ariaLabel, categoryLabel, valueLabel, normalizedData],
  );

  return (
    <ScripeChartSurface
      {...rest}
      ariaLabel={ariaLabel}
      state={resolvedState}
      buildOption={buildOption}
      accessibleTable={accessibleTable}
    />
  );
}
