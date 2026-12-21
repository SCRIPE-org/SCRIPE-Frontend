export { CHART_TOKEN_PALETTE, chartColor, chartPalette } from "../chart-palette";
export {
  isSafeChartColorValue,
  observeChartThemeChanges,
  resolveCanvasColor,
  withAlpha,
} from "./css-color-resolver";
export {
  createVerticalAreaGradient,
  escapeTooltipHtml,
  type EChartsCoreOption,
  type EChartsType,
} from "./echarts-runtime";
export {
  ScripeChartSurface,
  type ChartAccessibleTable,
  type ChartThemeContext,
  type ScripeChartSurfaceProps,
} from "./ScripeChartSurface";
export {
  ScripeAreaChart,
  ScripeBarChart,
  ScripeComposedChart,
  ScripeLineChart,
  ScripePieChart,
  toFiniteOrNull,
  type CartesianSeriesSpec,
  type ChartDatum,
  type PieSliceDatum,
  type ScripeBarChartProps,
  type ScripePieChartProps,
} from "./ScripeChartPrimitives";
export {
  ChartInteractionProvider,
  createScopeKey,
  resolveLinkedGroupPropagation,
  useChartInteraction,
  validateDrilldownTarget,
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
} from "./interaction-context";
