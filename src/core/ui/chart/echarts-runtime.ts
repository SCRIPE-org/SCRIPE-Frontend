/**
 * Tree-shaken Apache ECharts 6.1.0 runtime registration.
 *
 * Strictly registers ONLY the approved Canvas renderer and the chart families
 * + 3 components needed by active SCRIPE-Frontend consumers (`SCRIPE-1107` /
 * `SCRIPE-1110` / `SCRIPE-897`): ZERO `echarts-gl`, ZERO `SVGRenderer` default.
 */

import * as echarts from "echarts/core";
import { BarChart, GaugeChart, LineChart, PieChart } from "echarts/charts";
import { GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsCoreOption, EChartsType } from "echarts/core";

echarts.use([
  CanvasRenderer,
  LineChart,
  BarChart,
  PieChart,
  GaugeChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
]);

/**
 * Escapes any dynamic label/name/value string before interpolating into an
 * HTML ECharts tooltip formatter (XSS defense per `SCRIPE-1105`).
 */
export function escapeTooltipHtml(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  return echarts.format.encodeHTML(raw);
}

/**
 * Creates a vertical linear gradient for Canvas area fills without relying on
 * unsupported `color-mix()` Canvas syntax.
 */
export function createVerticalAreaGradient(startColor: string, endColor: string) {
  return {
    type: "linear" as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: startColor },
      { offset: 1, color: endColor },
    ],
  };
}

export { echarts };
export type { EChartsCoreOption, EChartsType };
