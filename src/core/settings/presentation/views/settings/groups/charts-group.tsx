"use client";

/**
 * Charts — the one group that shows rather than asks.
 *
 * There is no chart *setting*: series colour comes from the eight fixed
 * `--chart-N` slots, which the workspace accent and the light/dark theme drive.
 * So this group is a reference — the governed Apache ECharts Canvas foundation
 * from `@core/ui/chart` drawing those tokens, which means it doubles as the
 * living check that the palette still reads correctly under every accent and theme.
 */

import { useEffectiveReducedMotion } from "@core/hooks/use-effective-reduced-motion";
import { useI18n } from "@core/providers/i18n-provider";
import {
  CHART_TOKEN_PALETTE,
  ScripeAreaChart,
  ScripeBarChart,
  ScripePieChart,
  chartColor,
} from "@core/ui/chart";
import { GroupPanel, Row } from "../controls";
import { ROW } from "../settings-map";

/* Sample series — quarter and device labels come from the existing
   charts.common.* keys, so the preview is localized without new strings. */
const QUARTER_KEYS = ["q1", "q2", "q3", "q4"] as const;
const TREND_VALUES = [
  { revenue: 186, profit: 80 },
  { revenue: 305, profit: 137 },
  { revenue: 237, profit: 96 },
  { revenue: 341, profit: 172 },
];
const BAR_VALUES = [
  { sales: 214, users: 140 },
  { sales: 305, users: 200 },
  { sales: 262, users: 180 },
  { sales: 390, users: 260 },
];
const DEVICE_SLICES = [
  { key: "desktop", value: 46 },
  { key: "mobile", value: 38 },
  { key: "tablet", value: 11 },
  { key: "other", value: 5 },
];

export function ChartsGroup() {
  const { t } = useI18n();

  // Honors both OS prefers-reduced-motion and in-app [data-reduced-motion="true"].
  const reducedMotion = useEffectiveReducedMotion();

  const trendData = QUARTER_KEYS.map((key, index) => ({
    quarter: t(`charts.common.${key}`),
    ...TREND_VALUES[index],
  }));
  const barData = QUARTER_KEYS.map((key, index) => ({
    quarter: t(`charts.common.${key}`),
    ...BAR_VALUES[index],
  }));
  const deviceData = DEVICE_SLICES.map((slice, index) => ({
    name: t(`charts.common.${slice.key}`),
    value: slice.value,
    color: chartColor(index + 1),
  }));

  return (
    <GroupPanel title={t("settings.tabs.charts")}>
      <Row row={ROW["chart-palette"]}>
        <div className="space-y-8">
          {/* The palette itself — the eight fixed --chart-N slots. Slot order
              is the CVD-safety mechanism (see globals.css), so each swatch
              carries its slot number. */}
          <div>
            <p className="mb-3 font-mono text-xs text-nx-ink-3">--chart-1 … --chart-8</p>
            <div className="flex flex-wrap gap-3">
              {CHART_TOKEN_PALETTE.map((color, index) => (
                <div key={color} className="flex flex-col items-center gap-1.5">
                  <span
                    aria-hidden
                    className="block h-9 w-9 rounded-nx-sm ring-1 ring-nx-line"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-mono text-[11px] tabular-nums text-nx-ink-3">
                    {index + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 2xl:grid-cols-2">
            <figure className="min-w-0">
              <figcaption className="mb-3">
                <span className="block text-sm font-medium text-nx-ink">
                  {t("settings.charts.area.title")}
                </span>
                <span className="block text-xs text-nx-ink-3">
                  {t("settings.charts.area.description")}
                </span>
              </figcaption>
              <ScripeAreaChart
                ariaLabel={t("settings.charts.area.title")}
                data={trendData}
                xKey="quarter"
                height={220}
                reducedMotion={reducedMotion}
                showLegend
                series={[
                  {
                    key: "revenue",
                    label: t("charts.common.revenue"),
                    color: chartColor(1),
                    smooth: true,
                    areaOpacity: 0.2,
                    areaEndOpacity: 0.04,
                    lineWidth: 2,
                  },
                  {
                    key: "profit",
                    label: t("charts.common.profit"),
                    color: chartColor(2),
                    smooth: true,
                    areaOpacity: 0.2,
                    areaEndOpacity: 0.04,
                    lineWidth: 2,
                  },
                ]}
              />
            </figure>

            <figure className="min-w-0">
              <figcaption className="mb-3">
                <span className="block text-sm font-medium text-nx-ink">
                  {t("settings.charts.bar.title")}
                </span>
                <span className="block text-xs text-nx-ink-3">
                  {t("settings.charts.bar.description")}
                </span>
              </figcaption>
              <ScripeBarChart
                ariaLabel={t("settings.charts.bar.title")}
                data={barData}
                xKey="quarter"
                height={220}
                reducedMotion={reducedMotion}
                showLegend
                series={[
                  {
                    key: "sales",
                    label: t("charts.common.sales"),
                    color: chartColor(3),
                    barRadius: [4, 4, 0, 0],
                  },
                  {
                    key: "users",
                    label: t("charts.common.users"),
                    color: chartColor(4),
                    barRadius: [4, 4, 0, 0],
                  },
                ]}
              />
            </figure>

            <figure className="min-w-0">
              <figcaption className="mb-3">
                <span className="block text-sm font-medium text-nx-ink">
                  {t("settings.charts.pie.donut.title")}
                </span>
                <span className="block text-xs text-nx-ink-3">
                  {t("charts.common.deviceUsage")}
                </span>
              </figcaption>
              <ScripePieChart
                ariaLabel={t("settings.charts.pie.donut.title")}
                data={deviceData}
                height={220}
                innerRadius={55}
                outerRadius={85}
                padAngle={2}
                reducedMotion={reducedMotion}
                showLegend
              />
            </figure>
          </div>
        </div>
      </Row>
    </GroupPanel>
  );
}
