# @core/ui/charts

## Overview

Shared chart tooltip primitives and Chart.js legacy bridge (`GenericChart`) paired with the primary Recharts layer in `@core/ui/chart.tsx`.

## Interface

- **Barrel (`./index.ts`)**: `GenericChart`, `ChartUtils`, `GENERIC_COLORS`, `GenericChartProps` (`./generic-chart.tsx`); `CustomChartTooltip`, `ChartPoint`, `ChartTooltipWrapper`, `HeatmapTooltip`, `ChartPointProps` (`./chart-tooltip.tsx`)

## Invariants

- **Primary vs. Legacy Chart Rule**: New chart implementations prefer Recharts (`@core/ui/chart.tsx`) with semantic `--chart-1..8` palette tokens; `GenericChart` handles loading, error, and empty states explicitly without blank canvases.
- **Chrome Consistency**: Axes and gridlines remain hairline, and labels use muted semantic ink tokens across Dark and Light themes.

## Side Effects

- Renders HTML `<canvas>` via Chart.js inside `GenericChart` and mounts React tooltip overlays.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/`
- Run: `scripe build frontend`
