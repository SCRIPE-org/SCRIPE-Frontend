"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@core/common/utils";
import { useEffectiveReducedMotion } from "@core/hooks/use-effective-reduced-motion";
import { useI18n } from "@core/providers/i18n-provider";
import { QueryUiStateFrame, type QueryUiFrameStateInput } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";
import { ChartCardSkeleton } from "@core/ui/skeleton-composites";
import type { ResolvedQueryUiState } from "@core/query/queryUiStateTypes";
import { observeChartThemeChanges, resolveCanvasColor } from "./css-color-resolver";
import { echarts, type EChartsCoreOption, type EChartsType } from "./echarts-runtime";

/** Resolved theme tokens and runtime context supplied to internal chart builders. */
export interface ChartThemeContext {
  readonly isRtl: boolean;
  readonly direction: "ltr" | "rtl";
  readonly reducedMotion: boolean;
  readonly ink: string;
  readonly inkMuted: string;
  readonly line: string;
  readonly lineStrong: string;
  readonly surface: string;
  readonly raised: string;
  readonly popover: string;
  readonly accent: string;
  readonly accentFill: string;
  readonly accentFillBorder: string;
  /** Vibrant graphic lime token (`accentFill` in Dark; sRGB 72% `accentFill` / 28% `accent` mix in Light). */
  readonly accentGraphic: string;
  readonly onFill: string;
  readonly success: string;
  readonly warning: string;
  readonly danger: string;
  readonly info: string;
  readonly fontFamily: string;
  readonly resolveColor: (raw: string | undefined, fallback?: string) => string;
}

/** Accessible tabular fallback rendered inside `sr-only` for assistive technologies. */
export interface ChartAccessibleTable {
  readonly caption: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly (string | number | null | undefined)[])[];
}

export interface ScripeChartSurfaceProps {
  /** Internal option builder (not exposed as raw option passthrough on consumer charts). */
  buildOption: (ctx: ChartThemeContext) => EChartsCoreOption;
  /** Localized chart summary label announced via `role="img"`. */
  ariaLabel: string;
  /** Explicit direction override (used by local preview toggles). */
  direction?: "ltr" | "rtl";
  /** Explicit reduced-motion override (defaults to `useEffectiveReducedMotion()`). */
  reducedMotion?: boolean;
  /** Container height in px or CSS length (defaults to `240`). */
  height?: number | string;
  /** Compact mode for inline micro-charts/sparklines: uses a height-matched skeleton instead of `ChartCardSkeleton`'s 120px floor. */
  compact?: boolean;
  /** Optional semantic async lifecycle state (`ready` when omitted). */
  state?:
    | QueryUiFrameStateInput
    | "loading"
    | "empty"
    | "stale"
    | Pick<ResolvedQueryUiState<unknown, unknown>, "state" | "error">;
  /** Retry handler rendered on `error` state. */
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  errorTitle?: string;
  /** Optional HTML overlay rendered centered over the chart (e.g. donut total count). */
  centerOverlay?: React.ReactNode;
  /** Optional semantic HTML table mirroring plotted data for screen readers. */
  accessibleTable?: ChartAccessibleTable;
  className?: string;
  canvasClassName?: string;
  testId?: string;
}

function normalizeChartFrameState(state: ScripeChartSurfaceProps["state"]): {
  frameState:
    | QueryUiFrameStateInput
    | Pick<ResolvedQueryUiState<unknown, unknown>, "state" | "error">;
  isStale: boolean;
} {
  if (!state) return { frameState: "ready", isStale: false };
  if (typeof state === "object") return { frameState: state, isStale: false };
  switch (state) {
    case "loading":
      return { frameState: "initial-loading", isStale: false };
    case "empty":
      return { frameState: "confirmed-empty", isStale: false };
    case "stale":
      return { frameState: "ready", isStale: true };
    default:
      return { frameState: state, isStale: false };
  }
}

function canInitializeCanvas2D(): boolean {
  if (typeof window === "undefined" || typeof HTMLCanvasElement === "undefined") {
    return false;
  }
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext?.("2d"));
  } catch {
    return false;
  }
}

function readThemeContext(
  element: Element | null,
  direction: "ltr" | "rtl",
  reducedMotion: boolean,
): ChartThemeContext {
  const resolveColor = (raw: string | undefined, fallback?: string) =>
    resolveCanvasColor(raw, element, fallback);

  const fontFamily =
    (typeof window !== "undefined" &&
      typeof getComputedStyle === "function" &&
      getComputedStyle(element ?? document.documentElement).fontFamily) ||
    "sans-serif";

  const isDark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const accent = resolveColor("var(--nx-accent)", "#a8d122");
  const accentFill = resolveColor("var(--nx-accent-fill)", "#b6e61d");
  const accentFillBorder = resolveColor(
    "var(--nx-accent-fill-border, var(--nx-accent-fill))",
    "#8eb818",
  );
  const accentGraphic = isDark
    ? accentFill
    : resolveColor(`color-mix(in srgb, ${accentFill} 72%, ${accent})`, "#9bc800");

  return {
    isRtl: direction === "rtl",
    direction,
    reducedMotion,
    ink: resolveColor("var(--nx-ink)", "#0f172a"),
    inkMuted: resolveColor("var(--nx-ink-3)", "#64748b"),
    line: resolveColor("var(--nx-line)", "#e2e8f0"),
    lineStrong: resolveColor("var(--nx-line-hi)", "#cbd5e1"),
    surface: resolveColor("var(--nx-surface)", "#ffffff"),
    raised: resolveColor("var(--nx-raised)", "#f1f5f9"),
    popover: resolveColor("var(--nx-popover)", "#ffffff"),
    accent,
    accentFill,
    accentFillBorder,
    accentGraphic,
    onFill: resolveColor("var(--nx-on-fill)", "#0a0b0d"),
    success: resolveColor("var(--nx-success)", "#127d57"),
    warning: resolveColor("var(--nx-warning-strong)", "#c98500"),
    danger: resolveColor("var(--nx-danger)", "#e34948"),
    info: resolveColor("var(--nx-info)", "#2a78d6"),
    fontFamily,
    resolveColor,
  };
}

/**
 * Governed Canvas-default Apache ECharts host with React 19 StrictMode teardown,
 * `ResizeObserver` zero-size guarding, live CSS-variable resolution on theme/dir
 * mutations, reduced-motion enforcement, and accessible tabular fallback.
 */
export function ScripeChartSurface({
  buildOption,
  ariaLabel,
  direction,
  reducedMotion,
  height = 240,
  compact = false,
  state,
  onRetry,
  emptyTitle,
  emptyDescription,
  errorTitle,
  centerOverlay,
  accessibleTable,
  className,
  canvasClassName,
  testId,
}: ScripeChartSurfaceProps) {
  const i18n = useI18n();
  const osReducedMotion = useEffectiveReducedMotion();
  const resolvedDirection = direction ?? i18n.direction ?? "ltr";
  const resolvedReducedMotion = reducedMotion ?? osReducedMotion;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<EChartsType | null>(null);
  const [themeRevision, setThemeRevision] = useState(0);

  const { frameState, isStale } = useMemo(() => normalizeChartFrameState(state), [state]);
  const isFrameInteractive =
    typeof frameState === "string"
      ? frameState === "ready" ||
        frameState === "background-refresh" ||
        frameState === "offline-cache"
      : frameState.state === "ready" ||
        frameState.state === "background-refresh" ||
        frameState.state === "offline-cache";

  useEffect(() => {
    return observeChartThemeChanges(() => {
      setThemeRevision((prev) => prev + 1);
    });
  }, []);

  const syncChartOption = useCallback(
    (chart: EChartsType, container: HTMLDivElement) => {
      const ctx = readThemeContext(container, resolvedDirection, resolvedReducedMotion);
      const option = buildOption(ctx);
      chart.setOption(option, { notMerge: true, lazyUpdate: false });
    },
    [buildOption, resolvedDirection, resolvedReducedMotion],
  );
  const syncChartOptionRef = useRef(syncChartOption);
  const themeRevisionRef = useRef(themeRevision);
  const lastSyncRef = useRef<{
    chart: EChartsType;
    sync: typeof syncChartOption;
    rev: number;
  } | null>(null);

  useEffect(() => {
    syncChartOptionRef.current = syncChartOption;
    themeRevisionRef.current = themeRevision;
  }, [syncChartOption, themeRevision]);

  useEffect(() => {
    const container = hostRef.current;
    if (!isFrameInteractive || !container || !canInitializeCanvas2D()) {
      return;
    }

    let disposed = false;

    const ensureInstanceAndResize = () => {
      if (disposed) return;
      const width = container.clientWidth;
      const heightPx = container.clientHeight;
      if (width <= 0 || heightPx <= 0) {
        return;
      }

      if (!instanceRef.current) {
        const chart = echarts.init(container, undefined, {
          renderer: "canvas",
        });
        instanceRef.current = chart;
        syncChartOptionRef.current(chart, container);
        lastSyncRef.current = {
          chart,
          sync: syncChartOptionRef.current,
          rev: themeRevisionRef.current,
        };
      }
      instanceRef.current.resize({ width, height: heightPx });
    };

    ensureInstanceAndResize();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        ensureInstanceAndResize();
      });
      resizeObserver.observe(container);
    }

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      if (instanceRef.current) {
        instanceRef.current.dispose();
        instanceRef.current = null;
        lastSyncRef.current = null;
      }
    };
  }, [isFrameInteractive]);

  useEffect(() => {
    const container = hostRef.current;
    const chart = instanceRef.current;
    if (!isFrameInteractive || !container || !chart) {
      return;
    }
    if (container.clientWidth <= 0 || container.clientHeight <= 0) {
      return;
    }
    if (
      lastSyncRef.current?.chart === chart &&
      lastSyncRef.current.sync === syncChartOption &&
      lastSyncRef.current.rev === themeRevision
    ) {
      return;
    }
    syncChartOption(chart, container);
    lastSyncRef.current = { chart, sync: syncChartOption, rev: themeRevision };
  }, [isFrameInteractive, syncChartOption, themeRevision]);

  const numericHeight = typeof height === "number" ? height : 240;
  const resolvedHeightStyle: React.CSSProperties = {
    height: typeof height === "number" ? `${height}px` : height,
  };

  return (
    <QueryUiStateFrame
      state={frameState}
      skeleton={
        compact ? (
          <Skeleton shape="block" style={resolvedHeightStyle} className="w-full rounded-nx-sm" />
        ) : (
          <ChartCardSkeleton bare height={Math.max(120, numericHeight)} />
        )
      }
      onRetry={onRetry}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      errorTitle={errorTitle}
      className={className}
      testId={testId}
    >
      <div className="w-full" dir={resolvedDirection}>
        {isStale && (
          <span
            data-testid="chart-stale-badge"
            className="mb-1 inline-flex items-center rounded-nx-sm border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[11px] font-medium text-warning"
          >
            {i18n.t("common.stale")}
          </span>
        )}
        <div className="relative w-full">
          <div
            ref={hostRef}
            // Keep Canvas host in LTR so Chromium does not inherit `ctx.direction = "rtl"`,
            // which misaligns ZRender right-axis tick measurement and clips Arabic-Indic labels.
            dir="ltr"
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Hosts an interactive ECharts Canvas instance.
            role="img"
            aria-label={ariaLabel}
            data-chart-renderer="canvas"
            style={resolvedHeightStyle}
            className={cn("w-full min-w-0", canvasClassName)}
          />
          {centerOverlay && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              {centerOverlay}
            </div>
          )}
        </div>
        {accessibleTable && accessibleTable.rows.length > 0 && (
          <table className="sr-only">
            <caption>{accessibleTable.caption}</caption>
            <thead>
              <tr>
                {accessibleTable.columns.map((col, idx) => (
                  <th key={`${col}-${idx}`} scope="col">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accessibleTable.rows.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx}>
                      {cell === null || cell === undefined ? (
                        "—"
                      ) : typeof cell === "number" ? (
                        <bdi dir="ltr" className="tabular-nums">
                          {cell}
                        </bdi>
                      ) : /\d/.test(cell) && !/[\u0590-\u08FF]/.test(cell) ? (
                        <bdi dir="ltr" className="tabular-nums">
                          {cell}
                        </bdi>
                      ) : (
                        <bdi dir="auto">{cell}</bdi>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </QueryUiStateFrame>
  );
}
