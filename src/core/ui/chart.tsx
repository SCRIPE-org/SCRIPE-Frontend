"use client";

/**
 * The nexus chart foundation (Apache ECharts 6.1.0 Canvas).
 *
 * All product charts consume the governed `Scripe*Chart` primitives re-exported
 * from `./chart/index`. Colour comes from the global `--chart-1..8` categorical
 * tokens via `chartColor` / `chartPalette` / `CHART_TOKEN_PALETTE`.
 */

import * as React from "react";
import { CHART_TOKEN_PALETTE, chartColor, chartPalette } from "./chart-palette";
import { isSafeChartColorValue } from "./chart/css-color-resolver";

export { CHART_TOKEN_PALETTE, chartColor, chartPalette, isSafeChartColorValue };

const SAFE_CHART_IDENT_RE = /^[A-Za-z0-9_-]+$/;
const THEMES = { light: "", dark: ".dark" } as const;

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  );
};

/**
 * Emits allowlist-validated CSS custom property declarations scoped to
 * `[data-chart="<id>"]` for light and dark themes.
 */
export function ChartStyle({ id, config }: { id: string; config: ChartConfig }) {
  if (!SAFE_CHART_IDENT_RE.test(id)) {
    return null;
  }

  const colorConfig = Object.entries(config).filter(
    ([key, itemConfig]) =>
      SAFE_CHART_IDENT_RE.test(key) && Boolean(itemConfig.theme || itemConfig.color),
  );

  if (!colorConfig.length) {
    return null;
  }

  const cssRules: string[] = [];

  Object.entries(THEMES).forEach(([theme, prefix]) => {
    const cssVars = colorConfig
      .map(([key, itemConfig]) => {
        const candidate =
          itemConfig.theme?.[theme as keyof typeof itemConfig.theme] || itemConfig.color;
        if (!isSafeChartColorValue(candidate)) {
          return null;
        }
        return `--color-${key}: ${candidate.trim()};`;
      })
      .filter(Boolean)
      .join("\n");

    if (cssVars) {
      const selectorPrefix = prefix ? `${prefix} ` : "";
      cssRules.push(`${selectorPrefix}[data-chart="${id}"] { ${cssVars} }`);
    }
  });

  const cssContent = cssRules.join("\n");
  if (!cssContent) {
    return null;
  }

  return <style>{cssContent}</style>;
}

export {
  resolveCanvasColor,
  withAlpha,
  observeChartThemeChanges,
  escapeTooltipHtml,
  createVerticalAreaGradient,
  ScripeChartSurface,
  ScripeLineChart,
  ScripeAreaChart,
  ScripeBarChart,
  ScripeComposedChart,
  ScripePieChart,
  ScripeSparkline,
  ScripeRadialGauge,
  ScripeRankedBarList,
  toFiniteOrNull,
  ChartInteractionProvider,
  createScopeKey,
  resolveLinkedGroupPropagation,
  useChartInteraction,
  validateDrilldownTarget,
  type ChartAccessibleTable,
  type ChartThemeContext,
  type ScripeChartSurfaceProps,
  type CartesianSeriesSpec,
  type ChartDatum,
  type PieSliceDatum,
  type ScripeBarChartProps,
  type ScripePieChartProps,
  type ScripeSparklineProps,
  type ScripeSparklineTone,
  type ScripeSparklineVariant,
  type ScripeRadialGaugeProps,
  type ScripeRadialGaugeTone,
  type RankedBarItem,
  type RankedBarTone,
  type ScripeRankedBarListProps,
  type ChartDatumReference,
  type ChartDrillRequest,
  type ChartFilterMap,
  type ChartFilterPrimitive,
  type ChartInteractionContextValue,
  type ChartInteractionProviderProps,
  type ChartViewportRange,
  type DrilldownValidationResult,
  type EphemeralInteractionState,
  type LinkedFilterEvent,
  type LinkedGroupConfig,
  type LinkedPropagationResult,
  type LockedSecurityScope,
} from "./chart/index";
export {
  formatFiscalPeriod,
  formatTemporalTick,
  formatTemporalTooltipLabel,
  isValidTimeZone,
  resolveDstOccurrence,
  buildChartCsvWithMetadata,
  downloadChartCsv,
  sanitizeCsvFilename,
  isConcurrencyConflictError,
  reconcileChartPreferencesConflict,
  resetToManagedDefaults,
  type CalendarSystem,
  type DstOccurrence,
  type DstResolution,
  type TemporalBucket,
  type TemporalFormatOptions,
  type BuildChartCsvOptions,
  type ChartCsvScopeMetadata,
  type ChartPersonalizationConflictState,
  type ChartPersonalizationSnapshot,
} from "./chart/index";
